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
cta.general_remark,
t.name AS term_name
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

    ORDER BY s.first_name ASC, s.middle_name ASC, s.last_name ASC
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
    const assessments = body.assessments;

    const generalRemark =
  body.generalRemark === null || body.generalRemark === undefined
    ? null
    : String(body.generalRemark).trim();

if (generalRemark && generalRemark.length > 2000) {
  return NextResponse.json(
    { ok: false, message: "General class remark is too long." },
    { status: 400 }
  );
}

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return NextResponse.json(
        { ok: false, message: "Invalid assignment." },
        { status: 400 }
      );
    }

    if (!Array.isArray(assessments) || assessments.length === 0) {
      return NextResponse.json(
        { ok: false, message: "No assessment data was provided." },
        { status: 400 }
      );
    }

    const db = getDb();

    // Verify that this assignment belongs to the logged-in class teacher.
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

    const allowedTraits = new Set([
      "Excellent",
      "Very Good",
      "Good",
      "Needs Improvement",
    ]);

    const dbConnection = await db.getConnection();

    try {
      await dbConnection.beginTransaction();

      let savedCount = 0;

      for (const item of assessments) {
        const studentId = Number(item.studentId);

        if (!Number.isInteger(studentId) || studentId <= 0) {
          throw new Error("Invalid student ID.");
        }

        // Confirm the student belongs to this exact class/session/term.
        const [studentRows] = await dbConnection.execute(
  `
    SELECT
      s.id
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

        if ((studentRows as unknown[]).length === 0) {
          throw new Error(
            `Student ${studentId} is not assigned to this class, session and term.`
          );
        }

        const traits = {
          punctuality: item.punctuality ?? null,
          neatness: item.neatness ?? null,
          attentiveness: item.attentiveness ?? null,
          teamwork: item.teamwork ?? null,
          leadership: item.leadership ?? null,
          honesty: item.honesty ?? null,
        };

        for (const [traitName, value] of Object.entries(traits)) {
          if (value !== null && !allowedTraits.has(String(value))) {
            throw new Error(`Invalid ${traitName} assessment.`);
          }
        }

        const remark =
          item.remark === null || item.remark === undefined
            ? null
            : String(item.remark).trim();

        if (remark && remark.length > 1000) {
          throw new Error("Student remark is too long.");
        }

        const requestedStatus =
          item.status === "submitted" ? "submitted" : "draft";

        // Check existing psychomotor assessment.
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
            throw new Error(
              `Assessment for student ${studentId} can no longer be edited.`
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

        // Save the student's class-teacher remark.
        const [existingRemarkRows] = await dbConnection.execute(
          `
            SELECT id, status
            FROM class_remarks
            WHERE student_id = ?
              AND term_id = ?
            LIMIT 1
          `,
          [studentId, assignment.term_id]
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
            throw new Error(
              `Class remark for student ${studentId} can no longer be edited.`
            );
          }

          await dbConnection.execute(
            `
              UPDATE class_remarks
              SET
                class_id = ?,
                session_id = ?,
                remark = ?,
                status = ?,
                updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `,
            [
              assignment.class_id,
              assignment.session_id,
              remark,
              requestedStatus,
              existingRemark.id,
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

        savedCount++;
      }

      await dbConnection.execute(
  `
    UPDATE class_teacher_assignments
    SET
      general_remark = ?
    WHERE id = ?
      AND teacher_id = ?
      AND school_id = ?
      AND status = 'active'
  `,
  [
    generalRemark,
    assignmentId,
    session.teacherId,
    session.schoolId,
  ]
);

console.log("GENERAL REMARK UPDATE:", {
  generalRemark,
});

await dbConnection.commit();

return NextResponse.json({
        ok: true,
        message:
          requestedStatusMessage(assessments),
        saved: savedCount,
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
            : "Unable to save class assessment.",
      },
      { status: 500 }
    );
  }
}

function requestedStatusMessage(
  assessments: Array<{ status?: string }>
) {
  const hasSubmitted = assessments.some(
    (item) => item.status === "submitted"
  );

  return hasSubmitted
    ? "Class assessment submitted successfully."
    : "Class assessment draft saved successfully.";
}