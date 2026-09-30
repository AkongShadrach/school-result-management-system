import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getSession();

  if (!session || session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await request.json();

  const fullName = body.fullName?.trim();
  const email = body.email?.trim() || null;
  const phone = body.phone?.trim() || null;

  if (!fullName) {
    return NextResponse.json(
      { error: "Teacher full name is required." },
      { status: 400 }
    );
  }

  const db = getDb();

  try {
    // Prevent duplicate teacher email within the school.
    if (email) {
      const [existingRows] = await db.execute(
        `
        SELECT id
        FROM teachers
        WHERE school_id = ?
          AND email = ?
        LIMIT 1
        `,
        [session.schoolId, email]
      );

      if ((existingRows as any[]).length > 0) {
        return NextResponse.json(
          { error: "A teacher with this email already exists." },
          { status: 409 }
        );
      }
    }

    const [result] = await db.execute(
      `
      INSERT INTO teachers (
        school_id,
        full_name,
        email,
        phone,
        status
      )
      VALUES (?, ?, ?, ?, 'active')
      `,
      [session.schoolId, fullName, email, phone]
    );

    const teacherId = (result as any).insertId;

    return NextResponse.json(
      {
        success: true,
        teacherId,
        message: "Teacher created successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create teacher error:", error);

    return NextResponse.json(
      { error: "Something went wrong while creating the teacher." },
      { status: 500 }
    );
  }
}