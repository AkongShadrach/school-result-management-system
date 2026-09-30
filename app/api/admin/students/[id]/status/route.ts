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
      { error: "Invalid student status." },
      { status: 400 }
    );
  }

  const db = getDb();

  try {
    const [result] = await db.execute(
      `
      UPDATE students
      SET status = ?
      WHERE id = ?
        AND school_id = ?
      `,
      [status, id, session.schoolId]
    );

    const affectedRows = (result as any).affectedRows;

    if (affectedRows === 0) {
      return NextResponse.json(
        { error: "Student not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      status,
      message:
        status === "active"
          ? "Student activated successfully."
          : "Student deactivated successfully.",
    });
  } catch (error) {
    console.error("Update student status error:", error);

    return NextResponse.json(
      { error: "Something went wrong while updating the student status." },
      { status: 500 }
    );
  }
}