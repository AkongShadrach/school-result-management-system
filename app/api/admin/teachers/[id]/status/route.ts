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

  const status = body.status;

  if (!["active", "inactive"].includes(status)) {
    return NextResponse.json(
      { error: "Invalid teacher status." },
      { status: 400 }
    );
  }

  const db = getDb();

  try {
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

    if ((teacherRows as any[]).length === 0) {
      return NextResponse.json(
        { error: "Teacher not found." },
        { status: 404 }
      );
    }

    await db.execute(
      `
      UPDATE teachers
      SET status = ?
      WHERE id = ?
        AND school_id = ?
      `,
      [status, id, session.schoolId]
    );

    return NextResponse.json({
      success: true,
      status,
      message:
        status === "active"
          ? "Teacher activated successfully."
          : "Teacher deactivated successfully.",
    });
  } catch (error) {
    console.error("Update teacher status error:", error);

    return NextResponse.json(
      {
        error:
          "Something went wrong while updating the teacher status.",
      },
      { status: 500 }
    );
  }
}