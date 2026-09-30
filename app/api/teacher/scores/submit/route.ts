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
    const studentId = Number(body.studentId);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Invalid assignment ID.",
        },
        { status: 400 }
      );
    }

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Invalid student ID.",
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
     * Find the student's draft score for this exact
     * teacher assignment.
     */
    const [scoreRows] = await db.execute(
      `
        SELECT id
        FROM scores
        WHERE student_id = ?
          AND subject_id = ?
          AND class_id = ?
          AND session_id = ?
          AND term_id = ?
          AND status = 'draft'
        LIMIT 1
      `,
      [
        studentId,
        assignment.subject_id,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
      ]
    );

    const scores = scoreRows as { id: number }[];

    if (scores.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "No draft score was found for this student.",
        },
        { status: 400 }
      );
    }

    /*
     * Submit only this student's score.
     */
    await db.execute(
      `
        UPDATE scores
        SET
          status = 'submitted',
          updated_by = ?
        WHERE id = ?
          AND student_id = ?
          AND subject_id = ?
          AND class_id = ?
          AND session_id = ?
          AND term_id = ?
          AND status = 'draft'
      `,
      [
        session.teacherId,
        scores[0].id,
        studentId,
        assignment.subject_id,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
      ]
    );

    return NextResponse.json({
      ok: true,
      message: "Student score submitted successfully.",
      submitted: 1,
      studentId,
    });
  } catch (error) {
    console.error("Score submission error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to submit student score.",
      },
      { status: 500 }
    );
  }
}