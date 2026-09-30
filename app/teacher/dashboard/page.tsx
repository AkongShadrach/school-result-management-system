import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

type Assignment = {
  assignment_id: number;
  subject_name: string;
  class_name: string;
  arm: string;
  term_name: string;
  session_name: string;
  assignment_status: string;
};

export default async function TeacherDashboard() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "subject_teacher" || !session.teacherId) {
    redirect("/login");
  }

  const db = getDb();

  const [rows] = await db.execute(
    `
      SELECT
        tsa.id AS assignment_id,
        sub.name AS subject_name,
        c.name AS class_name,
        c.arm AS arm,
        trm.name AS term_name,
        ses.name AS session_name,
        tsa.status AS assignment_status
      FROM teacher_subject_assignments tsa
      INNER JOIN subjects sub
        ON sub.id = tsa.subject_id
      INNER JOIN classes c
        ON c.id = tsa.class_id
      INNER JOIN terms trm
        ON trm.id = tsa.term_id
      INNER JOIN academic_sessions ses
        ON ses.id = tsa.session_id
      WHERE tsa.teacher_id = ?
        AND tsa.status = 'active'
        AND sub.school_id = ?
        AND c.school_id = ?
      ORDER BY
        sub.name,
        c.level_order,
        c.name,
        c.arm
    `,
    [session.teacherId, session.schoolId, session.schoolId]
  );

  const assignments = rows as Assignment[];

  const assignedSubjects = new Set(
    assignments.map((assignment) => assignment.subject_name)
  ).size;

  const assignedClasses = new Set(
    assignments.map(
      (assignment) =>
        `${assignment.class_name}|${assignment.arm}`
    )
  ).size;

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">School Result System</div>

        <p style={{ color: "#b9c5d5" }}>
          Subject Teacher
        </p>

        <Link
          className="side-item active"
          href="/teacher/dashboard"
        >
          Dashboard
        </Link>

        <Link
          className="side-item"
          href="/teacher/scores"
        >
          Enter Scores
        </Link>

        <Link
          className="side-item"
          href="/api/auth/logout"
        >
          Sign out
        </Link>
      </aside>

      <main className="main">
        <div className="eyebrow">Teacher workspace</div>

        <h1 style={{ fontSize: 42 }}>
          Teacher Dashboard
        </h1>

        <p className="muted">
          Only your assigned classes and subjects are displayed.
        </p>

        <div className="stats">
          <div className="stat">
            <span className="muted">
              Assigned subjects
            </span>

            <strong>{assignedSubjects}</strong>
          </div>

          <div className="stat">
            <span className="muted">
              Assigned classes
            </span>

            <strong>{assignedClasses}</strong>
          </div>

          <div className="stat">
            <span className="muted">
              Active assignments
            </span>

            <strong>{assignments.length}</strong>
          </div>

          <div className="stat">
            <span className="muted">
              Teacher
            </span>

            <strong>
              {session.teacherId}
            </strong>
          </div>
        </div>

        <section className="card">
          <h2>My score-entry assignments</h2>

          {assignments.length === 0 ? (
            <p className="muted">
              No active score-entry assignments have been
              assigned to your account.
            </p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Term</th>
                  <th>Session</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {assignments.map((assignment) => (
                  <tr key={assignment.assignment_id}>
                    <td>
                      {assignment.subject_name}
                    </td>

                    <td>
                      {assignment.class_name}{" "}
                      {assignment.arm}
                    </td>

                    <td>
                      {assignment.term_name}
                    </td>

                    <td>
                      {assignment.session_name}
                    </td>

                    <td>
                      <span className="badge">
                        Active
                      </span>
                    </td>

                    <td>
                      <Link
                        className="button"
                        href={`/teacher/scores?assignment=${assignment.assignment_id}`}
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}