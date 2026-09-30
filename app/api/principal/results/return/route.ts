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
      {
        ok: false,
        message: "Only the principal can return results for correction.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();

    const studentId = Number(body.studentId);
    const classId = Number(body.classId);
    const sessionId = Number(body.sessionId);
    const termId = Number(body.termId);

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

      const currentStatus = results[0].status;

      if (currentStatus === "locked") {
        return NextResponse.json(
          {
            ok: false,
            message: "A locked result cannot be returned for correction.",
          },
          { status: 400 }
        );
      }

      if (currentStatus === "published") {
        return NextResponse.json(
          {
            ok: false,
            message: "A published result cannot be returned for correction.",
          },
          { status: 400 }
        );
      }

      if (currentStatus === "approved") {
        return NextResponse.json(
          {
            ok: false,
            message: "An approved result must be handled through the approval workflow.",
          },
          { status: 400 }
        );
      }

      if (
        currentStatus !== "submitted" &&
        currentStatus !== "under_review"
      ) {
        return NextResponse.json(
          {
            ok: false,
            message: `Result cannot be returned from its current status: ${currentStatus}.`,
          },
          { status: 400 }
        );
      }

      await connection.execute(
  `
  UPDATE scores
  SET
    status = 'draft',
    updated_at = CURRENT_TIMESTAMP
  WHERE student_id = ?
    AND class_id = ?
    AND session_id = ?
    AND term_id = ?
    AND status = 'submitted'
  `,
  [studentId, classId, sessionId, termId]
);

await connection.execute(
  `
  UPDATE results
  SET
    status = 'draft',
    updated_at = CURRENT_TIMESTAMP
  WHERE id = ?
  `,
  [results[0].id]
);
      return NextResponse.json({
        ok: true,
        message: "Result returned for correction successfully.",
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Return result error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to return the result for correction.",
      },
      { status: 500 }
    );
  }
}