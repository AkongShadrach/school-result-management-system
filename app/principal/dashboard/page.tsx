import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export default async function PrincipalDashboard() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "principal") {
    redirect("/login");
  }

  const db = getDb();

  // Get the current/latest academic session.
  const [sessionRows] = await db.execute(
  `
    SELECT id, name
    FROM academic_sessions
    WHERE school_id = ?
    ORDER BY CAST(SUBSTRING_INDEX(name, '/', 1) AS UNSIGNED) DESC
    LIMIT 1
  `,
  [session.schoolId]
);

  const academicSessions = sessionRows as Array<{
    id: number;
    name: string;
  }>;

  if (academicSessions.length === 0) {
    return (
      <main className="page">
        <div className="container">
          <div className="eyebrow">PRINCIPAL PORTAL</div>
          <h1>Principal Dashboard</h1>
          <p className="muted">
            No academic session has been configured yet.
          </p>
        </div>
      </main>
    );
  }

  const currentSession = academicSessions[0];

  // Get the latest term.
  const [termRows] = await db.execute(
  `
    SELECT id, name
    FROM terms
    ORDER BY id DESC
    LIMIT 1
  `
);

  const terms = termRows as Array<{
    id: number;
    name: string;
  }>;

  if (terms.length === 0) {
    return (
      <main className="page">
        <div className="container">
          <div className="eyebrow">PRINCIPAL PORTAL</div>
          <h1>Principal Dashboard</h1>
          <p className="muted">
            No academic term has been configured yet.
          </p>
        </div>
      </main>
    );
  }

  const currentTerm = terms[0];

  /*
   * Get every active class and calculate:
   *
   * total_students = students currently assigned to the class
   *
   * ready_students = students who have submitted scores
   * for all subjects assigned to that class/session/term.
   */
  const [classRows] = await db.execute(
    `
      SELECT
        c.id,
        c.name AS class_name,
        c.arm,

        COUNT(DISTINCT sca.student_id) AS total_students,

        COUNT(
          DISTINCT CASE
            WHEN COALESCE(ss.submitted_subjects, 0) >=
                 COALESCE(ts.subject_count, 0)
                 AND COALESCE(ts.subject_count, 0) > 0
            THEN sca.student_id
          END
        ) AS ready_students

      FROM classes c

      LEFT JOIN student_class_assignments sca
        ON sca.class_id = c.id
        AND sca.session_id = ?
        AND sca.term_id = ?
        AND sca.status = 'active'

      LEFT JOIN (
        SELECT
          student_id,
          class_id,
          session_id,
          term_id,
          COUNT(DISTINCT subject_id) AS submitted_subjects
        FROM scores
        WHERE status = 'submitted'
        GROUP BY
          student_id,
          class_id,
          session_id,
          term_id
      ) ss
        ON ss.student_id = sca.student_id
        AND ss.class_id = c.id
        AND ss.session_id = ?
        AND ss.term_id = ?

      LEFT JOIN (
        SELECT
          class_id,
          session_id,
          term_id,
          COUNT(DISTINCT subject_id) AS subject_count
        FROM teacher_subject_assignments
        WHERE status = 'active'
        GROUP BY
          class_id,
          session_id,
          term_id
      ) ts
        ON ts.class_id = c.id
        AND ts.session_id = ?
        AND ts.term_id = ?

      WHERE c.school_id = ?
        AND c.status = 'active'

      GROUP BY
        c.id,
        c.name,
        c.arm

      ORDER BY c.level_order ASC, c.name ASC, c.arm ASC
    `,
    [
      currentSession.id,
      currentTerm.id,
      currentSession.id,
      currentTerm.id,
      currentSession.id,
      currentTerm.id,
      session.schoolId,
    ]
  );

  const classes = classRows as Array<{
    id: number;
    class_name: string;
    arm: string | null;
    total_students: number;
    ready_students: number;
  }>;

  const totalClasses = classes.length;

const totalStudents = classes.reduce(
  (sum, item) => sum + Number(item.total_students || 0),
  0
);

const totalReady = classes.reduce(
  (sum, item) => sum + Number(item.ready_students || 0),
  0
);

const [publishedRows] = await db.execute(
  `
    SELECT COUNT(*) AS published_count
    FROM results r
    INNER JOIN students s
      ON s.id = r.student_id
    WHERE s.school_id = ?
      AND r.session_id = ?
      AND r.term_id = ?
      AND r.status = 'published'
  `,
  [
    session.schoolId,
    currentSession.id,
    currentTerm.id,
  ]
);

const publishedCount = Number(
  (publishedRows as any[])[0]?.published_count || 0
);

  return (
    <main className="page">
      <div className="container">
        <div className="eyebrow">PRINCIPAL PORTAL</div>

        <h1>Principal Dashboard</h1>

        <p className="muted">
          Review, approve and publish completed student results.
        </p>

        <div className="cards" style={{ marginBottom: "1.5rem" }}>
  <div className="card">
    <p className="muted">Classes</p>
    <h2>{totalClasses}</h2>
  </div>

  <div className="card">
    <p className="muted">Students</p>
    <h2>{totalStudents}</h2>
  </div>

  <div className="card">
    <p className="muted">Results Ready</p>
    <h2>{totalReady}</h2>
  </div>

  <div className="card">
    <p className="muted">Published</p>
    <h2>{publishedCount}</h2>
  </div>
</div>

        <div className="card" style={{ marginBottom: "1.5rem" }}>
          <h2>
            {currentSession.name}
          </h2>

          <p>
  <strong>Term:</strong>{" "}
  {currentTerm.name
    ? `${currentTerm.name.charAt(0).toUpperCase()}${currentTerm.name.slice(1)} Term`
    : ""}
</p>

          <p className="muted">
            Select a class to review its submitted results.
          </p>
        </div>

        {classes.length === 0 ? (
          <div className="card">
            <p className="muted">
              No active classes are available for this session and term.
            </p>
          </div>
        ) : (
          <div className="cards">
            {classes.map((classItem) => {
              const totalStudents = Number(classItem.total_students);
              const readyStudents = Number(classItem.ready_students);

              const isComplete =
                totalStudents > 0 &&
                readyStudents === totalStudents;

              return (
                <div className="card" key={classItem.id}>
                  <h2>
  {classItem.class_name}
  {classItem.arm ? ` ${classItem.arm}` : ""}
</h2>

                 <p>
  {currentTerm.name
    ? `${currentTerm.name.charAt(0).toUpperCase()}${currentTerm.name.slice(1)} Term`
    : ""}
</p>

                  <p>
                    {readyStudents}/{totalStudents} results ready
                  </p>

                  <p className="status">
                    {isComplete
                      ? "Complete"
                      : "Ready for review"}
                  </p>

                  <a
                    className="button"
                    href={`/principal/review?classId=${classItem.id}&sessionId=${currentSession.id}&termId=${currentTerm.id}`}
                  >
                    Review Results
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}