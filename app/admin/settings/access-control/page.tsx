export default function AccessControl() {
  return (
    <main className="page">
      <div className="container">
        <div className="eyebrow">ADMIN / ACCESS CONTROL</div>
        <h1>Result Access Control</h1>
        <p className="muted">
          Control when staff may enter or modify scores and when parents may access published results.
        </p>

        <div className="cards">
          <div className="card">
            <h2>Score Entry</h2>
            <p>Status: <strong>OPEN</strong></p>
            <button className="button">Close Score Entry</button>
          </div>
          <div className="card">
            <h2>Parent Result Access</h2>
            <p>Status: <strong>CONTROLLED</strong></p>
            <button className="button">Manage Publication</button>
          </div>
        </div>

        <div className="card">
          <h2>Recommended production rule</h2>
          <p>
            Staff can enter or correct scores only during an authorized entry window.
            Published results are read-only to normal staff users. Corrections require
            a controlled unlock and a new review/approval cycle.
          </p>
        </div>
      </div>
    </main>
  );
}
