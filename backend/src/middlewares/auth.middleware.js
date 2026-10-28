import jwt from "jsonwebtoken";
import { eq, getTableColumns } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";

// every users column except the secret ones
const { passwordHash, refreshToken, ...safeUserColumns } = getTableColumns(users);

export const validateJwt = asyncHandler(async (req, res, next) => {
 
  const token =
    req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "");

  if (!token) throw new ApiError(401, "Unauthorized request");

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "Access token expired");
    }
    throw new ApiError(401, "Invalid access token");
  }

  const [user] = await db
    .select(safeUserColumns)
    .from(users)
    .where(eq(users.id, decoded.id))
    .limit(1);

  if (!user) throw new ApiError(401, "Invalid access token");

  if (!user.emailVerifiedAt) {
    throw new ApiError(403, "Please verify your email first");
  }

  req.user = user; // { id, name, email, role, emailVerifiedAt, createdAt }
  next();
});