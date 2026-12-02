import Link from "next/link";

import {
  ArrowLeft,
  ArrowRight,
  Sparkles
} from "lucide-react";

export default function ModulePlaceholder({
  title,
  category,
  description,
  features = [],
  icon: Icon
}) {
  return (
    <section className="module-placeholder">

      <Link
        href="/dashboard"
        className="module-back-link"
      >
        <ArrowLeft size={16} />
        Back to Dashboard
      </Link>

      <div className="module-placeholder-card">

        <div className="module-placeholder-icon">
          {Icon ? <Icon size={30} /> : <Sparkles size={30} />}
        </div>

        <span className="section-eyebrow">
          {category || "CAREERPILOT AI"}
        </span>

        <h1>{title}</h1>

        <p className="module-placeholder-description">
          {description}
        </p>

        <div className="module-status">
          <Sparkles size={17} />
          Feature implementation is coming next.
        </div>

        <div className="module-feature-list">

          <h3>Planned capabilities</h3>

          {features.map((feature, index) => (
            <div key={index} className="module-feature-item">
              <span className="module-feature-number">
                {index + 1}
              </span>

              <span>{feature}</span>
            </div>
          ))}

        </div>

        <Link
          href="/dashboard"
          className="profile-panel-button"
        >
          Return to Dashboard
          <ArrowRight size={16} />
        </Link>

      </div>

    </section>
  );
}