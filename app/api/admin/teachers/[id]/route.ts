import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();

  if (!session || session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { id } = await params;
  const body = await request.json();

  const fullName = String(body.fullName || "").trim();
  const email = String(body.email || "").trim();
  const phone = String(body.phone || "").trim();

  if (!fullName) {
    return NextResponse.json(
      { error: "Full name is required." },
      { status: 400 }
    );
  }

  if (!email) {
    return NextResponse.json(
      { error: "Email address is required." },
      { status: 400 }
    );
  }

  const db = getDb();

  try {
    // Make sure the teacher belongs to this school.
    const [teacherRows] = await db.execute(
      `
      SELECT id
      FROM teachers
      WHERE id = ?
        AND school_id = ?
      LIMIT 1
      `,
      [id, session.schoolId]
    );

    const teachers = teacherRows as any[];

    if (teachers.length === 0) {
      return NextResponse.json(
        { error: "Teacher not found." },
        { status: 404 }
      );
    }

    // Prevent another teacher in the same school
    // from using the same email address.
    const [emailRows] = await db.execute(
      `
      SELECT id
      FROM teachers
      WHERE email = ?
        AND school_id = ?
        AND id <> ?
      LIMIT 1
      `,
      [email, session.schoolId, id]
    );

    const existingEmail = emailRows as any[];

    if (existingEmail.length > 0) {
      return NextResponse.json(
        { error: "Another teacher already uses this email address." },
        { status: 409 }
      );
    }

    await db.execute(
      `
      UPDATE teachers
      SET
        full_name = ?,
        email = ?,
        phone = ?
      WHERE id = ?
        AND school_id = ?
      `,
      [
        fullName,
        email,
        phone || null,
        id,
        session.schoolId,
      ]
    );

    return NextResponse.json({
      success: true,
      message: "Teacher updated successfully.",
    });
  } catch (error) {
    console.error("Update teacher error:", error);

    return NextResponse.json(
      {
        error:
          "Something went wrong while updating the teacher.",
      },
      { status: 500 }
    );
  }
}