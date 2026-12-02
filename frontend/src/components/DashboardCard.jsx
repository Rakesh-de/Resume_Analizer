import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function DashboardCard({
  title,
  value,
  description,
  icon: Icon,
  color = "purple",
  href
}) {
  const content = (
    <>
      <div className="dashboard-card-top">

        <div className={`dashboard-card-icon ${color}`}>
          {Icon && <Icon size={21} />}
        </div>

        {href && (
          <ArrowUpRight
            size={19}
            className="dashboard-card-arrow"
          />
        )}

      </div>

      <div className="dashboard-card-content">
        <p>{title}</p>
        <h3>{value}</h3>
        <span>{description}</span>
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className="dashboard-stat-card">
        {content}
      </Link>
    );
  }

  return (
    <div className="dashboard-stat-card">
      {content}
    </div>
  );
}