import ModulePlaceholder from
  "../../../components/ModulePlaceholder";

import { ChartNoAxesCombined } from "lucide-react";

export default function ProgressPage() {
  return (
    <ModulePlaceholder
      title="Career Progress & Analytics"
      category="PERFORMANCE TRACKING"
      icon={ChartNoAxesCombined}
      description="Track your learning progress, resume improvements, interview performance and career preparation activities."
      features={[
        "Career readiness estimate",
        "Learning completion tracking",
        "Mock interview performance",
        "Skill development statistics",
        "Personalized improvement suggestions"
      ]}
    />
  );
}