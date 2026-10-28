import jwt from "jsonwebtoken"
import crypto from 'crypto'

const config = {
  access: { 
        secret: process.env.ACCESS_TOKEN_SECRET,  
        expiresIn: process.env.ACCESS_TOKEN_EXPIRY, 
        pick: (u) => ({ id: u.id, role: u.role }), 
    },
  refresh: { 
        secret: process.env.REFRESH_TOKEN_SECRET, 
        expiresIn: process.env.REFRESH_TOKEN_EXPIRY, 
        pick: (u) => ({ id: u.id, role: u.role }),  
    }
};

export function generateAccessToken(type, data) {
  console.log("token.js:", type);
  console.log("token.js:", data);
  const { secret, expiresIn , pick } = config[type];
  return jwt.sign({ ...pick(data), type }, secret, { expiresIn });
}

export function generateRefreshToken(type, data) {
  console.log("token.js:", type);
  console.log("token.js:", data);
  const { secret, expiresIn, pick } = config[type];
  return jwt.sign({ ...pick(data), type }, secret, { expiresIn });
}
export function verifyToken(type, token) {
  const { secret } = config[type];
  const decoded = jwt.verify(token, secret);
  if (decoded.type !== type) throw new Error("Wrong token type");
  return decoded;
}

export function generateTemporaryToken(){
    const unhashedToken = crypto.randomBytes(20).toString("hex")

    const hashedToken = crypto.createHash("sha256").update(unhashedToken).digest("hex")

    const tokenExpiry = Date.now() + (20*60*1000) // adding 20min 
    
    return {unhashedToken, hashedToken, tokenExpiry}
}