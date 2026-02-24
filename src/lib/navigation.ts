import {
  LayoutDashboard,
  Activity,
  Ruler,
  Sparkles,
  UtensilsCrossed,
  GraduationCap,
  UserCircle,
  Users,
  Layers,
  FileText,
  Bell,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const mainNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "HEC", href: "/trackers/hec", icon: Activity },
  { label: "Measurements", href: "/trackers/measurements", icon: Ruler },
  { label: "Vitality", href: "/trackers/vitality", icon: Sparkles },
  { label: "Meals", href: "/trackers/meals", icon: UtensilsCrossed },
  { label: "Course", href: "/course", icon: GraduationCap },
  { label: "Profile", href: "/profile", icon: UserCircle },
];

export const adminNavItems: NavItem[] = [
  { label: "Users", href: "/admin/users", icon: Users, adminOnly: true },
  { label: "Cohorts", href: "/admin/cohorts", icon: Layers, adminOnly: true },
  { label: "Content", href: "/admin/content", icon: FileText, adminOnly: true },
  { label: "Alerts", href: "/admin/alerts", icon: Bell, adminOnly: true },
];

export const sidebarNavGroups: NavGroup[] = [
  {
    label: "Main",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Trackers",
    items: [
      { label: "HEC", href: "/trackers/hec", icon: Activity },
      { label: "Measurements", href: "/trackers/measurements", icon: Ruler },
      { label: "Vitality", href: "/trackers/vitality", icon: Sparkles },
      { label: "Meals", href: "/trackers/meals", icon: UtensilsCrossed },
    ],
  },
  {
    label: "Learning",
    items: [
      { label: "Course", href: "/course", icon: GraduationCap },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Profile", href: "/profile", icon: UserCircle },
    ],
  },
];

export const adminNavGroup: NavGroup = {
  label: "Admin",
  items: adminNavItems,
};

/** Bottom tab items for mobile -- subset of the main nav for quick access */
export const mobileTabItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "HEC", href: "/trackers/hec", icon: Activity },
  { label: "Meals", href: "/trackers/meals", icon: UtensilsCrossed },
  { label: "Course", href: "/course", icon: GraduationCap },
  { label: "Profile", href: "/profile", icon: UserCircle },
];
