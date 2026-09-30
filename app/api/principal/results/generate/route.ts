import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json(
      { ok: false, message: "You must be logged in." },
      { status: 401 }
    );
  }

  if (session.role !== "principal") {
    return NextResponse.json(
      { ok: false, message: "Only the principal can generate results." },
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

    /*
     * Confirm that the student belongs to the requested
     * class, session, term and school.
     */
    const [studentRows] = await db.execute(
      `
        SELECT
          s.id,
          s.first_name,
          s.middle_name,
          s.last_name
        FROM students s
        INNER JOIN student_class_assignments sca
          ON sca.student_id = s.id
        INNER JOIN classes c
          ON c.id = sca.class_id
        WHERE s.id = ?
          AND sca.class_id = ?
          AND sca.session_id = ?
          AND sca.term_id = ?
          AND c.school_id = ?
          AND s.school_id = ?
          AND sca.status = 'active'
        LIMIT 1
      `,
      [
        studentId,
        classId,
        sessionId,
        termId,
        session.schoolId,
        session.schoolId,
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
          message: "The student is not assigned to this class, session and term.",
        },
        { status: 404 }
      );
    }

    /*
     * Get all submitted subject scores for this student.
     */
    const [scoreRows] = await db.execute(
      `
        SELECT
          sc.id,
          sc.subject_id,
          sc.ca1,
          sc.ca2,
          sc.exam,
          sc.total,
          sub.name AS subject_name
        FROM scores sc
        INNER JOIN subjects sub
          ON sub.id = sc.subject_id
        WHERE sc.student_id = ?
          AND sc.class_id = ?
          AND sc.session_id = ?
          AND sc.term_id = ?
          AND sub.school_id = ?
          AND sc.status = 'submitted'
        ORDER BY sub.name ASC
      `,
      [
        studentId,
        classId,
        sessionId,
        termId,
        session.schoolId,
      ]
    );

    const scores = scoreRows as Array<{
      id: number;
      subject_id: number;
      ca1: number | null;
      ca2: number | null;
      exam: number | null;
      total: number | null;
      subject_name: string;
    }>;

    if (scores.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "No submitted subject scores were found for this student.",
        },
        { status: 400 }
      );
    }

    /*
     * Calculate the student's overall result.
     */
    const totalScore = scores.reduce(
      (sum, score) => sum + Number(score.total ?? 0),
      0
    );

    const averageScore = totalScore / scores.length;

    /*
 * Calculate class position using each student's
 * average score across their submitted subjects.
 */
const [classScoreRows] = await db.execute(
  `
    SELECT
      sc.student_id,
      sc.total
    FROM scores sc
    INNER JOIN subjects sub
      ON sub.id = sc.subject_id
    INNER JOIN student_class_assignments sca
      ON sca.student_id = sc.student_id
      AND sca.class_id = sc.class_id
      AND sca.session_id = sc.session_id
      AND sca.term_id = sc.term_id
    WHERE sc.class_id = ?
      AND sc.session_id = ?
      AND sc.term_id = ?
      AND sub.school_id = ?
      AND sc.status = 'submitted'
      AND sca.status = 'active'
    ORDER BY sc.student_id ASC
  `,
  [
    classId,
    sessionId,
    termId,
    session.schoolId,
  ]
);

const classScores = classScoreRows as Array<{
  student_id: number;
  total: number | null;
}>;

const studentAverages = new Map<
  number,
  { total: number; subjects: number }
>();

for (const score of classScores) {
  const current = studentAverages.get(score.student_id) ?? {
    total: 0,
    subjects: 0,
  };

  current.total += Number(score.total ?? 0);
  current.subjects += 1;

  studentAverages.set(score.student_id, current);
}

const rankedStudents: Array<{
  studentId: number;
  average: number;
  position?: number;
}> = Array.from(studentAverages.entries())
  .map(([id, data]) => ({
    studentId: id,
    average:
      data.subjects > 0
        ? data.total / data.subjects
        : 0,
  }))
  .sort((a, b) => b.average - a.average);

let position = 0;
let previousAverage: number | null = null;

for (let index = 0; index < rankedStudents.length; index++) {
  const student = rankedStudents[index];

  if (
    previousAverage === null ||
    student.average !== previousAverage
  ) {
    position = index + 1;
  }

  student.position = position;
  previousAverage = student.average;
}

const studentPosition =
  rankedStudents.find(
    (student) => student.studentId === studentId
  )?.position ?? null;


    /*
     * Create or update the student's result summary.
     *
     * We deliberately do not calculate position here.
     * Position will be handled after all students' results
     * have been generated.
     */
    const [existingRows] = await db.execute(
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

    const existing = existingRows as Array<{
      id: number;
      status: string;
    }>;

    if (existing.length > 0) {
      if (
        existing[0].status === "approved" ||
        existing[0].status === "published" ||
        existing[0].status === "locked"
      ) {
        return NextResponse.json(
          {
            ok: false,
            message: "This result has already moved beyond the editable stage.",
          },
          { status: 409 }
        );
      }

      await db.execute(
        `
          UPDATE results
SET
  total_score = ?,
  average_score = ?,
  position = ?,
  status = 'submitted',
  updated_at = CURRENT_TIMESTAMP
WHERE id = ?
        `,
       [totalScore, averageScore, studentPosition, existing[0].id]
      );
    } else {
      await db.execute(
        `
          INSERT INTO results (
  student_id,
  class_id,
  session_id,
  term_id,
  total_score,
  average_score,
  position,
  status
)
VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted')
        `,
        [
  studentId,
  classId,
  sessionId,
  termId,
  totalScore,
  averageScore,
  studentPosition,
]
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Student result generated successfully.",
      studentId,
      subjectsCount: scores.length,
      totalScore,
      averageScore: Number(averageScore.toFixed(2)),
    });
  } catch (error) {
    console.error("Result generation error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to generate the student result.",
      },
      { status: 500 }
    );
  }
}