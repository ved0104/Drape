import { getServerSession, type NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";

const e = process.env;
export const enabled = Boolean(
  e.GOOGLE_CLIENT_ID &&
  e.GOOGLE_CLIENT_SECRET &&
  e.NEXTAUTH_SECRET &&
  e.MONGODB_URI &&
  !e.MONGODB_URI.includes("<db_password>"),
);
export const options: NextAuthOptions = {
  providers: [
    Google({
      clientId: e.GOOGLE_CLIENT_ID || "",
      clientSecret: e.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ profile }) {
      return (
        enabled &&
        !!profile?.email &&
        (profile as { email_verified?: boolean }).email_verified === true
      );
    },
    async session({ session, token }) {
      return { ...session, user: { ...session.user, id: token.sub } };
    },
  },
};
export async function currentUser() {
  if (!enabled) return null;
  const user = (await getServerSession(options))?.user as
    { id?: string; email?: string; name?: string } | undefined;
  if (!user?.id || !user.email) return null;
  return {
    userId: user.id,
    email: user.email,
    displayName: user.name || user.email.split("@")[0],
    admin: user.email.toLowerCase() === e.ADMIN_EMAIL?.trim().toLowerCase(),
  };
}
