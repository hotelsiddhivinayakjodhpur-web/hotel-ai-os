import bcrypt from "bcryptjs";

/** Node runtime only: never import this into the middleware. */
export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
