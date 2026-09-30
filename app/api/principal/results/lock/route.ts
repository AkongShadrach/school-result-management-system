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
      { ok: false, message: "Only the principal can lock results." },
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

    const [resultRows] = await db.execute(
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

    if (results[0].status === "locked") {
      return NextResponse.json({
        ok: true,
        message: "Result is already locked.",
      });
    }

    if (results[0].status !== "published") {
      return NextResponse.json(
        {
          ok: false,
          message: `Only published results can be locked. Current status: ${results[0].status}.`,
        },
        { status: 400 }
      );
    }

    await db.execute(
      `
        UPDATE results
        SET
          status = 'locked',
          locked_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [results[0].id]
    );

    return NextResponse.json({
      ok: true,
      message: "Result locked successfully.",
    });
  } catch (error) {
    console.error("Result locking error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to lock the result.",
      },
      { status: 500 }
    );
  }
}