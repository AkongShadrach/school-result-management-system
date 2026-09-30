import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import Link from "next/link";
import ApproveResultButton from "./ApproveResultButton";
import ReturnForCorrectionButton from "./ReturnForCorrectionButton";
import { FRANK_GRADE_BANDS } from "@/lib/result-calculator";

export default async function PrincipalReview({
  searchParams,
}: {
  searchParams: Promise<{
    classId?: string;
    sessionId?: string;
    termId?: string;
  }>;
}) {
  const session = await getSession();

  if (!session || session.role !== "principal") {
    return (
      <main className="page">
        <div className="container wide">
          <h1>Unauthorized</h1>
          <p className="muted">
            You must be logged in as a principal to review results.
          </p>
        </div>
      </main>
    );
  }

  const db = getDb();
  const params = await searchParams;

  const classId = Number(params.classId);
  const sessionId = Number(params.sessionId);
  const termId = Number(params.termId);

  /*
   * If no class/session/term was selected,
   * show the principal a class-selection screen.
   */
  if (!classId || !sessionId || !termId) {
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
          AND ss.class_id = sca.class_id
          AND ss.session_id = sca.session_id
          AND ss.term_id = sca.term_id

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
          ON ts.class_id = sca.class_id
          AND ts.session_id = sca.session_id
          AND ts.term_id = sca.term_id

        WHERE c.school_id = ?
          AND c.status = 'active'

        GROUP BY
          c.id,
          c.name,
          c.arm,
          c.level_order

        ORDER BY
          c.level_order ASC,
          c.name ASC,
          c.arm ASC
      `,
      [session.schoolId]
    );

    const classes = classRows as Array<{
      id: number;
      class_name: string;
      arm: string | null;
      total_students: number;
      ready_students: number;
      session_id?: number;
      term_id?: number;
    }>;

    /*
     * Use the latest academic session and latest term
     * as the default selection context.
     */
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

    const [termRows] = await db.execute(
      `
        SELECT id, name
        FROM terms
        ORDER BY id DESC
        LIMIT 1
      `
    );

    const currentSession = (sessionRows as any[])[0];
    const currentTerm = (termRows as any[])[0];

    return (
      <main className="page">
        <div className="container wide">
          <div className="eyebrow">PRINCIPAL PORTAL</div>

          <h1>Review Results</h1>

          <p className="muted">
            Select a class to review its submitted student results.
          </p>

          {currentSession && currentTerm && (
            <div className="card" style={{ marginBottom: "1.5rem" }}>
              <h2>{currentSession.name}</h2>

              <p>
                <strong>Term:</strong> {currentTerm.name}
              </p>

              <p className="muted">
                Select a class below to continue.
              </p>
            </div>
          )}

          {classes.length === 0 ? (
            <div className="card">
              <p className="muted">
                No active classes are available for review.
              </p>
            </div>
          ) : (
            <div className="cards">
              {classes.map((classItem) => {
                const totalStudents = Number(
                  classItem.total_students || 0
                );

                const readyStudents = Number(
                  classItem.ready_students || 0
                );

                const isComplete =
                  totalStudents > 0 &&
                  readyStudents === totalStudents;

                return (
                  <div className="card" key={classItem.id}>
                    <h2>
                      {classItem.class_name}
                      {classItem.arm
                        ? ` ${classItem.arm}`
                        : ""}
                    </h2>

                    <p>
                      {currentTerm?.name || "Current Term"}
                    </p>

                    <p>
                      {readyStudents}/{totalStudents} results ready
                    </p>

                    <p className="status">
                      {isComplete
                        ? "Complete"
                        : "Ready for review"}
                    </p>

                    {currentSession && currentTerm ? (
                      <Link
                        className="button"
                        href={`/principal/review?classId=${classItem.id}&sessionId=${currentSession.id}&termId=${currentTerm.id}`}
                      >
                        Review Class
                      </Link>
                    ) : (
                      <span className="muted">
                        Session or term unavailable
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    );
  }

  /*
   * A class/session/term has been selected.
   * Load the detailed review screen.
   */
  const [contextRows] = await db.execute(
    `
      SELECT
        c.id AS class_id,
        ac.id AS session_id,
        t.id AS term_id,
        c.name AS class_name,
        c.arm AS class_arm,
        ac.name AS session_name,
        t.name AS term_name
      FROM classes c
      INNER JOIN academic_sessions ac
        ON ac.id = ?
      INNER JOIN terms t
        ON t.id = ?
      WHERE
        c.id = ?
        AND c.school_id = ?
      LIMIT 1
    `,
    [
      sessionId,
      termId,
      classId,
      session.schoolId,
    ]
  );

  const context = (contextRows as any[])[0];

  if (!context) {
    return (
      <main className="page">
        <div className="container wide">
          <div className="eyebrow">PRINCIPAL PORTAL</div>

          <h1>Review Results</h1>

          <p className="muted">
            The selected class, session or term could not be found.
          </p>

          <Link
            className="button"
            href="/principal/review"
          >
            Back to Classes
          </Link>
        </div>
      </main>
    );
  }

  const [studentRows] = await db.execute(
    `
      SELECT
        st.id,
        st.admission_no,
        r.status AS result_status,
        r.principal_remark,

        CONCAT(
          st.first_name,
          CASE
            WHEN st.middle_name IS NOT NULL
              AND st.middle_name <> ''
            THEN CONCAT(' ', st.middle_name)
            ELSE ''
          END,
          ' ',
          st.last_name
        ) AS student_name,

        COUNT(sc.id) AS subject_count,
        COALESCE(SUM(sc.total), 0) AS total_score,
        COALESCE(AVG(sc.total), 0) AS average_score

      FROM students st

      INNER JOIN student_class_assignments sca
        ON sca.student_id = st.id
        AND sca.class_id = ?
        AND sca.session_id = ?
        AND sca.term_id = ?

      INNER JOIN scores sc
        ON sc.student_id = st.id
        AND sc.class_id = ?
        AND sc.session_id = ?
        AND sc.term_id = ?
        AND sc.status = 'submitted'

      LEFT JOIN results r
        ON r.student_id = st.id
        AND r.class_id = ?
        AND r.session_id = ?
        AND r.term_id = ?

      WHERE st.school_id = ?
        AND st.status = 'active'

      GROUP BY
        st.id,
        st.admission_no,
        st.first_name,
        st.middle_name,
        st.last_name,
        r.status,
        r.principal_remark

      ORDER BY student_name ASC
    `,
    [
      context.class_id,
      context.session_id,
      context.term_id,
      context.class_id,
      context.session_id,
      context.term_id,
      context.class_id,
      context.session_id,
      context.term_id,
      session.schoolId,
    ]
  );

  const students = (studentRows as any[]).map(
    (student) => {
      const average = Number(
        student.average_score || 0
      );

      const gradeBand = FRANK_GRADE_BANDS.find(
        (band) =>
          average >= band.min &&
          average <= band.max
      );

      const grade =
        gradeBand?.grade ?? "F9";

      return {
        ...student,
        total: Number(
          student.total_score || 0
        ),
        average,
        grade,
        resultStatus:
          student.result_status ||
          "submitted",
        principalRemark:
          student.principal_remark || "",
      };
    }
  );

  return (
    <main className="page">
      <div className="container wide">
        <div className="eyebrow">
          PRINCIPAL • {context.class_name}
          {context.class_arm
            ? ` ${context.class_arm}`
            : ""}{" "}
          • {context.term_name}
        </div>

        <h1>Review Results</h1>

        <p className="muted">
          Confirm that submitted scores and class
          assessments are complete before approval.
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            marginBottom: "1rem",
          }}
        >
          <Link
            className="button"
            href="/principal/review"
          >
            ← Back to Classes
          </Link>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Total</th>
                <th>Average</th>
                <th>Grade</th>
                <th>Review</th>
              </tr>
            </thead>

            <tbody>
              {students.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    No submitted student scores found
                    for this class.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <strong>
                        {student.student_name}
                      </strong>
                    </td>

                    <td>{student.total}</td>

                    <td>
                      {student.average.toFixed(2)}
                    </td>

                    <td>{student.grade}</td>

                    <td>
                      {(student.resultStatus ===
                        "submitted" ||
                        student.resultStatus ===
                          "under_review") && (
                        <div className="actions">
                          <ApproveResultButton
                            studentId={student.id}
                            classId={
                              context.class_id
                            }
                            sessionId={
                              context.session_id
                            }
                            termId={
                              context.term_id
                            }
                          />

                          <ReturnForCorrectionButton
                            studentId={student.id}
                            classId={
                              context.class_id
                            }
                            sessionId={
                              context.session_id
                            }
                            termId={
                              context.term_id
                            }
                          />
                        </div>
                      )}

                      {student.resultStatus ===
                        "approved" && (
                        <span className="status">
                          Approved
                        </span>
                      )}

                      {student.resultStatus ===
                        "published" && (
                        <span className="status">
                          Published
                        </span>
                      )}

                      {student.resultStatus ===
                        "locked" && (
                        <span className="status">
                          Locked
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <section className="card">
          <h2>Principal's Remark</h2>

          <textarea
            id="principal-remark"
            rows={4}
            placeholder="Enter the principal's remark..."
            defaultValue={
              students[0]?.principalRemark || ""
            }
          />
        </section>
      </div>
    </main>
  );
}