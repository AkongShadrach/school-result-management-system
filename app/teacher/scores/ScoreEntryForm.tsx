"use client";

import { useEffect, useMemo, useState } from "react";

type Student = {
  student_id: number;
  admission_no: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
};

type ScoreValues = {
  ca1: string;
  ca2: string;
  misc: string;
  exam: string;
};

type Props = {
  assignmentId: number;
  students: Student[];
};

export default function ScoreEntryForm({
  assignmentId,
  students,
}: Props) {
  const [scores, setScores] = useState<
    Record<number, ScoreValues>
  >(() =>
    Object.fromEntries(
      students.map((student) => [
        student.student_id,
        {
          ca1: "",
          ca2: "",
          misc: "",
          exam: "",
        },
      ])
    )
  );

  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
  async function loadDrafts() {
    try {
      const response = await fetch(
        `/api/teacher/scores?assignmentId=${assignmentId}`
      );

      const data = await response.json();

      if (!response.ok || !data.ok) {
        return;
      }

      setScores((current) => {
        const updated = { ...current };

        for (const score of data.scores ?? []) {
          if (!updated[score.student_id]) {
            continue;
          }

          updated[score.student_id] = {
            ca1:
              score.ca1 === null || score.ca1 === undefined
                ? ""
                : String(score.ca1),

            ca2:
  score.ca2 === null || score.ca2 === undefined
    ? ""
    : String(score.ca2),

misc:
  score.misc === null || score.misc === undefined
    ? ""
    : String(score.misc),

exam:
  score.exam === null || score.exam === undefined
    ? ""
    : String(score.exam),
          };

          if (score.status === "submitted") {
  setSubmitted(true);
}
        }


        return updated;
      });
    } catch (error) {
      console.error("Draft loading error:", error);
    }
  }

  loadDrafts();
}, [assignmentId]);

  function updateScore(
    studentId: number,
    field: keyof ScoreValues,
    value: string
  ) {
    setScores((current) => ({
      ...current,
      [studentId]: {
        ...current[studentId],
        [field]: value,
      },
    }));

    setMessage("");
  }

  function numberValue(value: string) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 0;
    }

    return Math.max(0, Math.min(100, number));
  }

  const totals = useMemo(() => {
    return Object.fromEntries(
      students.map((student) => {
        const score = scores[student.student_id];

        const caTotal =
  numberValue(score?.ca1 ?? "") +
  numberValue(score?.ca2 ?? "") +
  numberValue(score?.misc ?? "");

const total =
  caTotal +
  numberValue(score?.exam ?? "");
        return [
  student.student_id,
  {
    caTotal,
    total,
  },
];
      })
    );
  }, [scores, students]);

  async function handleSaveDraft() {
    setSaving(true);
    setMessage("");

    try {
      let savedCount = 0;

      for (const student of students) {
        const studentScores = scores[student.student_id];

        const ca1 =
          studentScores?.ca1.trim() === ""
            ? null
            : Number(studentScores.ca1);

        const ca2 =
  studentScores?.ca2.trim() === ""
    ? null
    : Number(studentScores.ca2);

const misc =
  studentScores?.misc.trim() === ""
    ? null
    : Number(studentScores.misc);

const exam =
  studentScores?.exam.trim() === ""
    ? null
    : Number(studentScores.exam);

        // Do not create empty score records.
        if (
  ca1 === null &&
  ca2 === null &&
  misc === null &&
  exam === null
) {
          continue;
        }

        const response = await fetch("/api/teacher/scores", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            assignmentId,
            studentId: student.student_id,
            ca1,
            ca2,
            misc,
            exam,
            status: "draft",
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error(
            data.message || "Unable to save score draft."
          );
        }

        savedCount++;
      }

      if (savedCount === 0) {
        setMessage("Enter at least one score before saving.");
      } else {
        setMessage(
          `${savedCount} student score${
            savedCount === 1 ? "" : "s"
          } saved as draft successfully.`
        );
      }
    } catch (error) {
      console.error("Save draft error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to save score draft."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h2>Student Scores</h2>

          <p className="muted" style={{ margin: 0 }}>
            Enter the approved assessment components for each
            student.
          </p>
        </div>

        {message && <strong>{message}</strong>}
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
              <th>Student</th>
              <th>CA 1</th>
<th>CA 2</th>
<th>MISC</th>
<th>CA Total</th>
<th>Exams</th>
<th>Grand Total</th>
            </tr>
          </thead>

          <tbody>
            {students.map((student) => {
              const fullName = [
                student.first_name,
                student.middle_name,
                student.last_name,
              ]
                .filter(Boolean)
                .join(" ");

              const studentScores =
                scores[student.student_id];

              return (
                <tr key={student.student_id}>
                  <td>{student.admission_no}</td>

                  <td>{fullName}</td>

                  <td>
                    <input
                      aria-label={`${fullName} CA1`}
                      type="number"
                      disabled={submitted}
                      min="0"
                      max="100"
                      step="0.01"
                      value={studentScores?.ca1 ?? ""}
                      onChange={(event) =>
                        updateScore(
                          student.student_id,
                          "ca1",
                          event.target.value
                        )
                      }
                    />
                  </td>

                  <td>
                    <input
                      aria-label={`${fullName} CA2`}
                      type="number"
                      disabled={submitted}
                      min="0"
                      max="100"
                      step="0.01"
                      value={studentScores?.ca2 ?? ""}
                      onChange={(event) =>
                        updateScore(
                          student.student_id,
                          "ca2",
                          event.target.value
                        )
                      }
                    />
                  </td>

                  <td>
  <input
    aria-label={`${fullName} MISC`}
    type="number"
    disabled={submitted}
    min="0"
    max="10"
    step="0.01"
    value={studentScores?.misc ?? ""}
    onChange={(event) =>
      updateScore(
        student.student_id,
        "misc",
        event.target.value
      )
    }
  />
</td>

                  <td>
  <strong>
    {totals[student.student_id]?.caTotal ?? 0}
  </strong>
</td>

<td>
                    <input
                      aria-label={`${fullName} exam`}
                      type="number"
                      disabled={submitted}
                      min="0"
                      max="60"
                      step="0.01"
                      value={studentScores?.exam ?? ""}
                      onChange={(event) =>
                        updateScore(
                          student.student_id,
                          "exam",
                          event.target.value
                        )
                      }
                    />
                  </td>

<td>
  <strong>
    {totals[student.student_id]?.total ?? 0}
  </strong>
</td>



                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div
        style={{
          display: "flex",
          gap: 12,
          marginTop: 20,
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          className="button secondary"
          onClick={handleSaveDraft}
          disabled={saving || submitted}
        >
          {saving ? "Saving..." : "Save Draft"}
        </button>

        <button
  type="button"
  disabled={saving || submitted}
  onClick={async () => {
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/teacher/scores/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assignmentId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Unable to submit scores.");
      }

      setMessage(
        `${data.submitted} student score${
          data.submitted === 1 ? "" : "s"
        } submitted successfully.`
      );
    } catch (error) {
      console.error("Submit scores error:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit scores."
      );
    } finally {
      setSaving(false);
    }
  }}
>
  {submitted ? "Scores Submitted" : saving ? "Submitting..." : "Submit Scores"}
</button>
      </div>

      <p
        className="muted"
        style={{
          fontSize: 13,
          marginTop: 16,
        }}
      >
        Assignment ID: {assignmentId}
      </p>
    </section>
  );
}