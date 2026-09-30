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
      { ok: false, message: "Only the principal can publish results." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();

    const studentId = Number(body.studentId);
    const classId = Number(body.classId);
    const sessionId = Number(body.sessionId);
    const termId = Number(body.termId);

    if (
      !Number.isInteger(studentId) ||
      !Number.isInteger(classId) ||
      !Number.isInteger(sessionId) ||
      !Number.isInteger(termId) ||
      studentId <= 0 ||
      classId <= 0 ||
      sessionId <= 0 ||
      termId <= 0
    ) {
      return NextResponse.json(
        { ok: false, message: "Invalid result information." },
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

    if (results[0].status === "published") {
      return NextResponse.json({
        ok: true,
        message: "Result is already published.",
      });
    }

    if (results[0].status !== "approved") {
      return NextResponse.json(
        {
          ok: false,
          message: `Only approved results can be published. Current status: ${results[0].status}.`,
        },
        { status: 400 }
      );
    }

    await db.execute(
      `
        UPDATE results
        SET
          status = 'published',
          published_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [results[0].id]
    );

    return NextResponse.json({
      ok: true,
      message: "Result published successfully.",
    });
  } catch (error) {
    console.error("Result publishing error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to publish the result.",
      },
      { status: 500 }
    );
  }
}