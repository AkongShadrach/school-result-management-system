"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

type Student = {
  student_id: number;
  admission_no: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  assessment_status: string | null;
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
          throw new Error(data.message || "Unable to load class assessment.");
        }

       setAssignment(data.assignment);
setClassRemark(data.assignment?.general_remark || "");
setStudents(data.students || []);

        const initialAssessments: Record<number, AssessmentValues> = {};

       for (const student of data.students || []) {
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

  const assessmentPayload = useMemo(() => {
    return students.map((student) => {
      const values = assessments[student.student_id] || emptyAssessment();

      return {
        studentId: student.student_id,
        punctuality: values.punctuality || null,
        neatness: values.neatness || null,
        attentiveness: values.attentiveness || null,
        teamwork: values.teamwork || null,
        leadership: values.leadership || null,
        honesty: values.honesty || null,
        remark: values.remark.trim() || null,
      };
    });
  }, [students, assessments]);

  async function handleSave(status: "draft" | "submitted") {
    if (!assignment) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const submissionPayload = assessmentPayload.map((item) => ({
  ...item,
  status,
}));

      const response = await fetch("/api/class-teacher/assessment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
  assignmentId,
assessments: submissionPayload,
  generalRemark: classRemark,
status,
}),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Unable to save class assessment.");
      }

      setMessage(data.message);
    } catch (err) {
      console.error("Assessment save error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save class assessment."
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
          {assignment.session_name} • Record psychomotor/affective traits and
          each student's class-teacher remark.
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

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>

                {traits.map((trait) => (
                  <th key={trait.key}>{trait.label}</th>
                ))}

                <th>Remark</th>
              </tr>
            </thead>

            <tbody>
              {students.map((student) => {
                const values =
                  assessments[student.student_id] || emptyAssessment();

                const fullName = [
                  student.first_name,
                  student.middle_name,
                  student.last_name,
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <tr key={student.student_id}>
                    <td>
                      <strong>{fullName}</strong>
                      <br />
                      <span className="muted">{student.admission_no}</span>
                    </td>

                    {traits.map((trait) => (
                      <td key={trait.key}>
                        <select
                          value={values[trait.key]}
                          disabled={values.assessment_status === "submitted"}
                          onChange={(event) =>
                            updateAssessment(
                              student.student_id,
                              trait.key,
                              event.target.value
                            )
                          }
                        >
                          <option value="">Select</option>

                          {traitOptions.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </td>
                    ))}

                    <td>
                      <input
                        placeholder="Student remark"
                        value={values.remark}
                        disabled={values.assessment_status === "submitted"}
                        onChange={(event) =>
                          updateAssessment(
                            student.student_id,
                            "remark",
                            event.target.value
                          )
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <section className="card">
          <h2>Class Teacher's General Remark</h2>

          <textarea
            rows={4}
            placeholder="Enter the general class teacher remark..."
            value={classRemark}
            onChange={(event) => setClassRemark(event.target.value)}
          />

          <p className="muted" style={{ marginTop: "8px" }}>
            The student assessments and individual remarks are connected to
            the database. The general class remark will be connected in the
            next step.
          </p>

          <div className="actions">
            <button
              type="button"
              className="button secondary"
              disabled={
  saving ||
  (students.length > 0 &&
    students.every(
      (student) =>
        assessments[student.student_id]?.assessment_status === "submitted"
    ))
}
              onClick={() => handleSave("draft")}
            >
              {saving ? "Saving..." : "Save Draft"}
            </button>

           <button
  type="button"
  className="button"
  disabled={
    saving ||
    (students.length > 0 &&
      students.every(
        (student) =>
          assessments[student.student_id]?.assessment_status === "submitted"
      ))
  }
  onClick={() => handleSave("submitted")}
>
  {saving
    ? "Saving..."
    : students.length > 0 &&
      students.every(
        (student) =>
          assessments[student.student_id]?.assessment_status === "submitted"
      )
    ? "Already Submitted"
    : "Submit for Review"}
</button>
          </div>
        </section>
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