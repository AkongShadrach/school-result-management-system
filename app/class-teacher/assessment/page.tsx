"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

type Student = {
  student_id: number;
  admission_no: string;
  first_name: string;
  middle_name: string | null;
  last_name: string | null;
  punctuality: string | null;
  neatness: string | null;
  attentiveness: string | null;
  teamwork: string | null;
  leadership: string | null;
  honesty: string | null;
  assessment_status: string | null;
  student_remark: string | null;
  remark_status: string | null;
};

type Assignment = {
  id: number;
  class_id: number;
  class_name: string;
  arm: string | null;
  session_id: number;
  session_name: string;
  term_id: number;
  term_name: string;
  general_remark: string | null;
};

type AssessmentValues = {
  punctuality: string;
  neatness: string;
  attentiveness: string;
  teamwork: string;
  leadership: string;
  honesty: string;
  remark: string;
  assessment_status: string | null;
};

const traits = [
  { key: "punctuality", label: "Punctuality" },
  { key: "neatness", label: "Neatness" },
  { key: "attentiveness", label: "Attentiveness" },
  { key: "teamwork", label: "Teamwork" },
  { key: "leadership", label: "Leadership" },
  { key: "honesty", label: "Honesty" },
] as const;

const traitOptions = [
  "Excellent",
  "Very Good",
  "Good",
  "Needs Improvement",
];

function emptyAssessment(): AssessmentValues {
  return {
    punctuality: "",
    neatness: "",
    attentiveness: "",
    teamwork: "",
    leadership: "",
    honesty: "",
    remark: "",
    assessment_status: null,
  };
}

function AssessmentContent() {
  const searchParams = useSearchParams();

  const assignmentId = Number(searchParams.get("assignment"));

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [assessments, setAssessments] = useState<
    Record<number, AssessmentValues>
  >({});

  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(
    null
  );

  const [classRemark, setClassRemark] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAssessment() {
      if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
        setError("Invalid class assignment.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `/api/class-teacher/assessment?assignment=${assignmentId}`
        );

        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error(
            data.message || "Unable to load class assessment."
          );
        }

        setAssignment(data.assignment);
        setClassRemark(data.assignment?.general_remark || "");

        const loadedStudents: Student[] = data.students || [];

        setStudents(loadedStudents);

        const initialAssessments: Record<number, AssessmentValues> = {};

        for (const student of loadedStudents) {
          initialAssessments[student.student_id] = {
            punctuality: student.punctuality || "",
            neatness: student.neatness || "",
            attentiveness: student.attentiveness || "",
            teamwork: student.teamwork || "",
            leadership: student.leadership || "",
            honesty: student.honesty || "",
            remark: student.student_remark || "",
            assessment_status: student.assessment_status || null,
          };
        }

        setAssessments(initialAssessments);

        if (loadedStudents.length > 0) {
          setSelectedStudentId(loadedStudents[0].student_id);
        }
      } catch (err) {
        console.error("Assessment loading error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load class assessment."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAssessment();
  }, [assignmentId]);

  function updateAssessment(
    studentId: number,
    field: keyof AssessmentValues,
    value: string
  ) {
    setAssessments((current) => ({
      ...current,
      [studentId]: {
        ...(current[studentId] || emptyAssessment()),
        [field]: value,
      },
    }));
  }

  const selectedStudent = useMemo(
    () =>
      students.find(
        (student) => student.student_id === selectedStudentId
      ) || null,
    [students, selectedStudentId]
  );

  const selectedAssessment = selectedStudentId
    ? assessments[selectedStudentId] || emptyAssessment()
    : emptyAssessment();

  const submittedCount = students.filter(
    (student) =>
      assessments[student.student_id]?.assessment_status === "submitted"
  ).length;

  const completedCount = students.filter((student) => {
    const values = assessments[student.student_id];

    if (!values) return false;

    return (
      values.punctuality &&
      values.neatness &&
      values.attentiveness &&
      values.teamwork &&
      values.leadership &&
      values.honesty &&
      values.remark.trim()
    );
  }).length;

  async function handleStudentSave(status: "draft" | "submitted") {
    if (!assignment || !selectedStudentId) return;

    const values =
      assessments[selectedStudentId] || emptyAssessment();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/class-teacher/assessment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assignmentId,
          studentId: selectedStudentId,

          punctuality: values.punctuality || null,
          neatness: values.neatness || null,
          attentiveness: values.attentiveness || null,
          teamwork: values.teamwork || null,
          leadership: values.leadership || null,
          honesty: values.honesty || null,

          remark: values.remark.trim() || null,

          status,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(
          data.message || "Unable to save student assessment."
        );
      }

      setAssessments((current) => ({
        ...current,
        [selectedStudentId]: {
          ...values,
          assessment_status: status,
        },
      }));

      setStudents((current) =>
        current.map((student) =>
          student.student_id === selectedStudentId
            ? {
                ...student,
                assessment_status: status,
                student_remark: values.remark,
                punctuality: values.punctuality,
                neatness: values.neatness,
                attentiveness: values.attentiveness,
                teamwork: values.teamwork,
                leadership: values.leadership,
                honesty: values.honesty,
              }
            : student
        )
      );

      setMessage(data.message);
    } catch (err) {
      console.error("Student assessment save error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save student assessment."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleClassRemarkSave() {
    if (!assignment) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      /*
       * The existing database stores the general remark on
       * class_teacher_assignments. We keep this as a separate
       * class-level action so it cannot submit an individual student.
       */
      const response = await fetch("/api/class-teacher/assessment", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assignmentId,
          generalRemark: classRemark.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(
          data.message || "Unable to save class remark."
        );
      }

      setMessage(data.message);
    } catch (err) {
      console.error("Class remark save error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save class remark."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="page">
        <div className="container wide">
          <p className="muted">Loading class assessment...</p>
        </div>
      </main>
    );
  }

  if (error && !assignment) {
    return (
      <main className="page">
        <div className="container wide">
          <div className="card">
            <h2>Unable to load assessment</h2>
            <p className="muted">{error}</p>
          </div>
        </div>
      </main>
    );
  }

  if (!assignment) {
    return null;
  }

  const selectedStudentName = selectedStudent
    ? [
        selectedStudent.first_name,
        selectedStudent.middle_name,
        selectedStudent.last_name,
      ]
        .filter(Boolean)
        .join(" ")
    : "";

  const selectedSubmitted =
    selectedAssessment.assessment_status === "submitted";

  return (
    <main className="page">
      <div className="container wide">
        <div className="eyebrow">
          CLASS TEACHER • {assignment.class_name}
          {assignment.arm ? ` ${assignment.arm}` : ""} •{" "}
          {assignment.term_name}
        </div>

        <h1>Class Assessment</h1>

        <p className="muted">
          {assignment.session_name} • Record each student's
          psychomotor/affective traits and class-teacher remark.
        </p>

        {error && (
          <div
            style={{
              marginBottom: "16px",
              padding: "12px 14px",
              borderRadius: "8px",
              background: "#fee2e2",
              color: "#991b1b",
            }}
          >
            {error}
          </div>
        )}

        {message && (
          <div
            style={{
              marginBottom: "16px",
              padding: "12px 14px",
              borderRadius: "8px",
              background: "#dcfce7",
              color: "#166534",
            }}
          >
            {message}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "280px minmax(0, 1fr)",
            gap: "20px",
            alignItems: "start",
          }}
        >
          {/* LEFT SIDEBAR */}
          <aside
            className="card"
            style={{
              position: "sticky",
              top: "20px",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Students</h2>

            <p className="muted">
              {submittedCount} of {students.length} submitted
            </p>

            <div
              style={{
                height: "8px",
                background: "#e5e7eb",
                borderRadius: "999px",
                overflow: "hidden",
                marginBottom: "18px",
              }}
            >
              <div
                style={{
                  width:
                    students.length > 0
                      ? `${(submittedCount / students.length) * 100}%`
                      : "0%",
                  height: "100%",
                  background: "#16a34a",
                  transition: "width 0.2s ease",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              {students.map((student) => {
                const name = [
                  student.first_name,
                  student.middle_name,
                  student.last_name,
                ]
                  .filter(Boolean)
                  .join(" ");

                const isSelected =
                  student.student_id === selectedStudentId;

                const isSubmitted =
                  assessments[student.student_id]?.assessment_status ===
                  "submitted";

                return (
                  <button
                    key={student.student_id}
                    type="button"
                    onClick={() =>
                      setSelectedStudentId(student.student_id)
                    }
                    style={{
                      width: "100%",
                      textAlign: "left",
                      border: isSelected
                        ? "2px solid #111827"
                        : "1px solid #d1d5db",
                      borderRadius: "10px",
                      padding: "12px",
                      background: isSelected ? "#f3f4f6" : "#fff",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "8px",
                        alignItems: "flex-start",
                      }}
                    >
                      <div>
                        <strong>{name}</strong>

                        <div
                          className="muted"
                          style={{
                            fontSize: "13px",
                            marginTop: "3px",
                          }}
                        >
                          {student.admission_no}
                        </div>
                      </div>

                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          color: isSubmitted
                            ? "#166534"
                            : "#6b7280",
                        }}
                      >
                        {isSubmitted ? "Submitted" : "Not started"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                marginTop: "18px",
                paddingTop: "16px",
                borderTop: "1px solid #e5e7eb",
              }}
            >
              <strong>{completedCount}</strong> / {students.length}{" "}
              completed
            </div>
          </aside>

          {/* MAIN STUDENT PANEL */}
          <section>
            {selectedStudent ? (
              <div className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "16px",
                    marginBottom: "24px",
                  }}
                >
                  <div>
                    <div className="eyebrow">STUDENT ASSESSMENT</div>

                    <h2 style={{ marginBottom: "4px" }}>
                      {selectedStudentName}
                    </h2>

                    <p className="muted" style={{ margin: 0 }}>
                      {selectedStudent.admission_no}
                    </p>
                  </div>

                  {selectedSubmitted && (
                    <div
                      style={{
                        padding: "8px 12px",
                        borderRadius: "999px",
                        background: "#dcfce7",
                        color: "#166534",
                        fontWeight: 600,
                        fontSize: "13px",
                      }}
                    >
                      ✓ Submitted
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "16px",
                  }}
                >
                  {traits.map((trait) => (
                    <label key={trait.key}>
                      <span
                        style={{
                          display: "block",
                          fontWeight: 600,
                          marginBottom: "6px",
                        }}
                      >
                        {trait.label}
                      </span>

                      <select
                        value={selectedAssessment[trait.key]}
                        disabled={selectedSubmitted || saving}
                        onChange={(event) =>
                          updateAssessment(
                            selectedStudent.student_id,
                            trait.key,
                            event.target.value
                          )
                        }
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                        }}
                      >
                        <option value="">Select</option>

                        {traitOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>

                <div style={{ marginTop: "20px" }}>
                  <label>
                    <span
                      style={{
                        display: "block",
                        fontWeight: 600,
                        marginBottom: "6px",
                      }}
                    >
                      Individual Student Remark
                    </span>

                    <textarea
                      rows={5}
                      placeholder="Enter the class teacher's remark for this student..."
                      value={selectedAssessment.remark}
                      disabled={selectedSubmitted || saving}
                      onChange={(event) =>
                        updateAssessment(
                          selectedStudent.student_id,
                          "remark",
                          event.target.value
                        )
                      }
                      style={{
                        width: "100%",
                        resize: "vertical",
                      }}
                    />
                  </label>
                </div>

                <div
                  className="actions"
                  style={{
                    marginTop: "24px",
                    display: "flex",
                    gap: "10px",
                  }}
                >
                  <button
                    type="button"
                    className="button secondary"
                    disabled={saving || selectedSubmitted}
                    onClick={() => handleStudentSave("draft")}
                  >
                    {saving ? "Saving..." : "Save Draft"}
                  </button>

                  <button
                    type="button"
                    className="button"
                    disabled={saving || selectedSubmitted}
                    onClick={() => handleStudentSave("submitted")}
                  >
                    {selectedSubmitted
                      ? "Already Submitted"
                      : saving
                        ? "Submitting..."
                        : "Submit for Review"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="card">
                <p className="muted">
                  Select a student from the sidebar.
                </p>
              </div>
            )}

            {/* CLASS-LEVEL REMARK */}
            <div className="card" style={{ marginTop: "20px" }}>
              <div className="eyebrow">CLASS LEVEL</div>

              <h2>Class Teacher's General Remark</h2>

              <p className="muted">
                This remark applies to the class as a whole. It is
                separate from each student's individual assessment.
              </p>

              <textarea
                rows={5}
                placeholder="Enter the general class teacher remark..."
                value={classRemark}
                onChange={(event) =>
                  setClassRemark(event.target.value)
                }
                disabled={saving}
                style={{
                  width: "100%",
                  resize: "vertical",
                }}
              />

              <div
                className="actions"
                style={{
                  marginTop: "16px",
                }}
              >
                <button
                  type="button"
                  className="button secondary"
                  disabled={saving}
                  onClick={handleClassRemarkSave}
                >
                  {saving ? "Saving..." : "Save Class Remark"}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function AssessmentPage() {
  return (
    <Suspense
      fallback={
        <main className="page">
          <div className="container wide">
            <p className="muted">Loading class assessment...</p>
          </div>
        </main>
      }
    >
      <AssessmentContent />
    </Suspense>
  );
}