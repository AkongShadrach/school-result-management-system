import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import TeacherStatusButton from "./TeacherStatusButton";

export default async function TeacherProfilePage({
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

  const [teacherRows] = await db.execute(
    `
    SELECT
      t.id,
      t.full_name,
      t.email,
      t.phone,
      t.status
    FROM teachers t
    WHERE t.id = ?
      AND t.school_id = ?
    LIMIT 1
    `,
    [id, session.schoolId]
  );

  const teachers = teacherRows as Array<{
    id: number;
    full_name: string;
    email: string | null;
    phone: string | null;
    status: string;
  }>;

  if (teachers.length === 0) {
    notFound();
  }

  const teacher = teachers[0];

  const [assignmentRows] = await db.execute(
    `
    SELECT
      tsa.id,
      s.name AS subject_name,
      c.name AS class_name,
      c.arm,
      ac.name AS session_name,
      t.name AS term_name
    FROM teacher_subject_assignments tsa
    INNER JOIN subjects s
      ON s.id = tsa.subject_id
    INNER JOIN classes c
      ON c.id = tsa.class_id
    INNER JOIN academic_sessions ac
      ON ac.id = tsa.session_id
    INNER JOIN terms t
      ON t.id = tsa.term_id
    WHERE tsa.teacher_id = ?
  AND tsa.status = 'active'
    ORDER BY ac.id DESC, t.id ASC, s.name ASC
    `,
    [teacher.id]
  );

  const assignments = assignmentRows as Array<{
    id: number;
    subject_name: string;
    class_name: string;
    arm: string | null;
    session_name: string;
    term_name: string;
  }>;

  const isActive = teacher.status === "active";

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
          <div className="eyebrow">TEACHER PROFILE</div>

          <h1 style={{ fontSize: 42 }}>{teacher.full_name}</h1>

          <p className="muted">
            {teacher.email || "No email address"}
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Link
  href={`/admin/teachers/${teacher.id}/edit`}
  style={{
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "10px 16px",
    borderRadius: 8,
    background: "#102a4c",
    color: "#ffffff",
    textDecoration: "none",
    fontSize: 13,
    fontWeight: 700,
  }}
>
  ✎ Edit Teacher
</Link>

<TeacherStatusButton
  teacherId={teacher.id}
  status={teacher.status}
/>

          <span
            style={{
              padding: "7px 12px",
              borderRadius: 999,
              background:
                teacher.status === "active" ? "#eff6ff" : "#f1f5f9",
              color:
                teacher.status === "active" ? "#1d4ed8" : "#64748b",
              fontSize: 12,
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            {teacher.status}
          </span>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 18,
          marginTop: 24,
          marginBottom: 22,
        }}
      >
        <section
          style={{
            background: "#fff",
            border: "1px solid #dbe3ef",
            borderRadius: 12,
            padding: 20,
          }}
        >
          <h2 style={{ margin: "0 0 20px", fontSize: 16 }}>
            Personal Information
          </h2>

          <div style={{ marginBottom: 18 }}>
            <div className="profile-label">Full Name</div>
            <div className="profile-value">
              {teacher.full_name}
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <div className="profile-label">Email Address</div>
            <div className="profile-value">
              {teacher.email || "—"}
            </div>
          </div>

          <div>
            <div className="profile-label">Phone Number</div>
            <div className="profile-value">
              {teacher.phone || "—"}
            </div>
          </div>
        </section>

        <section
          style={{
            background: "#fff",
            border: "1px solid #dbe3ef",
            borderRadius: 12,
            padding: 20,
          }}
        >
          <h2 style={{ margin: "0 0 20px", fontSize: 16 }}>
            Teaching Information
          </h2>

          <div style={{ marginBottom: 18 }}>
            <div className="profile-label">Status</div>
            <div className="profile-value">
              {teacher.status}
            </div>
          </div>

          <div>
            <div className="profile-label">Active Assignments</div>
            <div className="profile-value">
              {assignments.length}
            </div>
          </div>
        </section>
      </div>

      <section
        style={{
          background: "#fff",
          border: "1px solid #dbe3ef",
          borderRadius: 12,
          padding: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>
              Teaching Assignments
            </h2>

            <p
              style={{
                margin: "5px 0 0",
                color: "#64748b",
                fontSize: 13,
              }}
            >
              Subjects and classes currently assigned to this teacher.
            </p>
          </div>

          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "#475569",
            }}
          >
            {assignments.length} assignment
            {assignments.length === 1 ? "" : "s"}
          </span>
        </div>

        {assignments.length === 0 ? (
          <div
            style={{
              padding: "30px 20px",
              textAlign: "center",
              border: "1px dashed #cbd5e1",
              borderRadius: 10,
              color: "#64748b",
              fontSize: 14,
            }}
          >
            No teaching assignments have been made yet.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    textAlign: "left",
                  }}
                >
                  <th className="admin-table-cell">SUBJECT</th>
                  <th className="admin-table-cell">CLASS</th>
                  <th className="admin-table-cell">SESSION</th>
                  <th className="admin-table-cell">TERM</th>
                </tr>
              </thead>

              <tbody>
                {assignments.map((assignment) => (
                  <tr key={assignment.id}>
                    <td className="admin-table-cell">
                      {assignment.subject_name}
                    </td>

                    <td className="admin-table-cell">
                      {assignment.class_name}
                      {assignment.arm
                        ? ` ${assignment.arm}`
                        : ""}
                    </td>

                    <td className="admin-table-cell">
                      {assignment.session_name}
                    </td>

                    <td className="admin-table-cell">
                      {assignment.term_name === "first"
                        ? "First Term"
                        : assignment.term_name === "second"
                          ? "Second Term"
                          : assignment.term_name === "third"
                            ? "Third Term"
                            : assignment.term_name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  </div>
);
}