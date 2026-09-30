import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function PUT(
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

  const {
    admissionNo,
    firstName,
    middleName,
    lastName,
    gender,
    dateOfBirth,
  } = body;

  if (!admissionNo || !firstName || !lastName || !gender) {
    return NextResponse.json(
      { error: "Please complete all required fields." },
      { status: 400 }
    );
  }

  const db = getDb();
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Confirm the student belongs to this school.
    const [studentRows] = await connection.execute(
      `
      SELECT id
      FROM students
      WHERE id = ?
        AND school_id = ?
      LIMIT 1
      `,
      [id, session.schoolId]
    );

    if ((studentRows as any[]).length === 0) {
      await connection.rollback();
      connection.release();

      return NextResponse.json(
        { error: "Student not found." },
        { status: 404 }
      );
    }

    // Prevent another student in the same school
    // from using the same admission number.
    const [duplicateRows] = await connection.execute(
      `
      SELECT id
      FROM students
      WHERE school_id = ?
        AND admission_no = ?
        AND id <> ?
      LIMIT 1
      `,
      [session.schoolId, admissionNo.trim(), id]
    );

    if ((duplicateRows as any[]).length > 0) {
      await connection.rollback();
      connection.release();

      return NextResponse.json(
        { error: "Another student already uses this admission number." },
        { status: 409 }
      );
    }

    await connection.execute(
      `
      UPDATE students
      SET
        admission_no = ?,
        first_name = ?,
        middle_name = ?,
        last_name = ?,
        gender = ?,
        date_of_birth = ?
      WHERE id = ?
        AND school_id = ?
      `,
      [
        admissionNo.trim(),
        firstName.trim(),
        middleName?.trim() || null,
        lastName.trim(),
        gender,
        dateOfBirth || null,
        id,
        session.schoolId,
      ]
    );

    await connection.commit();
    connection.release();

    return NextResponse.json({
      success: true,
      message: "Student updated successfully.",
    });
  } catch (error) {
    await connection.rollback();
    connection.release();

    console.error("Update student error:", error);

    return NextResponse.json(
      { error: "Something went wrong while updating the student." },
      { status: 500 }
    );
  }
}