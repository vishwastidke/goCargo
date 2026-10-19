import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users , lspProfile, shipperProfile ,emailVerificationTokens} from "../db/schema.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import { generateAccessToken,generateRefreshToken } from "../utils/tokens.js";
import { AvailableUserStatus } from "../utils/constants.js";
import { ApiError } from "../utils/api-error.js";
import {AvailableUserRoles, UserRolesEnum} from '../utils/constants.js';
import { generateTemporaryToken } from "../utils/tokens.js";
import { sendEmail, emailVerficationMailGen, forgotPasswordMailGen } from "./email.services.js";
import { resendVerificationMail } from "./verification.services.js";
import bcrypt from "bcrypt"
import crypto from "crypto"


export const generateAccessAndRefreshToken = async (userId) => {
  try {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId));
      //console.log("tokengenerationuser: ", user);
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    const hashToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

    const accessToken = generateAccessToken("access", user);
    // console.log("accesstoken:", accessToken);
    const refreshToken = generateRefreshToken("refresh", user);
    //console.log("refreshtoken: ", refreshToken);

    await db
      .update(users)
      .set({ refreshToken: hashToken(refreshToken) })
      .where(eq(users.id, userId));

    return { accessToken, refreshToken };
  } catch (error) {
    console.error("token generation failed:", error)
    if (error instanceof ApiError) throw error;
    throw new ApiError(500, "Something went wrong while generating tokens");
  }
};

export async function loginUser(email, password) {
  //console.log("authservice",email);
  //console.log("authservice",password);
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.toLowerCase().trim()));

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const passwordMatches = await comparePassword(password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (!user.emailVerifiedAt) {
    throw new ApiError(403, "Please verify your email before logging in");
  }

  if (user.role === AvailableUserRoles.LSP) {
    const [lsp] = await db
      .select({ status: lspProfile.status })
      .from(lspProfile)
      .where(eq(lspProfile.userId, user.id));

    if (!lsp || lsp.status === AvailableUserStatus.PENDING) {
      throw new ApiError(403, "Your account is waiting for admin approval");
    }
    if (lsp.status === AvailableUserStatus.SUSPENDED) {
      throw new ApiError(403, "Your account has been suspended");
    }
  }

  const {accessToken, refreshToken} = await generateAccessAndRefreshToken(user.id);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function signup({ name, email, password, role }) {
  if (![UserRolesEnum.EXPORTER, UserRolesEnum.LSP].includes(role)){
    throw new ApiError(400, "Invalid role")
  }

  // ...existing-email check as before...
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) {
    if (existing.emailVerifiedAt){
      throw new ApiError(400, "Email already registered")
    }
    await resendVerificationMail(email);          // unverified: just send a fresh link
    return { message: 'Account created. Please check your email to verify your account.' };
  }

  const passwordHash = await hashPassword(password);
  const { unhashedToken, hashedToken, tokenExpiry } = generateTemporaryToken();

  const user = await db.transaction(async (tx) => {
    const [u] = await tx.insert(users).values({ name, email, passwordHash, role }).returning();

    // empty profile row, to be filled in later
    let profileTable;
    if (role === UserRolesEnum.EXPORTER){
      console.log(role);
      profileTable = shipperProfile;
    }else if (role === UserRolesEnum.LSP){
      console.log(role);
      profileTable = lspProfile;
    }else {
      throw new ApiError(400, "Invalid role");
    }
    await tx.insert(profileTable).values({ userId: u.id });

    await tx.insert(emailVerificationTokens).values({
      userId: u.id,
      tokenHash: hashedToken,
      expiresAt: new Date(tokenExpiry),
    });
    return u;
  });

  // ...send email after the transaction, as before...
    try {
    await sendEmail({
        email: user.email,
        subject: "Please Verify your email",
        mailgenContent:  emailVerficationMailGen(
            user.username,
            `${process.env.BASE_URL}/api/v1/auth/verify-email/${unhashedToken}`
        )
    });
  } catch (err) {
    console.error('Verification email failed:', err.message);
    // Account exists; the user can press "Resend" on the frontend
  }
  return { message: 'Account created. Please check your email to verify your account.' };
}

