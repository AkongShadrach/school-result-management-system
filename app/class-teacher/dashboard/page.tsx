import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

type ClassAssignment = {
  id: number;
  class_id: number;
  class_name: string;
  arm: string;
  session_id: number;
  session_name: string;
  term_id: number;
  term_name: string;
};

export default async function ClassTeacherDashboard() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "class_teacher" || !session.teacherId) {
    redirect("/login");
  }

  const db = getDb();

  const [rows] = await db.execute(
    `
      SELECT
        cta.id,
        cta.class_id,
        c.name AS class_name,
        c.arm,
        cta.session_id,
        s.name AS session_name,
        cta.term_id,
        t.name AS term_name
      FROM class_teacher_assignments cta
      JOIN classes c
        ON c.id = cta.class_id
      JOIN academic_sessions s
        ON s.id = cta.session_id
      JOIN terms t
        ON t.id = cta.term_id
      WHERE cta.teacher_id = ?
        AND cta.school_id = ?
        AND cta.status = 'active'
        AND c.status = 'active'
      ORDER BY s.id DESC, t.id ASC, c.name ASC, c.arm ASC
    `,
    [session.teacherId, session.schoolId]
  );

  const assignments = rows as ClassAssignment[];

  return (
    <main className="page">
      <div className="container">
        <div className="eyebrow">CLASS TEACHER PORTAL</div>

        <h1>Class Teacher Dashboard</h1>

        <p className="muted">
          Manage class remarks and psychomotor/affective assessments for your
          assigned classes.
        </p>

        {assignments.length === 0 ? (
          <div className="card">
            <h2>No Class Assignment</h2>
            <p className="muted">
              No active class teacher assignment was found for your account.
            </p>
          </div>
        ) : (
          <div className="cards">
            {assignments.map((assignment) => (
              <div className="card" key={assignment.id}>
                <h2>
                  {assignment.class_name} {assignment.arm}
                </h2>

                <p>
                  {assignment.term_name} • {assignment.session_name}
                </p>

                <p className="status">Assessment in progress</p>

                <a
                  className="button"
                  href={`/class-teacher/assessment?assignment=${assignment.id}`}
                >
                  Open Assessment
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}