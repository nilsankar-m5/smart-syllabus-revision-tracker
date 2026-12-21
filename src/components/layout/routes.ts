import { BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, CircleHelp, Database, FileText, House, Upload } from "lucide-react";

export const navigation = [
  { path: "/", label: "Home", icon: House },
  { path: "/subjects", label: "My Subjects", icon: BookOpen },
  { path: "/practice", label: "Practice Studio", icon: FileText },
  { path: "/revision", label: "Revision Planner", icon: CalendarDays },
  { path: "/analytics", label: "Learning Analytics", icon: ChartNoAxesColumnIncreasing },
  { path: "/data-management", label: "Data Management", icon: Database },
  { path: "/user-guide", label: "User Guide", icon: CircleHelp },
];

export const moduleRoutes = [
  ...navigation.slice(1),
  { path: "/upload", label: "Upload Documents", icon: Upload },
];
