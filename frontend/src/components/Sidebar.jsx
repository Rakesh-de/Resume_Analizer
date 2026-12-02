"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  FileText,
  BriefcaseBusiness,
  Route,
  MessagesSquare,
  Bot,
  ChartNoAxesCombined,
  X,
  Sparkles
} from "lucide-react";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard
      }
    ]
  },
  {
    title: "CAREER TOOLS",
    items: [
      {
        label: "Resume Analyzer",
        href: "/dashboard/resume",
        icon: FileText
      },
      {
        label: "Job Matches",
        href: "/dashboard/jobs",
        icon: BriefcaseBusiness
      },
      {
        label: "Learning Roadmap",
        href: "/dashboard/roadmap",
        icon: Route
      },
      {
        label: "Mock AI Interview",
        href: "/dashboard/interview",
        icon: MessagesSquare
      }
    ]
  },
  {
    title: "AI & ANALYTICS",
    items: [
      {
        label: "Career Assistant",
        href: "/dashboard/assistant",
        icon: Bot
      },
      {
        label: "Progress Tracking",
        href: "/dashboard/progress",
        icon: ChartNoAxesCombined
      }
    ]
  }
];

export default function Sidebar({ isOpen, onClose }) {
  const pathname = usePathname();

  return (
    <aside
      className={`dashboard-sidebar ${isOpen ? "sidebar-open" : ""}`}
    >
      <div className="sidebar-header">

        <Link href="/dashboard" className="sidebar-brand">
          <span className="brand-icon">
            <Sparkles size={19} />
          </span>

          <span>
            CareerPilot <b>AI</b>
          </span>
        </Link>

        <button
          className="sidebar-close"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={20} />
        </button>

      </div>

      <div className="sidebar-navigation">

        {navigation.map((section) => (
          <div className="sidebar-section" key={section.title}>

            <p className="sidebar-section-title">
              {section.title}
            </p>

            {section.items.map((item) => {
              const Icon = item.icon;

              const isActive =
                pathname === item.href ||
                pathname.startsWith(item.href + "/");

              return (
                <Link
                  href={item.href}
                  key={item.href}
                  onClick={onClose}
                  className={`sidebar-link ${
                    isActive ? "active" : ""
                  }`}
                >
                  <Icon size={19} strokeWidth={1.8} />

                  <span>{item.label}</span>
                </Link>
              );
            })}

          </div>
        ))}

      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <div className="tip-icon">
            <Sparkles size={18} />
          </div>

          <h4>Career Tip</h4>

          <p>
            Consistent practice is the key to better
            interview performance.
          </p>
        </div>

        <p className="sidebar-version">
          CareerPilot AI · Student Workspace
        </p>
      </div>

    </aside>
  );
}