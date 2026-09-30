"use client";

import { useState } from "react";

type Score = {
  id: number;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  ca1: number | null;
  ca2: number | null;
  misc: number | null;
  exam: number | null;
  total: number | null;
  grade: string | null;
  remark: string | null;
};

type Student = {
  id: number;
  admissionNo: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  gender: string | null;
};

type Result = {
  id: number;
  className: string;
  classArm: string | null;
  sessionName: string;
  termName: string;
  totalScore: number | null;
  averageScore: number | null;
  position: number | null;
  status: string;
  classTeacherRemark: string | null;
  principalRemark: string | null;
  publishedAt: string | null;
};

export default function CheckResult() {
  const [studentId, setStudentId] = useState("");
  const [pin, setPin] = useState("");

  const [student, setStudent] = useState<Student | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [scores, setScores] = useState<Score[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function checkResult() {
    setError("");
    setStudent(null);
    setResult(null);
    setScores([]);

    if (!studentId.trim() || pin.length !== 6) {
      setError("Enter the student's ID and a valid 6-digit result PIN.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/check-result", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          admissionNo: studentId.trim(),
          pin,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Unable to check result.");
        return;
      }

      setStudent(data.student);
      setResult(data.result);
      setScores(data.scores || []);
    } catch (error) {
      console.error("Result checker error:", error);
      setError("Unable to connect to the result portal. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const fullName = student
    ? [student.firstName, student.middleName, student.lastName]
        .filter(Boolean)
        .join(" ")
    : "";

  return (
    <main className="page">
      <div className="container">
        <div className="eyebrow">PARENT RESULT PORTAL</div>

        <h1>Check Student Result</h1>

        <p className="muted">
          Enter the student's admission number and result PIN to view a
          published result.
        </p>

        <section className="card">
          <label>Student ID / Admission Number</label>

          <input
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="e.g. TEST-001"
          />

          <label>Result PIN</label>

          <input
            value={pin}
            maxLength={6}
            inputMode="numeric"
            onChange={(e) =>
              setPin(e.target.value.replace(/\D/g, ""))
            }
            placeholder="6-digit PIN"
          />

          {error && <p className="error">{error}</p>}

          <button
            className="button"
            onClick={checkResult}
            disabled={loading}
          >
            {loading ? "Checking Result..." : "Check Result"}
          </button>
        </section>

        {result && student && (
          <section className="result-sheet">
            <div className="result-header">
              <div>
                <div className="eyebrow">PUBLISHED RESULT</div>

                <h2>{fullName}</h2>

                <p>
                  {result.className}
                  {result.classArm ? ` ${result.classArm}` : ""} •{" "}
                  {result.termName} • {result.sessionName}
                </p>

                <p className="muted">
                  Admission No: {student.admissionNo}
                </p>
              </div>

              <div className="status">PUBLISHED</div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>CA1</th>
                    <th>CA2</th>
                    <th>MISC</th>
                    <th>Exam</th>
                    <th>Total</th>
                    <th>Grade</th>
                  </tr>
                </thead>

                <tbody>
                  {scores.map((score) => (
                    <tr key={score.id}>
                      <td>{score.subject_name}</td>
                      <td>{score.ca1 ?? "-"}</td>
                      <td>{score.ca2 ?? "-"}</td>
                      <td>{score.misc ?? "-"}</td>
                      <td>{score.exam ?? "-"}</td>
                      <td>{score.total ?? "-"}</td>
                      <td>{score.grade ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="cards">
              <div className="card">
                <h3>Total Score</h3>
                <p className="metric">
                  {result.totalScore ?? "-"}
                </p>
              </div>

              <div className="card">
                <h3>Overall Average</h3>
                <p className="metric">
                  {result.averageScore !== null
                    ? Number(result.averageScore).toFixed(2)
                    : "-"}
                </p>
              </div>

              <div className="card">
                <h3>Class Position</h3>
                <p className="metric">
                  {result.position ?? "-"}
                </p>
              </div>
            </div>

            {result.classTeacherRemark && (
              <div className="card">
                <h3>Class Teacher's Remark</h3>
                <p>{result.classTeacherRemark}</p>
              </div>
            )}

            {result.principalRemark && (
              <div className="card">
                <h3>Principal's Remark</h3>
                <p>{result.principalRemark}</p>
              </div>
            )}

            <div className="actions">
              <button
                className="button"
                onClick={() => window.print()}
              >
                Print Result
              </button>
            </div>
          </section>
        )}

        <p className="security-note">
          Security: Only published results can be accessed through this
          portal using a valid result PIN.
        </p>
      </div>
    </main>
  );
}