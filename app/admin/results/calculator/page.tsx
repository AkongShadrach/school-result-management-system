import { calculateSubjectResult, calculateOverallAverage } from "../../../../lib/result-calculator";

const demoScores = [
  {
    subject: "Mathematics",
    ca1: 15,
    ca2: 15,
    misc: 10,
    exam: 60,
  },
  {
    subject: "English Language",
    ca1: 14,
    ca2: 13,
    misc: 9,
    exam: 52,
  },
  {
    subject: "Basic Science",
    ca1: 13,
    ca2: 14,
    misc: 8,
    exam: 45,
  },
  {
    subject: "Social Studies",
    ca1: 12,
    ca2: 13,
    misc: 7,
    exam: 43,
  },
];

export default function ResultCalculator() {
  const results = demoScores.map((item) => ({
    ...item,
    ...calculateSubjectResult(item),
  }));
  const average = calculateOverallAverage(results);

  return (
    <main className="page">
      <div className="container wide">
        <div className="eyebrow">RESULT ENGINE • DEMO</div>
        <h1>Result Calculation</h1>
        <p className="muted">
          Totals, grades and averages are calculated centrally. These are demonstration
          grading bands and must be replaced with the school's approved template.
        </p>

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
<th>Remark</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result) => (
                <tr key={result.subject}>
                  <td><strong>{result.subject}</strong></td>
                  <td>{result.ca1}</td>
<td>{result.ca2}</td>
<td>{result.misc}</td>
<td>{result.exam}</td>
<td>{result.total}</td>
                  <td>{result.grade}</td>
                  <td>{result.remark}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="cards">
          <div className="card">
            <h2>Overall Average</h2>
            <p className="metric">{average.toFixed(2)}%</p>
          </div>
          <div className="card">
            <h2>Result Status</h2>
            <p className="status">Calculated — awaiting approved rules</p>
          </div>
        </div>
      </div>
    </main>
  );
}
