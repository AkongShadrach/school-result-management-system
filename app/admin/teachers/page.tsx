import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export default async function TeachersPage() {
  const session = await getSession();

  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

  const db = getDb();

  const [teachers] = await db.execute(
    `
    SELECT
      t.id,
      t.full_name,
      t.email,
      t.phone,
      t.status,
      COUNT(DISTINCT tsa.id) AS assignment_count
    FROM teachers t
    LEFT JOIN teacher_subject_assignments tsa
      ON tsa.teacher_id = t.id
      AND tsa.status = 'active'
    WHERE t.school_id = ?
    GROUP BY
      t.id,
      t.full_name,
      t.email,
      t.phone,
      t.status
    ORDER BY t.full_name ASC
    `,
    [session.schoolId]
  );

  const teacherRows = teachers as Array<{
    id: number;
    full_name: string;
    email: string | null;
    phone: string | null;
    status: string;
    assignment_count: number;
  }>;

  return (
    <div className="principal-shell">
      <aside className="principal-sidebar">
        <div className="principal-brand">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <div
              style={{
                width: "30px",
                height: "30px",
                borderRadius: "8px",
                background: "#2563eb",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              SR
            </div>

            <strong>SRMS Admin</strong>
          </div>

          <span>School Result Management</span>
        </div>

        <nav className="principal-nav">
          <Link href="/admin">Dashboard</Link>
          <Link href="/admin/students">Students</Link>
          <Link
            href="/admin/teachers"
            style={{
              background: "#24466f",
              color: "#ffffff",
            }}
          >
            Teachers
          </Link>
          <Link href="/admin/classes">Classes</Link>
          <Link href="/admin/subjects">Subjects</Link>
          <Link href="/admin/assignments">Assignments</Link>
          <Link href="/admin/results">Results</Link>
          <Link href="/admin/broadsheet">Broadsheet</Link>
          <Link href="/admin/settings">Settings</Link>
        </nav>
      </aside>

      <main className="principal-main">
        <header className="principal-topbar">
          <strong>Teacher Management</strong>
        </header>

        <div className="principal-content">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "20px",
              marginBottom: "28px",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#2563eb",
                  letterSpacing: "0.08em",
                  marginBottom: "8px",
                }}
              >
                ADMINISTRATION
              </div>

              <h1
                style={{
                  margin: 0,
                  fontSize: "32px",
                  color: "#0f172a",
                }}
              >
                Teachers
              </h1>

              <p
                style={{
                  margin: "8px 0 0",
                  color: "#64748b",
                  fontSize: "14px",
                }}
              >
                Manage teachers and their teaching assignments.
              </p>
            </div>

            <Link
              href="/admin/teachers/add"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "11px 16px",
                borderRadius: "8px",
                background: "#0f2747",
                color: "#ffffff",
                textDecoration: "none",
                fontSize: "13px",
                fontWeight: 700,
              }}
            >
              + Add Teacher
            </Link>
          </div>

          <div
            style={{
              background: "#ffffff",
              border: "1px solid #dbe3ef",
              borderRadius: "14px",
              padding: "20px",
              boxShadow: "0 8px 24px rgba(15, 39, 71, 0.04)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "20px",
                marginBottom: "20px",
              }}
            >
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: "18px",
                    color: "#0f172a",
                  }}
                >
                  Teacher Records
                </h2>

                <p
                  style={{
                    margin: "7px 0 0",
                    color: "#64748b",
                    fontSize: "13px",
                  }}
                >
                  {teacherRows.length}{" "}
                  {teacherRows.length === 1 ? "teacher" : "teachers"} registered
                </p>
              </div>

              <input
                type="text"
                placeholder="Search by name or email..."
                style={{
                  width: "290px",
                  padding: "11px 13px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
            </div>

            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "13px",
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <th
                      style={{
                        textAlign: "left",
                        padding: "12px 10px",
                        color: "#475569",
                        fontSize: "11px",
                      }}
                    >
                      NAME
                    </th>

                    <th
                      style={{
                        textAlign: "left",
                        padding: "12px 10px",
                        color: "#475569",
                        fontSize: "11px",
                      }}
                    >
                      EMAIL
                    </th>

                    <th
                      style={{
                        textAlign: "left",
                        padding: "12px 10px",
                        color: "#475569",
                        fontSize: "11px",
                      }}
                    >
                      PHONE
                    </th>

                    <th
                      style={{
                        textAlign: "center",
                        padding: "12px 10px",
                        color: "#475569",
                        fontSize: "11px",
                      }}
                    >
                      ASSIGNMENTS
                    </th>

                    <th
                      style={{
                        textAlign: "center",
                        padding: "12px 10px",
                        color: "#475569",
                        fontSize: "11px",
                      }}
                    >
                      STATUS
                    </th>

                    <th
                      style={{
                        textAlign: "center",
                        padding: "12px 10px",
                        color: "#475569",
                        fontSize: "11px",
                      }}
                    >
                      ACTION
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {teacherRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          padding: "45px 20px",
                          textAlign: "center",
                          color: "#64748b",
                        }}
                      >
                        No teachers have been registered yet.
                      </td>
                    </tr>
                  ) : (
                    teacherRows.map((teacher) => (
                      <tr
                        key={teacher.id}
                        style={{
                          borderBottom: "1px solid #e2e8f0",
                        }}
                      >
                        <td
                          style={{
                            padding: "15px 10px",
                            fontWeight: 700,
                            color: "#0f172a",
                          }}
                        >
                          {teacher.full_name}
                        </td>

                        <td
                          style={{
                            padding: "15px 10px",
                            color: "#475569",
                          }}
                        >
                          {teacher.email || "—"}
                        </td>

                        <td
                          style={{
                            padding: "15px 10px",
                            color: "#475569",
                          }}
                        >
                          {teacher.phone || "—"}
                        </td>

                        <td
                          style={{
                            padding: "15px 10px",
                            textAlign: "center",
                            color: "#334155",
                            fontWeight: 600,
                          }}
                        >
                          {teacher.assignment_count}
                        </td>

                        <td
                          style={{
                            padding: "15px 10px",
                            textAlign: "center",
                          }}
                        >
                          <span
                            style={{
                              display: "inline-block",
                              padding: "6px 10px",
                              borderRadius: "999px",
                              background:
                                teacher.status === "active"
                                  ? "#e8f1fb"
                                  : "#f1f5f9",
                              color:
                                teacher.status === "active"
                                  ? "#1d4ed8"
                                  : "#64748b",
                              fontSize: "11px",
                              fontWeight: 700,
                            }}
                          >
                            {teacher.status?.toUpperCase() || "UNKNOWN"}
                          </span>
                        </td>

                        <td
                          style={{
                            padding: "15px 10px",
                            textAlign: "center",
                          }}
                        >
                          <Link
                            href={`/admin/teachers/${teacher.id}`}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "8px 13px",
                              borderRadius: "8px",
                              border: "1px solid #cbd5e1",
                              color: "#0f2747",
                              textDecoration: "none",
                              fontSize: "12px",
                              fontWeight: 700,
                            }}
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}