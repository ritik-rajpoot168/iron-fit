// src/lib/auth.ts
import NextAuth from "next-auth";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/lib/models";
import { registerSchema } from "@/lib/validation";
import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";

const adapter = process.env.MONGODB_URI
  ? MongoDBAdapter(new MongoClient(process.env.MONGODB_URI).connect())
  : undefined;

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...(adapter ? { adapter } : {}),
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
    Credentials({
      name: "credentials",
      credentials: {
        email:    { label: "Email",    type: "email"    },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const parsed = registerSchema
          .pick({ email: true, password: true })
          .safeParse({
            email: credentials.email,
            password: credentials.password,
          });
        if (!parsed.success) return null;

        await connectDB();
        const user = await UserModel.findOne({
          email: parsed.data.email,
        });
        if (!user?.password) return null;
        const valid = await bcrypt.compare(
          parsed.data.password,
          user.password
        );
        if (!valid) return null;
        return { id: user._id.toString(), name: user.name, email: user.email, role: user.role ?? "user" };
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error:  "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      if (user?.role) token.role = user.role;
      return token;
    },
    async session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as "user" | "admin" | undefined) ?? "user";
      }
      return session;
    },
  },
});
