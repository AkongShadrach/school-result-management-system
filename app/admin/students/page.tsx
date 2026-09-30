import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export default async function StudentsPage() {
  const session = await getSession();

  if (!session || session.role !== "super_admin") {
    return (
      <main className="page">
        <div className="container">
          <h1>Unauthorized</h1>
          <p className="muted">
            You must be logged in as an administrator to manage students.
          </p>
        </div>
      </main>
    );
  }

  const db = getDb();

  const [studentRows] = await db.execute(
    `
      SELECT
        st.id,
        st.admission_no,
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
        st.gender,
        st.status,
        c.name AS class_name,
        c.arm AS class_arm
      FROM students st

      LEFT JOIN student_class_assignments sca
        ON sca.student_id = st.id
        AND sca.status = 'active'

      LEFT JOIN classes c
        ON c.id = sca.class_id
        AND c.status = 'active'

      WHERE st.school_id = ?

      ORDER BY st.last_name ASC, st.first_name ASC
    `,
    [session.schoolId]
  );

  const students = studentRows as Array<{
    id: number;
    admission_no: string;
    student_name: string;
    gender: string | null;
    status: string;
    class_name: string | null;
    class_arm: string | null;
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

            <h1 style={{ fontSize: 42 }}>Students</h1>

            <p className="muted">
              Manage student records and class assignments.
            </p>
          </div>

          <Link className="button" href="/admin/students/add">
  + Add Student
</Link>
        </div>

        <div className="card" style={{ marginTop: 24 }}>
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
              <h2 style={{ marginBottom: 4 }}>Student Records</h2>

              <p className="muted">
                {students.length} student
                {students.length === 1 ? "" : "s"} registered
              </p>
            </div>

            <input
              placeholder="Search by name or admission number..."
              style={{ maxWidth: 360 }}
            />
          </div>

          <div
            style={{
              overflowX: "auto",
              marginTop: 20,
            }}
          >
            <table className="table">
              <thead>
                <tr>
                  <th>Admission No.</th>
                  <th>Name</th>
                  <th>Class</th>
                  <th>Gender</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="muted">
                      No students have been registered yet.
                    </td>
                  </tr>
                ) : (
                  students.map((student) => (
                    <tr key={student.id}>
                      <td>{student.admission_no}</td>

                      <td>
                        <strong>{student.student_name}</strong>
                      </td>

                      <td>
                        {student.class_name
                          ? `${student.class_name}${
                              student.class_arm
                                ? ` ${student.class_arm}`
                                : ""
                            }`
                          : "Not assigned"}
                      </td>

                      <td>{student.gender || "—"}</td>

                      <td>
                        <span className="status">
                          {student.status.toUpperCase()}
                        </span>
                      </td>

                      <td>
                        <Link href={`/admin/students/${student.id}`}>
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
      </main>
    </div>
  );
}