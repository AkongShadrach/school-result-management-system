import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import PublishResultButton from "./PublishResultButton";
import LockResultButton from "./LockResultButton";

export default async function ApprovalPage() {
  const session = await getSession();

  if (!session || session.role !== "principal") {
    return (
      <main className="page">
        <div className="container">
          <h1>Unauthorized</h1>
          <p className="muted">
            You must be logged in as a principal to manage publishing.
          </p>
        </div>
      </main>
    );
  }

  const db = getDb();

  const [rows] = await db.execute(
    `
      SELECT
        r.student_id,
        r.class_id,
        r.session_id,
        r.term_id,
        r.total_score,
        r.average_score,
        r.position,
        r.status,
        CONCAT(
          s.first_name,
          CASE
            WHEN s.middle_name IS NOT NULL
              AND s.middle_name <> ''
            THEN CONCAT(' ', s.middle_name)
            ELSE ''
          END,
          ' ',
          s.last_name
        ) AS student_name,
        c.name AS class_name,
        c.arm AS class_arm,
        ac.name AS session_name,
        t.name AS term_name
      FROM results r
      INNER JOIN students s
        ON s.id = r.student_id
      INNER JOIN classes c
        ON c.id = r.class_id
      INNER JOIN academic_sessions ac
        ON ac.id = r.session_id
      INNER JOIN terms t
        ON t.id = r.term_id
      WHERE s.school_id = ?
        AND r.status IN ('approved', 'published', 'locked')
      ORDER BY r.updated_at DESC
      LIMIT 20
    `,
    [session.schoolId]
  );

  const results = rows as Array<{
    student_id: number;
    class_id: number;
    session_id: number;
    term_id: number;
    total_score: number;
    average_score: number;
    position: number | null;
    status: string;
    student_name: string;
    class_name: string;
    class_arm: string | null;
    session_name: string;
    term_name: string;
  }>;

  return (
    <main className="page">
      <div className="container wide">
        <div className="eyebrow">PRINCIPAL PORTAL</div>

        <h1>Approval & Publishing</h1>

        <p className="muted">
          Publish approved student results when the final review is complete.
        </p>

        <div className="card">
          <h2>Result Lifecycle</h2>

          <div className="flow">
            <span>DRAFT</span>
            <span>→</span>
            <span>SUBMITTED</span>
            <span>→</span>
            <span>UNDER REVIEW</span>
            <span>→</span>
            <span>APPROVED</span>
            <span>→</span>
            <span>PUBLISHED</span>
            <span>→</span>
            <span>LOCKED</span>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Class</th>
                <th>Term</th>
                <th>Total</th>
                <th>Average</th>
                <th>Position</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {results.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    No approved or published results are currently available.
                  </td>
                </tr>
              ) : (
                results.map((result) => (
                  <tr key={`${result.student_id}-${result.term_id}`}>
                    <td>
                      <strong>{result.student_name}</strong>
                    </td>

                    <td>
                      {result.class_name}
                      {result.class_arm ? ` ${result.class_arm}` : ""}
                    </td>

                    <td>
  {result.term_name
    ? `${result.term_name.charAt(0).toUpperCase()}${result.term_name.slice(1)} Term`
    : ""}
  {" • "}
  {result.session_name}
</td>

                    <td>{Number(result.total_score).toFixed(2)}</td>

                    <td>{Number(result.average_score).toFixed(2)}</td>

                    <td>{result.position ?? "—"}</td>

                    <td>
                      <span className="status">
                        {result.status.toUpperCase()}
                      </span>
                    </td>

                    <td>
  {result.status === "approved" ? (
    <PublishResultButton
      studentId={result.student_id}
      classId={result.class_id}
      sessionId={result.session_id}
      termId={result.term_id}
    />
  ) : result.status === "published" ? (
    <LockResultButton
      studentId={result.student_id}
      classId={result.class_id}
      sessionId={result.session_id}
      termId={result.term_id}
    />
  ) : (
    <span className="muted">Locked</span>
  )}
</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}