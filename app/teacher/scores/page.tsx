import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import ScoreEntryForm from "./ScoreEntryForm";

type PageProps = {
  searchParams: Promise<{
    assignment?: string;
  }>;
};

type Assignment = {
  id: number;
  subject_id: number;
  subject_name: string;
  class_id: number;
  class_name: string;
  arm: string;
  session_id: number;
  term_id: number;
  term_name: string;
  session_name: string;
};

type Student = {
  student_id: number;
  admission_no: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
};

type ScoreRecord = {
  student_id: number;
  ca1: number | string | null;
  ca2: number | string | null;
  misc: number | string | null;
  exam: number | string | null;
  total: number | string | null;
  status: string | null;
};

export default async function TeacherScoresPage({
  searchParams,
}: PageProps) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "subject_teacher" || !session.teacherId) {
    redirect("/login");
  }

  const params = await searchParams;
  const assignmentId = Number(params.assignment);

  if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
    redirect("/teacher/dashboard");
  }

  const db = getDb();

  /*
   * First verify that this assignment belongs to
   * the authenticated teacher and school.
   */
  const [assignmentRows] = await db.execute(
    `
      SELECT
        tsa.id,
        tsa.subject_id,
        sub.name AS subject_name,
        tsa.class_id,
        c.name AS class_name,
        c.arm AS arm,
        tsa.session_id,
        tsa.term_id,
        trm.name AS term_name,
        ses.name AS session_name
      FROM teacher_subject_assignments tsa
      INNER JOIN subjects sub
        ON sub.id = tsa.subject_id
      INNER JOIN classes c
        ON c.id = tsa.class_id
      INNER JOIN terms trm
        ON trm.id = tsa.term_id
      INNER JOIN academic_sessions ses
        ON ses.id = tsa.session_id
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

  const assignments = assignmentRows as Assignment[];

  if (assignments.length === 0) {
    redirect("/teacher/dashboard");
  }

  const assignment = assignments[0];

  /*
   * Load only the active students belonging to
   * this exact class, session and term.
   */
  const [studentRows] = await db.execute(
    `
      SELECT
        s.id AS student_id,
        s.admission_no,
        s.first_name,
        s.middle_name,
        s.last_name
      FROM student_class_assignments sca
      INNER JOIN students s
        ON s.id = sca.student_id
      WHERE sca.class_id = ?
        AND sca.session_id = ?
        AND sca.term_id = ?
        AND sca.status = 'active'
        AND s.school_id = ?
        AND s.status = 'active'
      ORDER BY
        s.last_name,
        s.first_name,
        s.middle_name
    `,
    [
      assignment.class_id,
      assignment.session_id,
      assignment.term_id,
      session.schoolId,
    ]
  );

  const students = studentRows as Student[];

  /*
   * Load existing scores for this exact assignment.
   *
   * This allows previously saved drafts and submitted
   * scores to appear when the teacher returns to the page.
   */
  const [scoreRows] = await db.execute(
    `
      SELECT
        student_id,
        ca1,
        ca2,
        misc,
        exam,
        total,
        status
      FROM scores
      WHERE subject_id = ?
        AND class_id = ?
        AND session_id = ?
        AND term_id = ?
        AND student_id IN (
          SELECT sca.student_id
          FROM student_class_assignments sca
          INNER JOIN students s
            ON s.id = sca.student_id
          WHERE sca.class_id = ?
            AND sca.session_id = ?
            AND sca.term_id = ?
            AND sca.status = 'active'
            AND s.school_id = ?
            AND s.status = 'active'
        )
      ORDER BY student_id
    `,
    [
      assignment.subject_id,
      assignment.class_id,
      assignment.session_id,
      assignment.term_id,
      assignment.class_id,
      assignment.session_id,
      assignment.term_id,
      session.schoolId,
    ]
  );

  const initialScores = scoreRows as ScoreRecord[];

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">School Result System</div>

        <p style={{ color: "#b9c5d5" }}>
          Subject Teacher
        </p>

        <a
          className="side-item"
          href="/teacher/dashboard"
        >
          Dashboard
        </a>

        <a
          className="side-item active"
          href={`/teacher/scores?assignment=${assignment.id}`}
        >
          Enter Scores
        </a>
      </aside>

      <main className="main">
        <div className="eyebrow">Score entry</div>

        <h1 style={{ fontSize: 42 }}>
          {assignment.subject_name} — {assignment.class_name}{" "}
          {assignment.arm}
        </h1>

        <p className="muted">
          {assignment.term_name} • {assignment.session_name}
        </p>

        <ScoreEntryForm
          assignmentId={assignment.id}
          students={students}
          initialScores={initialScores}
        />
      </main>
    </div>
  );
}