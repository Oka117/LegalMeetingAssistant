import { PrismaAdapter } from "@auth/prisma-adapter";
import { type DefaultSession, type NextAuthConfig } from "next-auth";
// import DiscordProvider from "next-auth/providers/discord";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";

import { db } from "~/server/db";

/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      // ...other properties
      // role: UserRole;
      email?: string | null;
    } & DefaultSession["user"];
  }

  // interface User {
  //   // ...other properties
  //   // role: UserRole;
  // }
}

const SCOPES = "openid profile email offline_access User.Read Calendars.Read";

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authConfig = {
  providers: [
    // DiscordProvider,
    MicrosoftEntraID({
      clientId: process.env.MICROSOFT_ENTRA_CLIENT_ID!,
      clientSecret: process.env.MICROSOFT_ENTRA_CLIENT_SECRET!,
      issuer: `https://login.microsoftonline.com/${process.env.MICROSOFT_ENTRA_TENANT_ID}/v2.0`,
      authorization: { params: { scope: SCOPES } },
    }),
    /**
     * ...add more providers here.
     *
     * Most other providers require a bit more work than the Discord provider. For example, the
     * GitHub provider requires you to add the `refresh_token_expires_in` field to the Account
     * model. Refer to the NextAuth.js docs for the provider you want to use. Example:
     *
     * @see https://next-auth.js.org/providers/github
     */
  ],
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt" },
  callbacks: {
    // Json Web token
    async jwt({ token, account, profile }) {
    // First signin, copy provider tokens into JWT
    if (account) {
      token.accessToken = account.access_token;
      token.refreshToken = account.refresh_token;
      token.accessTokenExpires =
        (account.expires_at ? account.expires_at * 1000 : Date.now() + 3600_000);
      token.email = (profile as any)?.email || (profile as any)?.upn || token.email;
    }

    // Refresh access token when near expiry
    if (Date.now() > (token.accessTokenExpires as number) - 60_000 && token.refreshToken) {
      const res = await fetch(`https://login.microsoftonline.com/${process.env.MICROSOFT_ENTRA_TENANT_ID}/oauth2/v2.0/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.MICROSOFT_ENTRA_CLIENT_ID!,
          client_secret: process.env.MICROSOFT_ENTRA_CLIENT_SECRET!,
          grant_type: "refresh_token",
          refresh_token: String(token.refreshToken),
          scope: SCOPES,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        token.accessToken = d.access_token;
        token.refreshToken = d.refresh_token ?? token.refreshToken;
        token.accessTokenExpires = Date.now() + d.expires_in * 1000;
      }
    }
    return token;
  },
  // Move data from JWT to session
  async session({ session, token, user }) {
      // Always provide a non-optional id string
      const idFromToken = (token?.sub as string | undefined) ?? "";
      const idFromUser = (user as any)?.id as string | undefined;
      (session.user as any).id = idFromUser ?? idFromToken ?? (session.user as any).id ?? "";

      // Keep email if available
      if ((token as any)?.email) {
        session.user.email = (token as any).email as string;
      }

      // Expose the Graph access token to client
      (session as any).accessToken = (token as any).accessToken;

      return session;
    },
  
    // session: ({ session, user }) => ({
    //   ...session,
    //   user: {
    //     ...session.user,
    //     id: user.id,
    //   },
    // }),
  },
} satisfies NextAuthConfig;
