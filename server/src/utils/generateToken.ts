
import jwt from "jsonwebtoken";
import type { UserRole } from "../models/user.model";

export interface AuthPayload {
  userId: string;
  role: UserRole;
}

const generateToken = (payload: AuthPayload): string => {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || "1d";

  if (!secret) {
    throw new Error("JWT_SECRET is missing from environment variables");
  }

  return jwt.sign(payload, secret, {
    expiresIn: expiresIn as jwt.SignOptions["expiresIn"],
  });
};

export default generateToken;
