const events = [
  ["09:42", "Principal", "Result approved", "JSS 1A / First Term"],
  ["09:31", "Class Teacher", "Assessment submitted", "JSS 1A"],
  ["09:18", "Subject Teacher", "Scores submitted", "Mathematics / JSS 1A"],
  ["08:55", "Admin", "Teacher assignment updated", "Mathematics / JSS 1A"],
];

export default function AuditLogs() {
  return (
    <main className="page">
      <div className="container wide">
        <div className="eyebrow">SECURITY / AUDIT</div>
        <h1>Audit Logs</h1>
        <p className="muted">
          Important system actions should be recorded for accountability and troubleshooting.
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Time</th><th>User Role</th><th>Action</th><th>Context</th></tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.join("-")}>
                  {event.map((value) => <td key={value}>{value}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Production security requirements</h2>
          <ul>
            <li>Enforce role permissions server-side.</li>
            <li>Use Supabase Row Level Security for teacher assignments.</li>
            <li>Hash parent result PINs.</li>
            <li>Prevent edits to locked results.</li>
            <li>Record score changes, approvals, publication and access events.</li>
            <li>Never expose service-role database credentials in the browser.</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
