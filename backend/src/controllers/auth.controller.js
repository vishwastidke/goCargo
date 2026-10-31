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
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { cookieOptions } from '../utils/cookieOptions.js';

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
  console.log('signupreqbody:', req.body);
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
  // return res.status(200)
  //           .json(new ApiResponse(200, req.user, "Current user fetched successfully"))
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
  res.status(200).json(result);
});

const resendVerification = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!isValidEmail(email)) throw new ApiError(400, 'A valid email is required');

  const result = await resendVerificationService(email.trim().toLowerCase());
  res.status(200).json(result);
});

// const cookieOptions = { httpOnly: true, secure: true };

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

  // the DB holds only the hash, so hash the incoming token before comparing
  if (hashToken(incomingRefreshToken) !== user.refreshToken) {
    throw new ApiError(401, 'Refresh token is expired or already used');
  }

  const { accessToken, refreshToken: newRefreshToken } = generateAccessAndRefreshToken(user);

  // swap old for new only if the old one is still the saved one
  const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

  const updated = await db
    .update(users)
    .set({ refreshToken: hashToken(newRefreshToken) })
    .where(and(eq(users.id, user.id), eq(users.refreshToken, user.refreshToken)))
    .returning({ id: users.id });

  if (updated.length === 0) {
    throw new ApiError(401, 'Refresh token is expired or already used');
  }

  return res
    .status(200)
    .cookie('accessToken', accessToken, ...cookieOptions)
    .cookie('refreshToken', newRefreshToken, ...cookieOptions)
    .json(
      new ApiResponse(
        200,
        { accessToken, refreshToken: newRefreshToken },
        'Access token refreshed successfully',
      ),
    );
});

export {
  login,
  logout,
  registerUser,
  verifyEmail,
  resendVerification,
  refreshAccessToken,
  getCurrentUser,
};
