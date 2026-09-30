import Link from "next/link";

const features = [
  { icon: "01", title: "Controlled score entry", text: "Teachers work only with the subjects and classes assigned to them." },
  { icon: "02", title: "Review & approval", text: "Class assessments and results move through a clear approval workflow." },
  { icon: "03", title: "Secure parent access", text: "Parents can check published results using the student's ID and result PIN." },
];

export default function Home() {
  return (
    <>
      <header className="topbar">
        <div className="container nav">
          <div className="brand">School Result Management System</div>
          <nav className="navlinks" aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/check-result">Check Result</Link>
            <Link href="/login">Staff Login</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="container hero">
          <div className="hero-grid">
            <div>
              <div className="eyebrow">Secure academic results</div>
              <h1>One place to manage, review and publish school results.</h1>
              <p className="muted hero-copy">
                A modern result management platform for student records, teacher score entry,
                class assessment, principal approval and secure parent result checking.
              </p>
              <div className="hero-actions">
                <Link className="button" href="/check-result">Check a Result</Link>
                <Link className="button secondary" href="/login">Staff Login</Link>
              </div>
            </div>

            <div className="hero-panel">
              <div className="hero-card">
                <div className="mini-label">Result portal</div>
                <div className="portal-title">Results are visible only after approval.</div>
                <p className="muted">A controlled workflow helps the school review results before parents can access them.</p>
                <div className="portal-row"><span>Teacher score entry</span><span className="check">✓</span></div>
                <div className="portal-row"><span>Class assessment</span><span className="check">✓</span></div>
                <div className="portal-row"><span>Principal approval</span><span className="check">✓</span></div>
                <div className="portal-row"><span>Parent result access</span><span className="check">✓</span></div>
              </div>
            </div>
          </div>

          <div className="home-features">
            {features.map((feature) => (
              <article className="feature" key={feature.title}>
                <div className="feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p className="muted">{feature.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
