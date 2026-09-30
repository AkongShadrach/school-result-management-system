"use client";

const rows = [
  ["Student 001", 85, 81, 76, 74, "79.00", "1st"],
  ["Student 002", 81, 78, 72, 70, "75.25", "2nd"],
  ["Student 003", 76, 73, 69, 68, "71.50", "3rd"],
  ["Student 004", 68, 70, 64, 61, "65.75", "4th"],
];

export default function Broadsheet() {
  return (
    <main className="page">
      <div className="container wide">
        <div className="eyebrow">ADMIN / PRINCIPAL • BROADSHEET</div>
        <h1>JSS 1A Broadsheet</h1>
        <p className="muted">First Term • 2026/2027 Academic Session</p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th><th>Mathematics</th><th>English</th>
                <th>Basic Science</th><th>Social Studies</th>
                <th>Average</th><th>Position</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => <td key={i}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="actions no-print">
          <button className="button" onClick={() => window.print()}>Print Broadsheet</button>
          <button className="button secondary">Export / Save</button>
        </div>
      </div>
    </main>
  );
}
