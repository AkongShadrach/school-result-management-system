import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import { calculateSubjectResult } from "@/lib/result-calculator";

export async function POST(request: Request) {
  const session = await getSession();

  // 1. Authentication
  if (!session) {
    return NextResponse.json(
      {
        ok: false,
        message: "Authentication required.",
      },
      { status: 401 }
    );
  }

  // 2. Role authorization
  if (
    session.role !== "subject_teacher" ||
    !session.teacherId
  ) {
    return NextResponse.json(
      {
        ok: false,
        message: "You are not authorized to enter scores.",
      },
      { status: 403 }
    );
  }

  let body: {
  assignmentId?: number;
  studentId?: number;
  ca1?: number | null;
  ca2?: number | null;
  misc?: number | null;
  exam?: number | null;
  status?: "draft" | "submitted";
};

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message: "Invalid request body.",
      },
      { status: 400 }
    );
  }

  const assignmentId = Number(body.assignmentId);
  const studentId = Number(body.studentId);

  if (
    !Number.isInteger(assignmentId) ||
    assignmentId <= 0 ||
    !Number.isInteger(studentId) ||
    studentId <= 0
  ) {
    return NextResponse.json(
      {
        ok: false,
        message: "Invalid assignment or student.",
      },
      { status: 400 }
    );
  }

  const ca1 =
  body.ca1 === null ||
  body.ca1 === undefined
    ? null
    : Number(body.ca1);

const ca2 =
  body.ca2 === null ||
  body.ca2 === undefined
    ? null
    : Number(body.ca2);

const misc =
  body.misc === null ||
  body.misc === undefined
    ? null
    : Number(body.misc);    

const exam =
  body.exam === null ||
  body.exam === undefined
    ? null
    : Number(body.exam);

  // Validate supplied scores.
  for (const score of [ca1, ca2, misc, exam]) {
    if (ca1 !== null && ca1 > 15) {
  return NextResponse.json(
    {
      ok: false,
      message: "CA1 cannot be greater than 15.",
    },
    { status: 400 }
  );
}

if (ca2 !== null && ca2 > 15) {
  return NextResponse.json(
    {
      ok: false,
      message: "CA2 cannot be greater than 15.",
    },
    { status: 400 }
  );
}

if (misc !== null && misc > 10) {
  return NextResponse.json(
    {
      ok: false,
      message: "MISC cannot be greater than 10.",
    },
    { status: 400 }
  );
}

if (exam !== null && exam > 60) {
  return NextResponse.json(
    {
      ok: false,
      message: "Exam cannot be greater than 60.",
    },
    { status: 400 }
  );
}
  }

  const status =
    body.status === "submitted"
      ? "submitted"
      : "draft";

  const db = getDb();

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 3. Verify that the assignment belongs to
    //    the authenticated teacher.
    const [assignmentRows] = await connection.execute(
      `
        SELECT
          tsa.id,
          tsa.teacher_id,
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

    const assignments =
      assignmentRows as Array<{
        id: number;
        teacher_id: number;
        subject_id: number;
        class_id: number;
        session_id: number;
        term_id: number;
      }>;

    if (assignments.length === 0) {
      await connection.rollback();

      return NextResponse.json(
        {
          ok: false,
          message:
            "This assignment is not authorized for your account.",
        },
        { status: 403 }
      );
    }

    const assignment = assignments[0];

    // 4. Verify that the student belongs to the
    //    exact class/session/term of the assignment.
    const [studentRows] = await connection.execute(
      `
        SELECT
          sca.student_id
        FROM student_class_assignments sca
        INNER JOIN students s
          ON s.id = sca.student_id
        WHERE sca.student_id = ?
          AND sca.class_id = ?
          AND sca.session_id = ?
          AND sca.term_id = ?
          AND sca.status = 'active'
          AND s.school_id = ?
          AND s.status = 'active'
        LIMIT 1
      `,
      [
        studentId,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
        session.schoolId,
      ]
    );

    const students =
      studentRows as Array<{
        student_id: number;
      }>;

    if (students.length === 0) {
      await connection.rollback();

      return NextResponse.json(
        {
          ok: false,
          message:
            "This student is not assigned to this class and term.",
        },
        { status: 403 }
      );
    }

    // 5. Calculate total on the server.
    const calculatedResult = calculateSubjectResult({
  ca1: ca1 ?? 0,
  ca2: ca2 ?? 0,
  misc: misc ?? 0,
  exam: exam ?? 0,
});

const grade = calculatedResult.grade;

    // 6. Check whether a score already exists.
    const [existingRows] = await connection.execute(
      `
        SELECT
          id,
          status
        FROM scores
        WHERE student_id = ?
          AND subject_id = ?
          AND class_id = ?
          AND session_id = ?
          AND term_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [
        studentId,
        assignment.subject_id,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
      ]
    );

    const existingScores =
      existingRows as Array<{
        id: number;
        status:
          | "draft"
          | "submitted"
          | "returned"
          | "approved"
          | "locked";
      }>;

    if (existingScores.length > 0) {
      const existing = existingScores[0];

      // Submitted, approved and locked records cannot
      // be silently overwritten by a draft save.
      if (
        existing.status === "submitted" ||
        existing.status === "approved" ||
        existing.status === "locked"
      ) {
        await connection.rollback();

        return NextResponse.json(
          {
            ok: false,
            message:
              "This score record can no longer be edited at this stage.",
          },
          { status: 409 }
        );
      }

      await connection.execute(
        `
          UPDATE scores
SET
  ca1 = ?,
ca2 = ?,
misc = ?,
exam = ?,
total = ?,
grade = ?,
status = ?,
  updated_at = CURRENT_TIMESTAMP
WHERE id = ?
        `,
        [
  ca1,
ca2,
misc,
exam,
calculatedResult.total,
grade,
status,
existing.id,
]
      );
    } else {
      await connection.execute(
        `
          INSERT INTO scores (
  student_id,
  subject_id,
  class_id,
  session_id,
  term_id,
  ca1,
ca2,
misc,
exam,
total,
grade,
status,
entered_by,
updated_by
)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
  studentId,
  assignment.subject_id,
  assignment.class_id,
  assignment.session_id,
  assignment.term_id,
  ca1,
  ca2,
  misc,
  exam,
  calculatedResult.total,
grade,
status,
session.teacherId,
session.teacherId,
]
      );
    }

    await connection.commit();

    return NextResponse.json({
      ok: true,
      message:
        status === "submitted"
          ? "Score submitted successfully."
          : "Score draft saved successfully.",
      total: calculatedResult.total,
    });
  } catch (error) {
  console.error("Score save error:", error);

  try {
    await connection.rollback();
  } catch (rollbackError) {
    console.error("Rollback error:", rollbackError);
  }
    return NextResponse.json(
      {
        ok: false,
        message: "Unable to save the score.",
      },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}

export async function GET(request: Request) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        {
          ok: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    if (session.role !== "subject_teacher" || !session.teacherId) {
      return NextResponse.json(
        {
          ok: false,
          message: "Only subject teachers can access score drafts.",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const assignmentId = Number(
      searchParams.get("assignmentId")
    );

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
     * Verify that the assignment belongs to the
     * authenticated teacher before returning scores.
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
     * Return only scores belonging to this exact
     * teacher assignment.
     */
    const [scoreRows] = await db.execute(
      `
        SELECT
  sc.student_id,
  sc.ca1,
  sc.ca2,
  sc.misc,
  sc.exam,
  sc.total,
  sc.status
        FROM scores sc
        WHERE sc.subject_id = ?
          AND sc.class_id = ?
          AND sc.session_id = ?
          AND sc.term_id = ?
          AND sc.status IN ('draft', 'submitted')
      `,
      [
        assignment.subject_id,
        assignment.class_id,
        assignment.session_id,
        assignment.term_id,
      ]
    );

    return NextResponse.json({
      ok: true,
      assignmentId,
      scores: scoreRows,
    });
  } catch (error) {
    console.error("Score draft retrieval error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to retrieve score drafts.",
      },
      { status: 500 }
    );
  }
}