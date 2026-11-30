import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import EmailProvider from "next-auth/providers/email";
import { db } from "./db";
import { sendEmail } from "./email";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  providers: [
    EmailProvider({
      server: process.env.EMAIL_SERVER ?? { host: "localhost", port: 25 },
      from: process.env.EMAIL_FROM ?? "Stammify <noreply@stammify.app>",
      async sendVerificationRequest({ identifier, url }) {
        await sendEmail({
          to: identifier,
          subject: "Dein Anmeldelink für Stammify",
          text: `Melde dich bei Stammify an: ${url}`,
          html: `<p>Mit diesem Link meldest du dich bei Stammify an:</p><p><a href="${url}">Sicher anmelden</a></p><p>Falls du den Link nicht angefordert hast, kannst du diese E-Mail ignorieren.</p>`,
        });
      },
    }),
  ],
  pages: {
    signIn: "/anmelden",
    verifyRequest: "/anmelden/bestaetigung",
  },
  callbacks: {
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
  },
});
