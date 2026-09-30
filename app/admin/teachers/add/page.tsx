import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import TeacherForm from "./TeacherForm";

export default async function AddTeacherPage() {
  const session = await getSession();

  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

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
          <strong>Add Teacher</strong>
        </header>

        <div className="principal-content">
          <div style={{ marginBottom: "24px" }}>
            <Link
              href="/admin/teachers"
              style={{
                color: "#1d4ed8",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              ← Back to Teachers
            </Link>
          </div>

          <div style={{ marginBottom: "24px" }}>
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
              Add Teacher
            </h1>

            <p
              style={{
                margin: "8px 0 0",
                color: "#64748b",
                fontSize: "14px",
              }}
            >
              Register a teacher in the school management system.
            </p>
          </div>

          <TeacherForm />
        </div>
      </main>
    </div>
  );
}