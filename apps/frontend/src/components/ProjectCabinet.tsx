import { ReactNode } from "react";

interface ProjectCabinetProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  accent?: string;
}

export function ProjectCabinet({ title, subtitle, children, accent }: ProjectCabinetProps) {
  const accentClass = accent ? `project-cabinet--${accent.toLowerCase()}` : "";
  return (
    <section className={`project-cabinet ${accentClass}`.trim()}>
      <div className="project-cabinet__header">
        <div>
          <div className="stat-label">{title}</div>
          {subtitle ? <div className="action-meta">{subtitle}</div> : null}
        </div>
        <span className="status-pill">Cabinet</span>
      </div>
      <div className="project-cabinet__grid">{children}</div>
    </section>
  );
}
