import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        {
          ok: false,
          message: "You must be signed in.",
        },
        { status: 401 }
      );
    }

    if (
      session.role !== "subject_teacher" ||
      !session.teacherId ||
      !session.schoolId
    ) {
      return NextResponse.json(
        {
          ok: false,
          message: "Only authorized subject teachers can submit scores.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();

    const assignmentId = Number(body.assignmentId);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Invalid assignment ID.",
        },
        { status: 400 }
      );
    }

    const db = getDb();

    /*
     * Verify that this assignment belongs to the
     * authenticated teacher and school.
     */
    const [assignmentRows] = await db.execute(
      `
        SELECT
          tsa.id,
          tsa.subject_id,
          tsa.class_id,
          tsa.session_id,
          tsa.term_id
        FROM teacher_subject_assignments tsa
        INNER JOIN subjects sub
          ON sub.id = tsa.subject_id
        INNER JOIN classes c
          ON c.id = tsa.class_id
        WHERE tsa.id = ?
          AND tsa.teacher_id = ?
          AND tsa.status = 'active'
          AND sub.school_id = ?
          AND c.school_id = ?
        LIMIT 1
      `,
      [
        assignmentId,
        session.teacherId,
        session.schoolId,
        session.schoolId,
      ]
    );

    const assignments = assignmentRows as {
      id: number;
      subject_id: number;
      class_id: number;
      session_id: number;
      term_id: number;
    }[];

    if (assignments.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "This assignment is not authorized for your account.",
        },
        { status: 403 }
      );
    }

    const assignment = assignments[0];

    /*
     * Make sure there are scores to submit.
     */
    const [scoreRows] = await db.execute(
      `
        SELECT id
        FROM scores
        WHERE subject_id = ?
          AND class_id = ?
          AND session_id = ?
          AND term_id = ?
          AND status = 'draft'
      `,
      [
        assignment.subject_id,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
      ]
    );

    const draftScores = scoreRows as { id: number }[];

    if (draftScores.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "There are no draft scores to submit.",
        },
        { status: 400 }
      );
    }

    /*
     * Submit all draft scores belonging to this exact
     * teacher assignment.
     */
    const [result] = await db.execute(
      `
        UPDATE scores
        SET
          status = 'submitted',
          updated_by = ?
        WHERE subject_id = ?
          AND class_id = ?
          AND session_id = ?
          AND term_id = ?
          AND status = 'draft'
      `,
      [
        session.teacherId,
        assignment.subject_id,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
      ]
    );

    const updateResult = result as {
      affectedRows: number;
    };

    return NextResponse.json({
      ok: true,
      message: "Scores submitted successfully.",
      submitted: updateResult.affectedRows,
    });
  } catch (error) {
    console.error("Score submission error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to submit scores.",
      },
      { status: 500 }
    );
  }
}