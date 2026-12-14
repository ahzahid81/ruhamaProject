import { Link, Outlet, useLocation } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import logo from "../assets/logo.png";
import { useSettings } from "../services/resources";
import useActiveSession from "../hooks/useActiveSession";
import { getActiveSession, setActiveSession } from "../services/session";
import {
  LayoutDashboard,
  FileText,
  Users,
  GraduationCap,
  Wallet,
  IdCard,
  Settings,
  Shield,
  Bell,
  Search,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User,
  BookOpen,
  BarChart3,
  CheckSquare,
  ClipboardList,
  Database,
  Receipt,
  UserCheck,
  BadgePercent,
  Landmark,
  CalendarDays,
  Image as ImageIcon,
  Scroll,
  ScanLine,
} from "lucide-react";

const navGroups = [
  {
    label: "Main",
    items: [
      { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard, roles: ["admin", "teacher", "account-manager"] },
      { name: "Create Report", path: "/create-report", icon: FileText, roles: ["admin", "teacher", "account-manager"] },
      { name: "Class Reports", path: "/class-report", icon: BookOpen, roles: ["admin", "teacher", "account-manager"] },
      { name: "Hifz Report", path: "/hifz-report", icon: Scroll, roles: ["admin", "teacher"] },
      { name: "Hifz Progress", path: "/hifz-progress", icon: UserCheck, roles: ["admin", "teacher"] },
    ],
  },
  {
    label: "Students",
    roles: ["admin", "account-manager"],
    items: [
      { name: "All Students", path: "/students", icon: Users, roles: ["admin", "account-manager"] },
      { name: "New Admission", path: "/student-admission", icon: GraduationCap, roles: ["admin", "account-manager"] },
    ],
  },
  {
    label: "Attendance",
    roles: ["admin", "teacher", "account-manager"],
    items: [
      { name: "Daily Attendance", path: "/attendance/daily", icon: CheckSquare, roles: ["admin", "teacher", "account-manager"] },
      { name: "Attendance Report", path: "/attendance/report", icon: ClipboardList, roles: ["admin", "account-manager"] },
      { name: "Manage Attendance", path: "/attendance/manage", icon: Database, roles: ["admin"] },
    ],
  },
  {
    label: "Finance",
    roles: ["admin", "account-manager"],
    items: [
      { name: "Collect Payment", path: "/collect-payment", icon: Wallet, roles: ["admin", "account-manager"] },
      { name: "School Statement", path: "/statement", icon: Landmark, roles: ["admin", "account-manager"] },
      { name: "Discount Management", path: "/discounts", icon: BadgePercent, roles: ["admin"] },
      { name: "Payment History", path: "/payment-history", icon: Receipt, roles: ["admin", "account-manager"] },
      { name: "Fee Settings", path: "/fees/settings", icon: Settings, roles: ["admin"] },
      { name: "Student-wise Fees", path: "/fees/student-wise", icon: UserCheck, roles: ["admin"] },
    ],
  },
  {
    label: "Examination",
    roles: ["admin", "account-manager", "teacher"],
    items: [
      { name: "Admit Card", path: "/exam/admit-card", icon: IdCard, roles: ["admin", "account-manager", "teacher"] },
      { name: "Exam Attendance", path: "/exam/attendance", icon: ScanLine, roles: ["admin", "account-manager", "teacher"] },
      { name: "Marks Entry", path: "/exam/marks-entry", icon: BookOpen, roles: ["admin", "account-manager", "teacher"] },
      { name: "Exam Results", path: "/exam/results", icon: BarChart3, roles: ["admin", "account-manager", "teacher"] },
      { name: "Combine Exam", path: "/exam/combined/new", icon: Scroll, roles: ["admin"] },
      { name: "Exam Management", path: "/exam/management", icon: FileText, roles: ["admin"] },
    ],
  },
  {
    label: "Administration",
    roles: ["admin"],
    items: [
      { name: "Admin Panel", path: "/admin", icon: Shield, roles: ["admin"] },
      { name: "Teachers", path: "/teachers", icon: User, roles: ["admin"] },
      { name: "Events", path: "/admin/events", icon: CalendarDays, roles: ["admin"] },
      { name: "Gallery", path: "/admin/gallery", icon: ImageIcon, roles: ["admin"] },
      { name: "System Settings", path: "/admin/settings", icon: Settings, roles: ["admin"] },
    ],
  },
];

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});
  const location = useLocation();
  const searchRef = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const teacher = JSON.parse(localStorage.getItem("teacher"));

  const settingsQuery = useSettings();
  const activeSession = useActiveSession();
  const sessions = settingsQuery.data?.academicSessions || [];
  const selectedSession =
    activeSession || settingsQuery.data?.currentSession || "";

  useEffect(() => {
    if (!getActiveSession() && settingsQuery.data?.currentSession) {
      setActiveSession(settingsQuery.data.currentSession, { invalidate: false });
    }
  }, [settingsQuery.data?.currentSession]);

  const handleSessionChange = (event) => {
    setActiveSession(event.target.value);
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  const filteredGroups = navGroups
    .map((group) => {
      const filteredItems = group.items.filter((item) =>
        item.roles.includes(teacher?.role)
      );
      if (!group.roles) {
        return { ...group, items: filteredItems };
      }
      if (group.roles.includes(teacher?.role) && filteredItems.length > 0) {
        return { ...group, items: filteredItems };
      }
      return null;
    })
    .filter(Boolean);

  useEffect(() => {
    const defaultExpanded = {};
    filteredGroups.forEach((group) => {
      const isActive = group.items.some((item) => location.pathname === item.path);
      if (isActive) defaultExpanded[group.label] = true;
    });
    setExpandedGroups((prev) => ({ ...prev, ...defaultExpanded }));
  }, []);

  const toggleGroup = (label) => {
    setExpandedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const getBreadcrumbs = () => {
    const parts = location.pathname.split("/").filter(Boolean);
    return parts;
  };

  const pageTitle = () => {
    for (const group of filteredGroups) {
      for (const item of group.items) {
        if (location.pathname === item.path) return item.name;
      }
    }
    return "Dashboard";
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
        <img src={logo} alt="Ruhama" className="w-10 h-10 object-contain" />
        <div>
          <h1 className="text-xl font-bold text-gray-900 leading-tight">Ruhama</h1>
          <p className="text-xs text-gray-400 font-medium">School Management</p>
        </div>
      </div>

      {/* Session selector */}
      <div className="px-4 pt-4">
        <label
          htmlFor="active-session"
          className="block text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1.5"
        >
          Academic Session
        </label>
        <div className="relative">
          <select
            id="active-session"
            value={selectedSession}
            onChange={handleSessionChange}
            className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 pr-8 text-sm font-semibold text-gray-800 outline-none transition-colors focus:border-indigo-300 focus:bg-white"
          >
            {selectedSession && !sessions.includes(selectedSession) && (
              <option value={selectedSession}>{selectedSession}</option>
            )}
            {sessions.map((session) => (
              <option key={session} value={session}>
                {session}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {filteredGroups.map((group) => (
          <div key={group.label}>
            <button
              onClick={() => toggleGroup(group.label)}
              className="flex items-center justify-between w-full px-2 py-1.5 text-xs font-semibold uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors"
            >
              {group.label}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  expandedGroups[group.label] ? "rotate-180" : ""
                }`}
              />
            </button>
            <div
              className={`mt-1 space-y-0.5 overflow-hidden transition-all duration-300 ${
                expandedGroups[group.label] === false ? "max-h-0 opacity-0" : "max-h-96 opacity-100"
              }`}
            >
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`group flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-indigo-50 to-blue-50 text-indigo-700 shadow-sm border border-indigo-100"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    <Icon
                      className={`w-4.5 h-4.5 flex-shrink-0 transition-colors ${
                        isActive ? "text-indigo-600" : "text-gray-400 group-hover:text-gray-600"
                      }`}
                      strokeWidth={1.8}
                    />
                    <span>{item.name}</span>
                    {isActive && <div className="ml-auto w-1.5 h-6 rounded-full bg-indigo-600" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-gray-50">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0">
            {teacher?.name?.charAt(0)?.toUpperCase() || "T"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{teacher?.name}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider ${
                  teacher?.role === "admin"
                    ? "bg-purple-100 text-purple-700"
                    : teacher?.role === "account-manager"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-blue-100 text-blue-700"
                }`}
              >
                {teacher?.role}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200 z-30 flex-col">
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <div className="md:ml-64 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-gray-200">
          <div className="flex items-center justify-between px-4 md:px-6 py-3">
            <div className="flex items-center gap-3">
              <button
                className="md:hidden p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span className="text-gray-400">Pages</span>
                  {getBreadcrumbs().map((crumb, i) => (
                    <span key={crumb} className="flex items-center gap-2">
                      <span>/</span>
                      <span className={i === getBreadcrumbs().length - 1 ? "text-gray-700 font-medium" : ""}>
                        {crumb.charAt(0).toUpperCase() + crumb.slice(1).replace(/-/g, " ")}
                      </span>
                    </span>
                  ))}
                </div>
                <h1 className="text-lg font-bold text-gray-900 -mt-0.5">{pageTitle()}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Search */}
              <div className="hidden sm:block relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-48 lg:w-64 pl-9 pr-4 py-2 bg-gray-100 border border-transparent focus:border-gray-300 rounded-xl text-sm text-gray-700 placeholder-gray-400 outline-none transition-all"
                />
              </div>
              <button
                className="sm:hidden p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Notifications */}
              <button className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
              </button>

              {/* Profile */}
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-gray-200">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                  {teacher?.name?.charAt(0)?.toUpperCase() || "T"}
                </div>
                <div className="hidden lg:block">
                  <p className="text-sm font-semibold text-gray-900 leading-tight">{teacher?.name}</p>
                  <p className="text-[11px] text-gray-400">{teacher?.email}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile search expand */}
          {searchOpen && (
            <div className="sm:hidden px-4 pb-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full pl-9 pr-4 py-2.5 bg-gray-100 rounded-xl text-sm text-gray-700 placeholder-gray-400 outline-none"
                  autoFocus
                />
              </div>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div key={selectedSession}>
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 bg-white shadow-2xl flex flex-col">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 z-10 p-2 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MainLayout;
