import { getUser, loginUser } from '../services/auth.services.js';
import { ApiError } from '../utils/api-error.js';
import { ApiResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import { signup } from '../services/auth.services.js';
import {
  verifyEmail as verifyEmailService,
  resendVerificationMail as resendVerificationService,
} from '../services/verification.services.js';
import { generateAccessAndRefreshToken } from '../services/auth.services.js';
import { db } from '../db/index.js';
import { users, emailVerificationTokens, lspProfile } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { cookieOptions } from '../utils/cookieOptions.js';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { isDemoAccount } from '../demo/isDemoAccount.js';

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Email and password required');
  }
  const result = await loginUser(email, password);
  const { accessToken, refreshToken, user } = result;
  return res
    .status(200)
    .cookie('accessToken', accessToken, { ...cookieOptions })
    .cookie('refreshToken', refreshToken, { ...cookieOptions })
    .json(
      new ApiResponse(
        200,
        {
          user: user,
          accessToken,
          refreshToken,
        },
        'User logged in successfully',
      ),
    );
});

const logout = asyncHandler(async (req, res) => {
  await db.update(users).set({ refreshToken: null }).where(eq(users.id, req.user.id));

  return res
    .status(200)
    .clearCookie('accessToken', { ...cookieOptions })
    .clearCookie('refreshToken', { ...cookieOptions })
    .json(new ApiResponse(200, 'User logged out'));
});

const isValidEmail = (e) => typeof e === 'string' && /^\S+@\S+\.\S+$/.test(e);

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, companyName, contact, companyAddress } = req.body;

  if (!name || !email || !password || !role) {
    throw new ApiError(400, 'Name, email, password and role are required');
  }

  if (!isValidEmail(email)) {
    throw new ApiError(400, 'Invalid email address');
  }

  if (password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }

  const result = await signup({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role,
    companyName,
    contact,
    companyAddress,
  });

  return res.status(201).json(new ApiResponse(201, { result }, 'User registered successfully.'));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  const { id } = req.user;

  if (!id) {
    throw new ApiError(404, 'cannot find user');
  }

  const result = await getUser(id);
  return res.status(200).json(new ApiResponse(200, result, 'Current user fetched successfully'));
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { verificationToken: token } = req.params;
  if (!token) throw new ApiError(400, 'Verification token is required');

  const result = await verifyEmailService(token);
  res.status(200).json(new ApiResponse(200, result, 'Email verfied. You can login now'));
});

const resendVerification = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!isValidEmail(email)) throw new ApiError(400, 'A valid email is required');

  const result = await resendVerificationService(email.trim().toLowerCase());
  res.status(200).json(result);
});

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

  if (!incomingRefreshToken) throw new ApiError(401, 'Unauthorized request');

  let decoded;
  try {
    decoded = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch (error) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const [user] = await db.select().from(users).where(eq(users.id, decoded.id)).limit(1);

  if (!user) throw new ApiError(401, 'Invalid refresh token');
  if (!user.emailVerifiedAt) throw new ApiError(403, 'Please verify your email first');

  if (user.role === 'LSP') {
    const [profile] = await db
      .select({ approvalStatus: lspProfile.approvalStatus })
      .from(lspProfile)
      .where(eq(lspProfile.userId, user.id));

    if (profile?.approvalStatus !== 'APPROVED') {
      throw new ApiError(403, 'Your account is not approved.');
    }
  }

  if (!isDemoAccount(user) && hashToken(incomingRefreshToken) !== user.refreshToken) {
    throw new ApiError(401, 'Refresh token expired or used already');
  }

  const { accessToken, refreshToken: newRefreshToken } = await generateAccessAndRefreshToken(
    user.id,
  );

  return res
    .status(200)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', newRefreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        { accessToken, refreshToken: newRefreshToken },
        'Access token refreshed successfully',
      ),
    );
});

const resendVerificationByToken = asyncHandler(async (req, res) => {
  const { verificationToken } = req.body;

  const tokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');

  const [row] = await db
    .select()
    .from(emailVerificationTokens)
    .where(eq(emailVerificationTokens.tokenHash, tokenHash));

  if (!row) throw new ApiError(400, 'Invalid link', { code: 'LINK_INVALID' });

  const [user] = await db.select().from(users).where(eq(users.id, row.userId));

  if (user.emailVerifiedAt) {
    throw ApiError.fromCode('ALREADY_VERIFIED');
  }

  await resendVerificationService(user.email);

  return res.status(200).json(new ApiResponse(200, null, 'Verification email sent'));
});

export {
  login,
  logout,
  registerUser,
  verifyEmail,
  resendVerification,
  refreshAccessToken,
  getCurrentUser,
  resendVerificationByToken,
};
