const isProd = process.env.NODE_ENV === 'production';

export const cookieOptions = {
  httpOnly: true,
  secure: isProd, // false on http://localhost
  sameSite: isProd ? 'none' : 'lax',
  path: '/',
};
