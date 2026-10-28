const isProd = process.env.NODE_ENV === "production";

export const cookieOptions = {
  httpOnly: true,
  secure: isProd,                    // false on http://localhost
  sameSite: isProd ? "none" : "lax", // "none" needs secure: true
  path: "/",
};