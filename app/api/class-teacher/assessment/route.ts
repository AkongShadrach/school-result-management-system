import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { ok: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    if (session.role !== "class_teacher" || !session.teacherId) {
      return NextResponse.json(
        { ok: false, message: "Class teacher access required." },
        { status: 403 }
      );
    }

    const assignmentId = Number(
      request.nextUrl.searchParams.get("assignment")
    );

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return NextResponse.json(
        { ok: false, message: "Invalid assignment." },
        { status: 400 }
      );
    }

    const db = getDb();

    const [assignmentRows] = await db.execute(
      `
        SELECT
          cta.id,
          cta.class_id,
          c.name AS class_name,
          c.arm,
          cta.session_id,
          s.name AS session_name,
          cta.term_id,
          t.name AS term_name,
          cta.general_remark
        FROM class_teacher_assignments cta
        INNER JOIN classes c
          ON c.id = cta.class_id
         AND c.school_id = cta.school_id
        INNER JOIN academic_sessions s
          ON s.id = cta.session_id
         AND s.school_id = cta.school_id
        INNER JOIN terms t
          ON t.id = cta.term_id
        WHERE cta.id = ?
          AND cta.teacher_id = ?
          AND cta.school_id = ?
          AND cta.status = 'active'
          AND c.status = 'active'
        LIMIT 1
      `,
      [assignmentId, session.teacherId, session.schoolId]
    );

    const assignments = assignmentRows as Array<{
      id: number;
      class_id: number;
      class_name: string;
      arm: string | null;
      session_id: number;
      session_name: string;
      term_id: number;
      term_name: string;
      general_remark: string | null;
    }>;

    if (assignments.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "This class assignment is not authorized for your account.",
        },
        { status: 403 }
      );
    }

    const assignment = assignments[0];

    const [studentRows] = await db.execute(
      `
        SELECT
          s.id AS student_id,
          s.admission_no,
          s.first_name,
          s.middle_name,
          s.last_name,

          pa.punctuality,
          pa.neatness,
          pa.attentiveness,
          pa.teamwork,
          pa.leadership,
          pa.honesty,
          pa.status AS assessment_status,

          cr.remark AS student_remark,
          cr.status AS remark_status

        FROM student_class_assignments sca

        INNER JOIN students s
          ON s.id = sca.student_id

        LEFT JOIN psychomotor_assessments pa
          ON pa.student_id = s.id
         AND pa.class_id = sca.class_id
         AND pa.session_id = sca.session_id
         AND pa.term_id = sca.term_id

        LEFT JOIN class_remarks cr
          ON cr.student_id = s.id
         AND cr.class_id = sca.class_id
         AND cr.session_id = sca.session_id
         AND cr.term_id = sca.term_id

        WHERE s.school_id = ?
          AND sca.class_id = ?
          AND sca.session_id = ?
          AND sca.term_id = ?
          AND sca.status = 'active'
          AND s.status = 'active'

        ORDER BY
          s.first_name ASC,
          s.middle_name ASC,
          s.last_name ASC
      `,
      [
        session.schoolId,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
      ]
    );

    return NextResponse.json({
      ok: true,
      assignment,
      students: studentRows,
    });
  } catch (error) {
    console.error("Class teacher assessment GET error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to load class assessment.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { ok: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    if (session.role !== "class_teacher" || !session.teacherId) {
      return NextResponse.json(
        { ok: false, message: "Class teacher access required." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const assignmentId = Number(body.assignmentId);
    const studentId = Number(body.studentId);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return NextResponse.json(
        { ok: false, message: "Invalid assignment." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        { ok: false, message: "Invalid student." },
        { status: 400 }
      );
    }

    const requestedStatus =
      body.status === "submitted" ? "submitted" : "draft";

    const db = getDb();

    /*
     * Verify that the assignment belongs to the logged-in
     * class teacher.
     */
    const [assignmentRows] = await db.execute(
      `
        SELECT
          cta.id,
          cta.class_id,
          cta.session_id,
          cta.term_id
        FROM class_teacher_assignments cta
        INNER JOIN classes c
          ON c.id = cta.class_id
         AND c.school_id = cta.school_id
        WHERE cta.id = ?
          AND cta.teacher_id = ?
          AND cta.school_id = ?
          AND cta.status = 'active'
          AND c.status = 'active'
        LIMIT 1
      `,
      [assignmentId, session.teacherId, session.schoolId]
    );

    const assignments = assignmentRows as Array<{
      id: number;
      class_id: number;
      session_id: number;
      term_id: number;
    }>;

    if (assignments.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "This class assignment is not authorized for your account.",
        },
        { status: 403 }
      );
    }

    const assignment = assignments[0];

    /*
     * Verify that THIS EXACT STUDENT belongs to
     * THIS class + session + term.
     */
    const [studentRows] = await db.execute(
      `
        SELECT
          s.id,
          s.first_name,
          s.middle_name,
          s.last_name
        FROM student_class_assignments sca
        INNER JOIN students s
          ON s.id = sca.student_id
        WHERE sca.student_id = ?
          AND s.school_id = ?
          AND sca.class_id = ?
          AND sca.session_id = ?
          AND sca.term_id = ?
          AND sca.status = 'active'
          AND s.status = 'active'
        LIMIT 1
      `,
      [
        studentId,
        session.schoolId,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
      ]
    );

    const students = studentRows as Array<{
      id: number;
      first_name: string;
      middle_name: string | null;
      last_name: string;
    }>;

    if (students.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "This student is not assigned to the selected class, session and term.",
        },
        { status: 400 }
      );
    }

    const allowedTraits = new Set([
      "Excellent",
      "Very Good",
      "Good",
      "Needs Improvement",
    ]);

    const traits = {
      punctuality: body.punctuality ?? null,
      neatness: body.neatness ?? null,
      attentiveness: body.attentiveness ?? null,
      teamwork: body.teamwork ?? null,
      leadership: body.leadership ?? null,
      honesty: body.honesty ?? null,
    };

    for (const [traitName, value] of Object.entries(traits)) {
      if (value !== null && !allowedTraits.has(String(value))) {
        return NextResponse.json(
          {
            ok: false,
            message: `Invalid ${traitName} assessment.`,
          },
          { status: 400 }
        );
      }
    }

    const remark =
      body.remark === null || body.remark === undefined
        ? null
        : String(body.remark).trim();

    if (remark && remark.length > 1000) {
      return NextResponse.json(
        {
          ok: false,
          message: "Student remark is too long.",
        },
        { status: 400 }
      );
    }

    const dbConnection = await db.getConnection();

    try {
      await dbConnection.beginTransaction();

      /*
       * ==============================
       * PSYCHOMOTOR ASSESSMENT
       * ==============================
       */

      const [existingPsychRows] = await dbConnection.execute(
        `
          SELECT id, status
          FROM psychomotor_assessments
          WHERE student_id = ?
            AND class_id = ?
            AND session_id = ?
            AND term_id = ?
          LIMIT 1
        `,
        [
          studentId,
          assignment.class_id,
          assignment.session_id,
          assignment.term_id,
        ]
      );

      const existingPsych = (
        existingPsychRows as Array<{
          id: number;
          status: string;
        }>
      )[0];

      if (existingPsych) {
        if (
          ["submitted", "approved", "locked"].includes(existingPsych.status)
        ) {
          await dbConnection.rollback();

          return NextResponse.json(
            {
              ok: false,
              message: "This student's assessment has already been submitted.",
            },
            { status: 400 }
          );
        }

        await dbConnection.execute(
          `
            UPDATE psychomotor_assessments
            SET
              punctuality = ?,
              neatness = ?,
              attentiveness = ?,
              teamwork = ?,
              leadership = ?,
              honesty = ?,
              status = ?,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND student_id = ?
              AND class_id = ?
              AND session_id = ?
              AND term_id = ?
          `,
          [
            traits.punctuality,
            traits.neatness,
            traits.attentiveness,
            traits.teamwork,
            traits.leadership,
            traits.honesty,
            requestedStatus,
            existingPsych.id,
            studentId,
            assignment.class_id,
            assignment.session_id,
            assignment.term_id,
          ]
        );
      } else {
        await dbConnection.execute(
          `
            INSERT INTO psychomotor_assessments (
              student_id,
              class_id,
              session_id,
              term_id,
              punctuality,
              neatness,
              attentiveness,
              teamwork,
              leadership,
              honesty,
              status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [
            studentId,
            assignment.class_id,
            assignment.session_id,
            assignment.term_id,
            traits.punctuality,
            traits.neatness,
            traits.attentiveness,
            traits.teamwork,
            traits.leadership,
            traits.honesty,
            requestedStatus,
          ]
        );
      }

      /*
       * ==============================
       * INDIVIDUAL CLASS-TEACHER REMARK
       * ==============================
       */

      const [existingRemarkRows] = await dbConnection.execute(
        `
          SELECT id, status
          FROM class_remarks
          WHERE student_id = ?
            AND class_id = ?
            AND session_id = ?
            AND term_id = ?
          LIMIT 1
        `,
        [
          studentId,
          assignment.class_id,
          assignment.session_id,
          assignment.term_id,
        ]
      );

      const existingRemark = (
        existingRemarkRows as Array<{
          id: number;
          status: string;
        }>
      )[0];

      if (existingRemark) {
        if (
          ["submitted", "approved", "locked"].includes(
            existingRemark.status
          )
        ) {
          await dbConnection.rollback();

          return NextResponse.json(
            {
              ok: false,
              message:
                "This student's class-teacher remark has already been submitted.",
            },
            { status: 400 }
          );
        }

        await dbConnection.execute(
          `
            UPDATE class_remarks
            SET
              remark = ?,
              status = ?,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND student_id = ?
              AND class_id = ?
              AND session_id = ?
              AND term_id = ?
          `,
          [
            remark,
            requestedStatus,
            existingRemark.id,
            studentId,
            assignment.class_id,
            assignment.session_id,
            assignment.term_id,
          ]
        );
      } else {
        await dbConnection.execute(
          `
            INSERT INTO class_remarks (
              student_id,
              class_id,
              session_id,
              term_id,
              remark,
              status
            )
            VALUES (?, ?, ?, ?, ?, ?)
          `,
          [
            studentId,
            assignment.class_id,
            assignment.session_id,
            assignment.term_id,
            remark,
            requestedStatus,
          ]
        );
      }

      await dbConnection.commit();

      const student = students[0];

      const studentName = [
        student.first_name,
        student.middle_name,
        student.last_name,
      ]
        .filter(Boolean)
        .join(" ");

      return NextResponse.json({
        ok: true,
        message:
          requestedStatus === "submitted"
            ? `${studentName}'s assessment was submitted successfully.`
            : `${studentName}'s assessment draft was saved successfully.`,
        studentId,
        status: requestedStatus,
      });
    } catch (error) {
      await dbConnection.rollback();
      throw error;
    } finally {
      dbConnection.release();
    }
  } catch (error) {
    console.error("Class teacher assessment POST error:", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to save student assessment.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { ok: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    if (session.role !== "class_teacher" || !session.teacherId) {
      return NextResponse.json(
        { ok: false, message: "Class teacher access required." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const assignmentId = Number(body.assignmentId);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return NextResponse.json(
        { ok: false, message: "Invalid assignment." },
        { status: 400 }
      );
    }

    const generalRemark =
      body.generalRemark === null ||
      body.generalRemark === undefined
        ? ""
        : String(body.generalRemark).trim();

    if (generalRemark.length > 2000) {
      return NextResponse.json(
        { ok: false, message: "General class remark is too long." },
        { status: 400 }
      );
    }

    const db = getDb();

    const [result] = await db.execute(
      `
        UPDATE class_teacher_assignments
        SET general_remark = ?
        WHERE id = ?
          AND teacher_id = ?
          AND school_id = ?
          AND status = 'active'
      `,
      [
        generalRemark || null,
        assignmentId,
        session.teacherId,
        session.schoolId,
      ]
    );

    const affectedRows = (result as { affectedRows?: number }).affectedRows || 0;

    if (affectedRows === 0) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "This class assignment is not authorized for your account.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Class teacher's general remark saved successfully.",
    });
  } catch (error) {
    console.error("Class teacher general remark PATCH error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to save class teacher's general remark.",
      },
      { status: 500 }
    );
  }
}