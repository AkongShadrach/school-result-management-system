import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json(
      { ok: false, message: "Authentication required." },
      { status: 401 }
    );
  }

  if (session.role !== "principal") {
    return NextResponse.json(
      { ok: false, message: "Only the principal can approve results." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();

    const studentId = Number(body.studentId);
    const classId = Number(body.classId);
    const sessionId = Number(body.sessionId);
    const termId = Number(body.termId);

    const principalRemark =
  typeof body.principalRemark === "string"
    ? body.principalRemark.trim()
    : "";

    if (!studentId || !classId || !sessionId || !termId) {
      return NextResponse.json(
        { ok: false, message: "Missing result information." },
        { status: 400 }
      );
    }

    const db = getDb();
    const connection = await db.getConnection();

    try {
      const [resultRows] = await connection.execute(
        `
        SELECT id, status
        FROM results
        WHERE student_id = ?
          AND class_id = ?
          AND session_id = ?
          AND term_id = ?
        LIMIT 1
        `,
        [studentId, classId, sessionId, termId]
      );

      const results = resultRows as Array<{
        id: number;
        status: string;
      }>;

      if (results.length === 0) {
        return NextResponse.json(
          { ok: false, message: "Result record not found." },
          { status: 404 }
        );
      }

      if (results[0].status === "approved") {
        return NextResponse.json({
          ok: true,
          message: "Result is already approved.",
        });
      }

      if (results[0].status !== "submitted" && results[0].status !== "under_review") {
        return NextResponse.json(
          {
            ok: false,
            message: `Result cannot be approved from its current status: ${results[0].status}.`,
          },
          { status: 400 }
        );
      }

      await connection.execute(
        `
        UPDATE results
SET
  status = 'approved',
  principal_remark = ?,
  approved_at = CURRENT_TIMESTAMP,
  updated_at = CURRENT_TIMESTAMP
WHERE id = ?
        `,
        [principalRemark, results[0].id]
      );

      return NextResponse.json({
        ok: true,
        message: "Result approved successfully.",
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Result approval error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to approve the result.",
      },
      { status: 500 }
    );
  }
}