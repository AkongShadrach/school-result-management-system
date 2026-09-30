import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { createSession } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { ok: false, message: "Email and password are required." },
        { status: 400 }
      );
    }

    const db = getDb();

    const [rows] = await db.execute(
      `
        SELECT
          id,
          school_id,
          full_name,
          email,
          password_hash,
          role,
          teacher_id,
          status
        FROM user_profiles
        WHERE LOWER(email) = ?
        LIMIT 1
      `,
      [email]
    );

    const users = rows as Array<{
      id: string;
      school_id: string;
      full_name: string;
      email: string;
      password_hash: string | null;
      role: string;
      teacher_id: number | null;
      status: string;
    }>;

    if (users.length === 0) {
      return NextResponse.json(
        { ok: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    const user = users[0];

    if (user.status !== "active") {
      return NextResponse.json(
        { ok: false, message: "This account is inactive." },
        { status: 403 }
      );
    }

    if (!user.password_hash) {
      return NextResponse.json(
        { ok: false, message: "This account has not been configured for login." },
        { status: 403 }
      );
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return NextResponse.json(
        { ok: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession({
      userId: user.id,
      schoolId: user.school_id,
      role: user.role,
      teacherId: user.teacher_id,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        fullName: user.full_name,
        role: user.role,
        teacherId: user.teacher_id,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      { ok: false, message: "Unable to process login." },
      { status: 500 }
    );
  }
}