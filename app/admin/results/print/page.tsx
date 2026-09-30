"use client";

export default function PrintableResult() {
  const subjects = [
    ["Mathematics", 15, 18, 52, 85, "A"],
    ["English Language", 17, 16, 48, 81, "A"],
    ["Basic Science", 14, 17, 45, 76, "B"],
    ["Social Studies", 16, 15, 43, 74, "B"],
  ];

  return (
    <main className="print-page">
      <div className="result-header">
        <div>
          <h1>SCHOOL RESULT</h1>
          <h2>DLCF DEMO SCHOOL</h2>
          <p>First Term • 2026/2027 Academic Session</p>
        </div>
        <div className="status">PUBLISHED</div>
      </div>

      <div className="student-info">
        <div><strong>Student:</strong> Student 001</div>
        <div><strong>Admission No:</strong> DLCF/2026/001</div>
        <div><strong>Class:</strong> JSS 1A</div>
      </div>

      <table>
        <thead>
          <tr><th>Subject</th><th>CA1</th><th>CA2</th><th>Exam</th><th>Total</th><th>Grade</th></tr>
        </thead>
        <tbody>
          {subjects.map((s) => (
            <tr key={s[0] as string}>
              <td>{s[0]}</td><td>{s[1]}</td><td>{s[2]}</td><td>{s[3]}</td><td>{s[4]}</td><td>{s[5]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="summary-box">
        <strong>Overall Average:</strong> 79.00% &nbsp;&nbsp;
        <strong>Position:</strong> 1st
      </div>

      <div className="remarks">
        <p><strong>Class Teacher's Remark:</strong> Good performance. Keep improving.</p>
        <p><strong>Principal's Remark:</strong> Approved for publication.</p>
      </div>

      <div className="signature-row">
        <span>Class Teacher: __________________</span>
        <span>Principal: __________________</span>
      </div>

      <button className="button no-print" onClick={() => window.print()}>Print / Save as PDF</button>
    </main>
  );
}
