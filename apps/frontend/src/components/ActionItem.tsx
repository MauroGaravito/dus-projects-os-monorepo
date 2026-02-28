interface ActionItemProps {
  title: string;
  meta?: string;
  status?: "info" | "success" | "warning" | "danger";
  action?: string;
}

export function ActionItem({ title, meta, status = "info", action }: ActionItemProps) {
  return (
    <div className={`action-item action-item--${status}`}>
      <div className="action-title">{title}</div>
      {meta ? <div className="action-meta">{meta}</div> : null}
      {action ? <div className="action-meta">{action}</div> : null}
    </div>
  );
}
