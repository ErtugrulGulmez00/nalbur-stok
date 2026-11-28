import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret");
const COOKIE = "nbstok_session";

export type Session = {
  userId: string;
  tenantId: string;
  email: string;
  name: string;
  role: string;
  businessName: string;
};

export async function createSession(payload: Session) {
  const token = await new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);
  const c = await cookies();
  c.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  const c = await cookies();
  c.delete(COOKIE);
}

export async function getSession(): Promise<Session | null> {
  try {
    const c = await cookies();
    const token = c.get(COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/giris");
  return s;
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function signup(data: {
  businessName: string;
  name: string;
  email: string;
  password: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new Error("Bu e-posta zaten kayıtlı");

  const slug =
    data.businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6);

  const tenant = await prisma.tenant.create({
    data: {
      name: data.businessName,
      slug,
      cashAccounts: {
        create: [
          { name: "Kasa", kind: "cash" },
          { name: "Banka", kind: "bank" },
          { name: "POS", kind: "pos" },
        ],
      },
    },
  });

  const user = await prisma.user.create({
    data: {
      tenantId: tenant.id,
      email: data.email,
      name: data.name,
      passwordHash: await hashPassword(data.password),
      role: "owner",
    },
  });

  await createSession({
    userId: user.id,
    tenantId: tenant.id,
    email: user.email,
    name: user.name,
    role: user.role,
    businessName: tenant.name,
  });

  return { user, tenant };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { tenant: true },
  });
  if (!user) throw new Error("E-posta veya şifre hatalı");
  if (!(await verifyPassword(password, user.passwordHash)))
    throw new Error("E-posta veya şifre hatalı");

  await createSession({
    userId: user.id,
    tenantId: user.tenantId,
    email: user.email,
    name: user.name,
    role: user.role,
    businessName: user.tenant.name,
  });
  return user;
}
