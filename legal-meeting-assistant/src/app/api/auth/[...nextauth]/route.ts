import { handlers } from "~/server/auth";
import NextAuth from "next-auth";
import { authConfig } from "~/server/auth/config";

// export const { GET, POST } = handlers;
const { GET, POST } = NextAuth(authConfig).handlers;
export { GET, POST };