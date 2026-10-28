import bcrypt from "bcrypt"

export async function hashPassword(password) {
  //console.log("password received:", typeof password, password);
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password, hashedPassword) {
  return bcrypt.compare(password, hashedPassword);
}