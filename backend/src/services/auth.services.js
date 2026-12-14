import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, lspProfile, shipperProfile, emailVerificationTokens } from '../db/schema.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import { generateAccessToken, generateRefreshToken } from '../utils/tokens.js';
import { ApiError } from '../utils/api-error.js';
import { UserRolesEnum, UserStatusEnum } from '../utils/constants.js';
import { generateTemporaryToken } from '../utils/tokens.js';
import { sendEmail, emailVerficationMailGen, forgotPasswordMailGen } from './email.services.js';
import { resendVerificationMail } from './verification.services.js';
import crypto from 'crypto';
import { shouldSkipMail } from '../utils/mailGuard.js';

export const generateAccessAndRefreshToken = async (userId) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

    const accessToken = generateAccessToken('access', user);
    const refreshToken = generateRefreshToken('refresh', user);

    await db
      .update(users)
      .set({ refreshToken: hashToken(refreshToken) })
      .where(eq(users.id, userId));

    return { accessToken, refreshToken };
  } catch (error) {
    console.error('token generation failed:', error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(500, 'Something went wrong while generating tokens');
  }
};

export async function loginUser(email, password) {
  const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));

  if (!user) {
    throw ApiError.fromCode('INVALID_CREDENTIALS');
  }

  const passwordMatches = await comparePassword(password, user.passwordHash);
  if (!passwordMatches) {
    throw ApiError.fromCode('INVALID_CREDENTIALS');
  }

  if (!user.emailVerifiedAt) {
    throw ApiError.fromCode('EMAIL_NOT_VERIFIED');
  }

  if (user.role === UserRolesEnum.LSP) {
    const [lsp] = await db
      .select({ approvalStatus: lspProfile.approvalStatus })
      .from(lspProfile)
      .where(eq(lspProfile.userId, user.id));

    if (!lsp || lsp.approvalStatus === UserStatusEnum.PENDING) {
      throw ApiError.fromCode('LSP_PENDING_APPROVAL');
    }
    if (lsp.approvalStatus === UserStatusEnum.REJECTED) {
      throw ApiError.fromCode('LSP_REJECTED');
    }
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user.id);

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

export async function signup({
  name,
  email,
  password,
  role,
  companyName,
  contact,
  companyAddress,
}) {
  const normalizedRole = typeof role === 'string' ? role.toUpperCase() : '';

  const validRoles = [UserRolesEnum.SHIPPER || 'SHIPPER', UserRolesEnum.LSP || 'LSP'];

  if (!validRoles.includes(normalizedRole)) {
    throw new ApiError(400, 'Invalid role');
  }

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase().trim()),
  });

  if (existing) {
    if (existing.emailVerifiedAt) {
      throw ApiError.fromCode('EMAIL_ALREADY_EXISTS');
    }
    // If not verified yet, send fresh verification link
    await resendVerificationMail(email);
    return { message: 'Account created. Please check your email to verify your account.' };
  }

  const passwordHash = await hashPassword(password);
  const { unhashedToken, hashedToken, tokenExpiry } = generateTemporaryToken();

  const user = await db.transaction(async (tx) => {
    // Insert Base User
    const [u] = await tx
      .insert(users)
      .values({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        role: normalizedRole,
      })
      .returning();

    // Determine and populate role-specific profile table
    const profileTable =
      normalizedRole === (UserRolesEnum.LSP || 'LSP') ? lspProfile : shipperProfile;

    await tx.insert(profileTable).values({
      userId: u.id,
      companyName: companyName ? companyName.trim() : null,
      contact: contact ? contact.trim() : null,
      companyAddress: companyAddress ? companyAddress.trim() : null,
    });

    // Insert Email Verification Token
    await tx.insert(emailVerificationTokens).values({
      userId: u.id,
      tokenHash: hashedToken,
      expiresAt: new Date(tokenExpiry),
    });

    return u;
  });

  // Send email verification after successful commit
  try {
    if (shouldSkipMail(user.email)) {
      console.log('[mail] skipped (fake address):', subject);
      return { skipped: true };
    }

    await sendEmail({
      email: user.email,
      subject: 'Please Verify your email',
      mailgenContent: emailVerficationMailGen(
        user.name || user.username,
        `${process.env.FRONTEND_URL}/verify-email/${unhashedToken}`,
      ),
    });
    if (shouldSkipMail(user.email)) {
      console.log('[mail] skipped (fake address):', subject);
      return { skipped: true };
    }
  } catch (err) {
    console.error('Verification email failed:', err.message);
  }

  return { message: 'Account created. Please check your email to verify your account.' };
}

export async function getUser(id) {
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      emailVerifiedAt: users.emailVerifiedAt,
    })
    .from(users)
    .where(eq(users.id, id));
  if (!user) throw new ApiError(404, 'User not found');

  let approvalStatus = null;

  if (user.role === 'LSP') {
    const [profile] = await db
      .select({ approvalStatus: lspProfile.approvalStatus })
      .from(lspProfile)
      .where(eq(lspProfile.userId, user.id));

    approvalStatus = profile?.approvalStatus ?? 'PENDING';
  }

  return { ...user, approvalStatus };
}
