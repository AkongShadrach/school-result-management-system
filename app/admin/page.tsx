import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export default async function AdminDashboard() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "super_admin") {
    redirect("/login");
  }

  const db = getDb();

  const [studentRows] = await db.execute(
    `
      SELECT COUNT(*) AS total
      FROM students
      WHERE school_id = ?
        AND status = 'active'
    `,
    [session.schoolId]
  );

  const [teacherRows] = await db.execute(
    `
      SELECT COUNT(*) AS total
      FROM teachers
      WHERE school_id = ?
        AND status = 'active'
    `,
    [session.schoolId]
  );

  const [classRows] = await db.execute(
    `
      SELECT COUNT(*) AS total
      FROM classes
      WHERE school_id = ?
        AND status = 'active'
    `,
    [session.schoolId]
  );

  const [subjectRows] = await db.execute(
    `
      SELECT COUNT(*) AS total
      FROM subjects
      WHERE school_id = ?
        AND status = 'active'
    `,
    [session.schoolId]
  );

  const totalStudents = Number(
    (studentRows as any[])[0]?.total || 0
  );

  const totalTeachers = Number(
    (teacherRows as any[])[0]?.total || 0
  );

  const totalClasses = Number(
    (classRows as any[])[0]?.total || 0
  );

  const totalSubjects = Number(
    (subjectRows as any[])[0]?.total || 0
  );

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

  const academicSession = (sessionRows as any[])[0];

  const [termRows] = await db.execute(
    `
      SELECT id, name
      FROM terms
      ORDER BY id DESC
      LIMIT 1
    `
  );

  const academicTerm = (termRows as any[])[0];

  const formattedTerm = academicTerm?.name
    ? `${academicTerm.name.charAt(0).toUpperCase()}${academicTerm.name.slice(1)} Term`
    : "Not configured";

  const stats = [
    ["Students", totalStudents],
    ["Teachers", totalTeachers],
    ["Classes", totalClasses],
    ["Subjects", totalSubjects],
  ];

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">SRMS Admin</div>

        <p
          style={{
            color: "#9fb0c4",
            fontSize: 13,
          }}
        >
          School Result Management
        </p>

        <nav style={{ marginTop: 28 }}>
          <Link
            className="side-item active"
            href="/admin"
          >
            Dashboard
          </Link>

          <Link
            className="side-item"
            href="/admin/students"
          >
            Students
          </Link>

          <Link href="/admin/teachers">Teachers</Link>

          <a className="side-item" href="#">
            Classes
          </a>

          <a className="side-item" href="#">
            Subjects
          </a>

          <a className="side-item" href="#">
            Assignments
          </a>

          <a className="side-item" href="#">
            Results
          </a>

          <a className="side-item" href="#">
            Broadsheet
          </a>

          <a className="side-item" href="#">
            Settings
          </a>
        </nav>
      </aside>

      <main className="main">
        <div className="eyebrow">
          Administrator
        </div>

        <h1 style={{ fontSize: 42 }}>
          Dashboard
        </h1>

        <p className="muted">
          Manage students, teachers, classes, subjects
          and academic results from one place.
        </p>

        <div className="stats">
          {stats.map(([label, value]) => (
            <div className="stat" key={label}>
              <span className="muted">
                {label}
              </span>

              <strong>{value}</strong>
            </div>
          ))}
        </div>

        <div className="card">
          <h2>Academic Control</h2>

          <p className="muted">
            Current academic session and term.
          </p>

          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span className="button secondary">
              Session:{" "}
              {academicSession?.name ||
                "Not configured"}
            </span>

            <span className="button secondary">
              Term: {formattedTerm}
            </span>

            <span className="button">
              Score Entry: Closed
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}