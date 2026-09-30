import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import EditStudentForm from "./EditStudentForm";

export default async function EditStudentPage({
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

  const [rows] = await db.execute(
    `
    SELECT
      id,
      admission_no,
      first_name,
      middle_name,
      last_name,
      gender,
      date_of_birth,
      status
    FROM students
    WHERE id = ?
      AND school_id = ?
    LIMIT 1
    `,
    [id, session.schoolId]
  );

  const student = (rows as any[])[0];

  if (!student) {
    notFound();
  }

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
          <strong>Edit Student</strong>
        </div>

        <div className="principal-content">
          <div style={{ marginBottom: "24px" }}>
            <Link
              href={`/admin/students/${student.id}`}
              style={{
                color: "#1d4ed8",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              ← Back to Student Profile
            </Link>
          </div>

          <div style={{ marginBottom: "24px" }}>
            <p
              style={{
                margin: "0 0 6px",
                fontSize: "13px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
              }}
            >
              Administration
            </p>

            <h1
              style={{
                margin: 0,
                fontSize: "32px",
                color: "#0f172a",
              }}
            >
              Edit Student
            </h1>

            <p
              style={{
                margin: "8px 0 0",
                color: "#64748b",
              }}
            >
              Update the student's personal information.
            </p>
          </div>

          <EditStudentForm student={student} />
        </div>
      </main>
    </div>
  );
}