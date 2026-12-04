import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validation";

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

/** Without a secret Auth.js cannot sign anyone in (it answers with a "server configuration" error). */
export const authSecretConfigured = Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET);

export function logMissingAuthSecret() {
  console.error("[auth] AUTH_SECRET is not set on this server, so sign-in is disabled. Add it to the environment variables and redeploy.");
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { type: "email", label: "Email" },
        password: { type: "password", label: "Password" },
      },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;

        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        if (!user?.passwordHash) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role };
      },
    }),
    ...(googleEnabled ? [Google] : []),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      if (account?.provider !== "google") return true;
      if (!user.email) return false;

      // Keep Google customers in our own User table so orders and roles work.
      const dbUser = await db.user.upsert({
        where: { email: user.email.toLowerCase() },
        update: { image: user.image ?? undefined },
        create: {
          email: user.email.toLowerCase(),
          name: user.name ?? user.email.split("@")[0],
          image: user.image,
        },
      });
      user.id = dbUser.id;
      user.role = dbUser.role;
      return true;
    },
  },
});
