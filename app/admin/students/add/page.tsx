import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import StudentForm from "./StudentForm";

export default async function AddStudentPage() {
  const session = await getSession();

  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

  const db = getDb();

  const [classRows] = await db.execute(
    `
      SELECT
        id,
        name,
        arm
      FROM classes
      WHERE school_id = ?
        AND status = 'active'
      ORDER BY level_order ASC, name ASC, arm ASC
    `,
    [session.schoolId]
  );

  const classes = classRows as Array<{
    id: number;
    name: string;
    arm: string | null;
  }>;

  const [sessionRows] = await db.execute(
    `
      SELECT
        id,
        name
      FROM academic_sessions
      WHERE school_id = ?
      ORDER BY CAST(SUBSTRING_INDEX(name, '/', 1) AS UNSIGNED) DESC
    `,
    [session.schoolId]
  );

  const academicSessions = sessionRows as Array<{
    id: number;
    name: string;
  }>;

  const [termRows] = await db.execute(
    `
      SELECT
        id,
        name
      FROM terms
      ORDER BY id ASC
    `
  );

  const terms = termRows as Array<{
    id: number;
    name: string;
  }>;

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

          <Link className="side-item active" href="/admin/students">
            Students
          </Link>

          <a className="side-item" href="#">
            Teachers
          </a>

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
        <div className="eyebrow">ADMINISTRATION</div>

        <h1 style={{ fontSize: 42 }}>Add Student</h1>

        <p className="muted">
          Register a new student and assign the student to a class.
        </p>

        <div className="card" style={{ marginTop: 24 }}>
          <StudentForm
  classes={classes}
  academicSessions={academicSessions}
  terms={terms}
/>
        </div>
      </main>
    </div>
  );
}