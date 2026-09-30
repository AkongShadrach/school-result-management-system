import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "school_session";
const SESSION_MAX_AGE = 60 * 60 * 8; // 8 hours

export type SessionData = {
  userId: string;
  schoolId: string;
  role: string;
  teacherId: number | null;
  expiresAt: number;
};

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;

  if (!secret) {
    throw new Error("SESSION_SECRET is not configured");
  }

  return secret;
}

function sign(value: string) {
  return createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("base64url");
}

function encode(data: SessionData) {
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  const signature = sign(payload);

  return `${payload}.${signature}`;
}

function decode(value: string): SessionData | null {
  try {
    const [payload, signature] = value.split(".");

    if (!payload || !signature) {
      return null;
    }

    const expectedSignature = sign(payload);

    const provided = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);

    if (
      provided.length !== expected.length ||
      !timingSafeEqual(provided, expected)
    ) {
      return null;
    }

    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as SessionData;

    if (!data.expiresAt || Date.now() >= data.expiresAt) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

export async function createSession(data: {
  userId: string;
  schoolId: string;
  role: string;
  teacherId: number | null;
}) {
  const expiresAt = Date.now() + SESSION_MAX_AGE * 1000;

  const session: SessionData = {
    ...data,
    expiresAt,
  };

  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, encode(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(SESSION_COOKIE)?.value;

  if (!value) {
    return null;
  }

  return decode(value);
}

export async function clearSession() {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}