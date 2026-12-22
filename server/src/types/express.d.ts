
import type { AuthPayload } from "../utils/generateToken";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

export {};
