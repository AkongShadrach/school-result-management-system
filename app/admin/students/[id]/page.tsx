import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import StudentStatusButton from "./StudentStatusButton";

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();

  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

  const { id } = await params;
  const db = getDb();

  const [students] = await db.execute(
    `
    SELECT
      s.id,
      s.admission_no,
      s.first_name,
      s.middle_name,
      s.last_name,
      s.gender,
      s.date_of_birth,
      s.status,
      c.name AS class_name,
      c.arm AS class_arm,
      ac.name AS session_name,
      t.name AS term_name
    FROM students s
    LEFT JOIN student_class_assignments sca
      ON sca.student_id = s.id
      AND sca.status = 'active'
    LEFT JOIN classes c
      ON c.id = sca.class_id
    LEFT JOIN academic_sessions ac
      ON ac.id = sca.session_id
    LEFT JOIN terms t
      ON t.id = sca.term_id
    WHERE s.id = ?
      AND s.school_id = ?
    ORDER BY sca.id DESC
    LIMIT 1
    `,
    [id, session.schoolId]
  );

  const student = (students as any[])[0];

  if (!student) {
    notFound();
  }

  const fullName = [
    student.first_name,
    student.middle_name,
    student.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  const className = [student.class_name, student.class_arm]
    .filter(Boolean)
    .join(" ");

  const formattedTerm =
    student.term_name === "first"
      ? "First Term"
      : student.term_name === "second"
        ? "Second Term"
        : student.term_name === "third"
          ? "Third Term"
          : student.term_name || "—";

  return (
    <div className="principal-shell">
      <aside className="principal-sidebar">
        <div className="principal-brand">
          <div className="principal-brand-icon">SR</div>
          <div>
            <strong>SRMS Admin</strong>
            <span>School Result Management</span>
          </div>
        </div>

        <nav className="principal-nav">
          <Link href="/admin">Dashboard</Link>
          <Link href="/admin/students" className="active">
            Students
          </Link>
          <Link href="#">Teachers</Link>
          <Link href="#">Classes</Link>
          <Link href="#">Subjects</Link>
          <Link href="#">Assignments</Link>
          <Link href="#">Results</Link>
          <Link href="#">Broadsheet</Link>
          <Link href="#">Settings</Link>
        </nav>
      </aside>

      <main className="principal-main">
        <div className="principal-topbar">
          <div>
            <strong>Student Profile</strong>
          </div>
        </div>

        <div className="principal-content">
          <div style={{ marginBottom: "24px" }}>
            <Link
              href="/admin/students"
              style={{
                color: "#1d4ed8",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              ← Back to Students
            </Link>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: "24px",
              gap: "20px",
            }}
          >
            <div>
              <p
                style={{
                  margin: "0 0 6px",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#64748b",
                  textTransform: "uppercase",
                }}
              >
                Student Profile
              </p>

              <h1
                style={{
                  margin: 0,
                  fontSize: "32px",
                  color: "#0f172a",
                }}
              >
                {fullName}
              </h1>

              <p
                style={{
                  margin: "8px 0 0",
                  color: "#64748b",
                }}
              >
                Admission No. {student.admission_no}
              </p>
            </div>

            <div
  style={{
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  }}
>
  <Link
    href={`/admin/students/${student.id}/edit`}
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      padding: "10px 16px",
      borderRadius: "8px",
      background: "#0f2747",
      color: "#ffffff",
      textDecoration: "none",
      fontSize: "13px",
      fontWeight: 700,
      border: "1px solid #0f2747",
    }}
  >
    <span>✎</span>
    Edit Student
  </Link>

  <StudentStatusButton
    studentId={student.id}
    status={student.status}
  />

  <span
    style={{
      padding: "7px 12px",
      borderRadius: "999px",
      background:
        student.status === "active" ? "#e8f1fb" : "#f1f5f9",
      color:
        student.status === "active" ? "#1d4ed8" : "#64748b",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    {student.status?.toUpperCase()}
  </span>
</div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
            }}
          >
            <section
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "24px",
              }}
            >
              <h2
                style={{
                  marginTop: 0,
                  marginBottom: "20px",
                  color: "#0f172a",
                  fontSize: "18px",
                }}
              >
                Personal Information
              </h2>

              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <small>First Name</small>
                  <div>{student.first_name || "—"}</div>
                </div>

                <div>
                  <small>Middle Name</small>
                  <div>{student.middle_name || "—"}</div>
                </div>

                <div>
                  <small>Last Name</small>
                  <div>{student.last_name || "—"}</div>
                </div>

                <div>
                  <small>Gender</small>
                  <div>{student.gender || "—"}</div>
                </div>

                <div>
                  <small>Date of Birth</small>
                  <div>
                    {student.date_of_birth
                      ? new Date(student.date_of_birth).toLocaleDateString(
                          "en-GB"
                        )
                      : "—"}
                  </div>
                </div>

                <div>
                  <small>Admission Number</small>
                  <div>{student.admission_no}</div>
                </div>
              </div>
            </section>

            <section
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "24px",
              }}
            >
              <h2
                style={{
                  marginTop: 0,
                  marginBottom: "20px",
                  color: "#0f172a",
                  fontSize: "18px",
                }}
              >
                Academic Information
              </h2>

              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <small>Class</small>
                  <div>{className || "—"}</div>
                </div>

                <div>
                  <small>Academic Session</small>
                  <div>{student.session_name || "—"}</div>
                </div>

                <div>
                  <small>Term</small>
                  <div>{formattedTerm}</div>
                </div>

                <div>
                  <small>Student Status</small>
                  <div>{student.status || "—"}</div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}