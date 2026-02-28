import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

export function AppLayout() {
  const location = useLocation();
  const projectDetailMatch = location.pathname.match(/^\/projects\/([^/]+)$/);
  const buildMatch = location.pathname.match(/^\/projects\/([^/]+)\/build$/);
  const projectId = projectDetailMatch?.[1] ?? buildMatch?.[1];
  const inProjectContext = Boolean(projectId);

  const projectNav = inProjectContext
    ? [
        { to: `/projects/${projectId}?view=overview`, label: "Overview" },
        { to: `/projects/${projectId}?view=governance`, label: "Governance" },
        { to: `/projects/${projectId}?view=approvals`, label: "Approvals" },
        { to: `/projects/${projectId}?view=ai`, label: "AI Control" },
        { to: `/projects/${projectId}/build?view=dashboard`, label: "Build Dashboard" },
        { to: `/projects/${projectId}/build?view=execution`, label: "Build Execution" },
        { to: `/projects/${projectId}/build?view=delivery`, label: "Build Delivery" },
        { to: `/projects/${projectId}/build?view=intelligence`, label: "Build Intelligence" },
      ]
    : [];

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
            <NavLink className={({ isActive }) => `sidebar-link ${isActive ? "is-active" : ""}`} to="/projects">
              Projects
            </NavLink>
            {projectNav.map((item) => (
              <Link
                key={item.to}
                className={`sidebar-link ${location.pathname + location.search === item.to ? "is-active" : ""}`}
                to={item.to}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="sidebar-footer">{inProjectContext ? "Project Context Loaded" : "Select a project"}</div>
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
