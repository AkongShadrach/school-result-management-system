"use client";

import { useEffect, useMemo, useState } from "react";

type Student = {
  student_id: number;
  admission_no: string;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
};

type ScoreValues = {
  ca1: string;
  ca2: string;
  misc: string;
  exam: string;
};

type ScoreRecord = {
  student_id: number;
  ca1?: number | string | null;
  ca2?: number | string | null;
  misc?: number | string | null;
  exam?: number | string | null;
  total?: number | string | null;
  status?: string | null;
};

type ScoreEntryFormProps = {
  assignmentId: number;
  students: Student[];
  initialScores?: ScoreRecord[];
};

const emptyScore = (): ScoreValues => ({
  ca1: "",
  ca2: "",
  misc: "",
  exam: "",
});

function toInputValue(value: number | string | null | undefined) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value);
}

export default function ScoreEntryForm({
  assignmentId,
  students,
  initialScores = [],
}: ScoreEntryFormProps) {
  const [scores, setScores] = useState<Record<number, ScoreValues>>({});
  const [submittedStudents, setSubmittedStudents] = useState<
    Record<number, boolean>
  >({});
  const [savingStudent, setSavingStudent] = useState<number | null>(null);
  const [submittingStudent, setSubmittingStudent] = useState<number | null>(
    null
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

   /*
   * Prepare the score state for every student.
   *
   * Use stable dependency keys instead of the array references
   * themselves. This prevents an infinite useEffect loop when
   * the parent recreates the students/initialScores arrays.
   */
  const studentsKey = students
    .map((student) => student.student_id)
    .join(",");

  const initialScoresKey = JSON.stringify(initialScores);

  useEffect(() => {
    const nextScores: Record<number, ScoreValues> = {};
    const nextSubmitted: Record<number, boolean> = {};

    students.forEach((student) => {
      nextScores[student.student_id] = emptyScore();
    });

    initialScores.forEach((score) => {
      if (!nextScores[score.student_id]) {
        nextScores[score.student_id] = emptyScore();
      }

      nextScores[score.student_id] = {
        ca1: toInputValue(score.ca1),
        ca2: toInputValue(score.ca2),
        misc: toInputValue(score.misc),
        exam: toInputValue(score.exam),
      };

      if (score.status === "submitted") {
        nextSubmitted[score.student_id] = true;
      }
    });

    setScores(nextScores);
    setSubmittedStudents(nextSubmitted);
  }, [studentsKey, initialScoresKey]);
  /*
   * Update one student's score.
   */
  function updateScore(
    studentId: number,
    field: keyof ScoreValues,
    value: string
  ) {
    setScores((current) => ({
      ...current,
      [studentId]: {
        ...(current[studentId] || emptyScore()),
        [field]: value,
      },
    }));

    setMessage("");
    setError("");
  }

  /*
   * Convert a score input to a number.
   */
  function numericValue(value: string) {
    if (value.trim() === "") {
      return 0;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : 0;
  }

  /*
   * Calculate CA total.
   *
   * CA1 = 15
   * CA2 = 15
   * MISC = 10
   * CA Total = 40
   */
  function getCaTotal(studentId: number) {
    const score = scores[studentId] || emptyScore();

    return (
      numericValue(score.ca1) +
      numericValue(score.ca2) +
      numericValue(score.misc)
    );
  }

  /*
   * Calculate Grand Total.
   *
   * CA Total = 40
   * Exam = 60
   * Grand Total = 100
   */
  function getGrandTotal(studentId: number) {
    const score = scores[studentId] || emptyScore();

    return getCaTotal(studentId) + numericValue(score.exam);
  }

  /*
   * Validate a student's scores before saving.
   */
  function validateScores(studentId: number) {
    const score = scores[studentId] || emptyScore();

    const ca1 = numericValue(score.ca1);
    const ca2 = numericValue(score.ca2);
    const misc = numericValue(score.misc);
    const exam = numericValue(score.exam);

    if (ca1 < 0 || ca1 > 15) {
      return "CA1 must be between 0 and 15.";
    }

    if (ca2 < 0 || ca2 > 15) {
      return "CA2 must be between 0 and 15.";
    }

    if (misc < 0 || misc > 10) {
      return "MISC must be between 0 and 10.";
    }

    if (exam < 0 || exam > 60) {
      return "Exam must be between 0 and 60.";
    }

    return null;
  }

  /*
   * Save ONLY one student's score as draft.
   */
  async function handleSaveDraft(studentId: number) {
    if (submittedStudents[studentId]) {
      return;
    }

    const validationError = validateScores(studentId);

    if (validationError) {
      setError(validationError);
      setMessage("");
      return;
    }

    setSavingStudent(studentId);
    setMessage("");
    setError("");

    try {
      const score = scores[studentId] || emptyScore();

      const response = await fetch("/api/teacher/scores", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assignmentId,
          studentId,
          ca1:
            score.ca1.trim() === ""
              ? null
              : Number(score.ca1),
          ca2:
            score.ca2.trim() === ""
              ? null
              : Number(score.ca2),
          misc:
            score.misc.trim() === ""
              ? null
              : Number(score.misc),
          exam:
            score.exam.trim() === ""
              ? null
              : Number(score.exam),
          status: "draft",
        }),
      });

      const data = await response.json();

      if (!response.ok || data.ok === false) {
        throw new Error(
          data.message || "Unable to save this student's score."
        );
      }

      setMessage("Student score saved as draft successfully.");
    } catch (error) {
      console.error("Save draft error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to save this student's score."
      );
    } finally {
      setSavingStudent(null);
    }
  }

  /*
   * Submit ONLY one student's score.
   */
  async function handleSubmit(studentId: number) {
    if (submittedStudents[studentId]) {
      return;
    }

    const validationError = validateScores(studentId);

    if (validationError) {
      setError(validationError);
      setMessage("");
      return;
    }

    const score = scores[studentId] || emptyScore();

    const hasAnyScore =
      score.ca1.trim() !== "" ||
      score.ca2.trim() !== "" ||
      score.misc.trim() !== "" ||
      score.exam.trim() !== "";

    if (!hasAnyScore) {
      setError("Enter the student's scores before submitting.");
      setMessage("");
      return;
    }

    setSubmittingStudent(studentId);
    setMessage("");
    setError("");

    try {
      /*
       * First save the latest values as a draft.
       *
       * This ensures that whatever is currently
       * displayed in the form is what gets submitted.
       */
      const saveResponse = await fetch("/api/teacher/scores", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assignmentId,
          studentId,
          ca1:
            score.ca1.trim() === ""
              ? null
              : Number(score.ca1),
          ca2:
            score.ca2.trim() === ""
              ? null
              : Number(score.ca2),
          misc:
            score.misc.trim() === ""
              ? null
              : Number(score.misc),
          exam:
            score.exam.trim() === ""
              ? null
              : Number(score.exam),
          status: "draft",
        }),
      });

      const saveData = await saveResponse.json();

      if (!saveResponse.ok || saveData.ok === false) {
        throw new Error(
          saveData.message || "Unable to save this student's score."
        );
      }

      /*
       * Now submit ONLY this student.
       */
      const response = await fetch("/api/teacher/scores/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assignmentId,
          studentId,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.ok === false) {
        throw new Error(
          data.message || "Unable to submit this student's score."
        );
      }

      setSubmittedStudents((current) => ({
        ...current,
        [studentId]: true,
      }));

      setMessage("Student score submitted successfully.");
    } catch (error) {
      console.error("Submit score error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to submit this student's score."
      );
    } finally {
      setSubmittingStudent(null);
    }
  }

  /*
   * Keep a small summary of the class.
   */
  const submittedCount = useMemo(() => {
    return students.filter(
      (student) => submittedStudents[student.student_id]
    ).length;
  }, [students, submittedStudents]);

  return (
    <div>
      {message && (
        <div
          style={{
            marginBottom: 18,
            padding: "12px 16px",
            borderRadius: 10,
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            fontWeight: 600,
          }}
        >
          {message}
        </div>
      )}

      {error && (
        <div
          style={{
            marginBottom: 18,
            padding: "12px 16px",
            borderRadius: 10,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          marginBottom: 16,
          color: "#64748b",
          fontSize: 14,
        }}
      >
        {submittedCount} of {students.length} student
        {students.length === 1 ? "" : "s"} submitted.
      </div>

      <div
        style={{
          overflowX: "auto",
          width: "100%",
        }}
      >
        <table
          style={{
            width: "100%",
            minWidth: 1100,
            borderCollapse: "collapse",
          }}
        >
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
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {students.map((student) => {
              const studentScore =
                scores[student.student_id] || emptyScore();

              const isSubmitted =
                submittedStudents[student.student_id] === true;

              const isSaving =
                savingStudent === student.student_id;

              const isSubmitting =
                submittingStudent === student.student_id;

              const isBusy = isSaving || isSubmitting;

              return (
                <tr key={student.student_id}>
                  <td>{student.admission_no}</td>

                  <td>
                    {student.first_name}{" "}
                    {student.middle_name
                      ? `${student.middle_name} `
                      : ""}
                    {student.last_name}
                  </td>

                  <td>
                    <input
                      type="number"
                      min="0"
                      max="15"
                      step="0.01"
                      value={studentScore.ca1}
                      onChange={(event) =>
                        updateScore(
                          student.student_id,
                          "ca1",
                          event.target.value
                        )
                      }
                      disabled={isSubmitted || isBusy}
                    />
                  </td>

                  <td>
                    <input
                      type="number"
                      min="0"
                      max="15"
                      step="0.01"
                      value={studentScore.ca2}
                      onChange={(event) =>
                        updateScore(
                          student.student_id,
                          "ca2",
                          event.target.value
                        )
                      }
                      disabled={isSubmitted || isBusy}
                    />
                  </td>

                  <td>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.01"
                      value={studentScore.misc}
                      onChange={(event) =>
                        updateScore(
                          student.student_id,
                          "misc",
                          event.target.value
                        )
                      }
                      disabled={isSubmitted || isBusy}
                    />
                  </td>

                  <td>
                    <strong>
                      {getCaTotal(student.student_id)}
                    </strong>
                  </td>

                  <td>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      step="0.01"
                      value={studentScore.exam}
                      onChange={(event) =>
                        updateScore(
                          student.student_id,
                          "exam",
                          event.target.value
                        )
                      }
                      disabled={isSubmitted || isBusy}
                    />
                  </td>

                  <td>
                    <strong>
                      {getGrandTotal(student.student_id)}
                    </strong>
                  </td>

                  <td>
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        flexWrap: "wrap",
                        alignItems: "center",
                      }}
                    >
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() =>
                          handleSaveDraft(student.student_id)
                        }
                        disabled={isSubmitted || isBusy}
                      >
                        {isSaving ? "Saving..." : "Save Draft"}
                      </button>

                      <button
                        type="button"
                        className="button"
                        onClick={() =>
                          handleSubmit(student.student_id)
                        }
                        disabled={isSubmitted || isBusy}
                      >
                        {isSubmitting
                          ? "Submitting..."
                          : isSubmitted
                            ? "Submitted"
                            : "Submit"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}