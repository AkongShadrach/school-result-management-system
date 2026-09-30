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

  const {
    admissionNo,
    firstName,
    middleName,
    lastName,
    gender,
    dateOfBirth,
    classId,
    sessionId,
    termId,
  } = body;

  if (
    !admissionNo ||
    !firstName ||
    !lastName ||
    !gender ||
    !classId ||
    !sessionId ||
    !termId
  ) {
    return NextResponse.json(
      { error: "Please complete all required fields." },
      { status: 400 }
    );
  }

  const db = getDb();
const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    // Check whether the admission number already exists.
    const [existingRows] = await connection.execute(
      `
        SELECT id
        FROM students
        WHERE school_id = ?
          AND admission_no = ?
        LIMIT 1
      `,
      [session.schoolId, admissionNo]
    );

    const existing = existingRows as Array<{ id: number }>;

    if (existing.length > 0) {
      await db.rollback();

      return NextResponse.json(
        { error: "A student with this admission number already exists." },
        { status: 409 }
      );
    }

    // Verify the selected class belongs to this school.
    const [classRows] = await db.execute(
      `
        SELECT id
        FROM classes
        WHERE id = ?
          AND school_id = ?
          AND status = 'active'
        LIMIT 1
      `,
      [classId, session.schoolId]
    );

    if ((classRows as any[]).length === 0) {
      await db.rollback();

      return NextResponse.json(
        { error: "Selected class is invalid." },
        { status: 400 }
      );
    }

    // Verify the selected academic session belongs to this school.
    const [sessionRows] = await db.execute(
      `
        SELECT id
        FROM academic_sessions
        WHERE id = ?
          AND school_id = ?
        LIMIT 1
      `,
      [sessionId, session.schoolId]
    );

    if ((sessionRows as any[]).length === 0) {
      await db.rollback();

      return NextResponse.json(
        { error: "Selected academic session is invalid." },
        { status: 400 }
      );
    }

    // Verify the selected term exists.
    const [termRows] = await db.execute(
      `
        SELECT id
        FROM terms
        WHERE id = ?
        LIMIT 1
      `,
      [termId]
    );

    if ((termRows as any[]).length === 0) {
      await db.rollback();

      return NextResponse.json(
        { error: "Selected term is invalid." },
        { status: 400 }
      );
    }

    // Create the student.
    const [studentResult] = await db.execute(
      `
        INSERT INTO students (
          school_id,
          admission_no,
          first_name,
          middle_name,
          last_name,
          gender,
          date_of_birth,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
      `,
      [
        session.schoolId,
        admissionNo.trim(),
        firstName.trim(),
        middleName?.trim() || null,
        lastName.trim(),
        gender,
        dateOfBirth || null,
      ]
    );

    const studentId = (studentResult as any).insertId;

    // Assign the student to the selected class/session/term.
    await db.execute(
      `
        INSERT INTO student_class_assignments (
          student_id,
          class_id,
          session_id,
          term_id,
          status
        )
        VALUES (?, ?, ?, ?, 'active')
      `,
      [
        studentId,
        classId,
        sessionId,
        termId,
      ]
    );

    await connection.commit();
connection.release();

return NextResponse.json(
      {
        success: true,
        studentId,
        message: "Student created successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
  await connection.rollback();
  connection.release();

    console.error("Create student error:", error);

    return NextResponse.json(
      {
        error: "Failed to create student.",
      },
      { status: 500 }
    );
  }
}