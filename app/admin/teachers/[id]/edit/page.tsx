import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import TeacherEditForm from "./TeacherEditForm";

export default async function EditTeacherPage({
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
      full_name,
      email,
      phone,
      status
    FROM teachers
    WHERE id = ?
      AND school_id = ?
    LIMIT 1
    `,
    [id, session.schoolId]
  );

  const teachers = rows as any[];

  if (teachers.length === 0) {
    notFound();
  }

  const teacher = teachers[0];

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">SRMS Admin</div>

        <p style={{ color: "#9fb0c4", fontSize: 13 }}>
          School Result Management
        </p>

        <nav style={{ marginTop: 28 }}>
          <Link className="side-item" href="/admin">
            Dashboard
          </Link>

          <Link className="side-item" href="/admin/students">
            Students
          </Link>

          <Link className="side-item active" href="/admin/teachers">
            Teachers
          </Link>

          <Link className="side-item" href="/admin/classes">
            Classes
          </Link>

          <Link className="side-item" href="/admin/subjects">
            Subjects
          </Link>

          <Link className="side-item" href="/admin/assignments">
            Assignments
          </Link>

          <Link className="side-item" href="/admin/results">
            Results
          </Link>

          <Link className="side-item" href="/admin/broadsheet">
            Broadsheet
          </Link>

          <Link className="side-item" href="/admin/settings">
            Settings
          </Link>
        </nav>
      </aside>

      <main className="main">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div className="eyebrow">ADMINISTRATION</div>

            <h1 style={{ fontSize: 42 }}>Edit Teacher</h1>

            <p className="muted">
              Update the teacher's personal information.
            </p>
          </div>
        </div>

        <div
          style={{
            marginTop: 24,
            marginBottom: 20,
          }}
        >
          <Link
            href={`/admin/teachers/${teacher.id}`}
            style={{
              color: "#174ea6",
              textDecoration: "none",
              fontSize: 14,
            }}
          >
            ← Back to Teacher Profile
          </Link>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #dbe3ef",
            borderRadius: 14,
            padding: 20,
            maxWidth: 900,
          }}
        >
          <TeacherEditForm
            teacher={{
              id: teacher.id,
              fullName: teacher.full_name,
              email: teacher.email || "",
              phone: teacher.phone || "",
            }}
          />
        </div>
      </main>
    </div>
  );
}