import { Link, Outlet } from "react-router-dom";

export function AppLayout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-brand">
          <span>DUS Projects OS</span>
        </div>
        <input className="app-search" placeholder="Search projects, owners, or codes" />
        <div className="app-status">
          <span className="status-pill">System Ready</span>
          <span>v1</span>
        </div>
      </header>

      <div className="app-body">
        <aside className="app-sidebar">
          <div className="sidebar-title">Navigation</div>
          <nav className="sidebar-nav">
            <Link className="sidebar-link" to="/projects">
              Projects
            </Link>
            <span className="sidebar-link">Build Workspace</span>
            <span className="sidebar-link">Approvals</span>
            <span className="sidebar-link">Delivery</span>
          </nav>
          <div className="sidebar-footer">Control Panel</div>
        </aside>

        <main className="app-main">
          <div className="app-content">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
