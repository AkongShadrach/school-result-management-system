import Link from "next/link";

export default function PrincipalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="principal-shell">
      <aside className="principal-sidebar">
        <div className="principal-brand">
          <div className="principal-brand-mark">SR</div>

          <div>
            <strong>School Result</strong>
            <span>Management</span>
          </div>
        </div>

        <nav className="principal-nav">
          <div className="principal-nav-label">MAIN</div>

          <Link href="/principal/dashboard">
            <span>⌂</span>
            Dashboard
          </Link>

          <Link href="/principal/review">
            <span>▤</span>
            Review Results
          </Link>

          <Link href="/principal/approval">
            <span>✓</span>
            Approval
          </Link>

        </nav>

        <div className="principal-sidebar-footer">
          <div className="principal-role">
            <div className="principal-avatar">P</div>

            <div>
              <strong>Principal</strong>
              <span>School Administrator</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="principal-main">
        <header className="principal-topbar">
          <div>
            <span className="principal-topbar-label">
              PRINCIPAL PORTAL
            </span>
          </div>

          <div className="principal-topbar-status">
            Academic Management
          </div>
        </header>

        <main className="principal-content">
          {children}
        </main>
      </div>
    </div>
  );
}