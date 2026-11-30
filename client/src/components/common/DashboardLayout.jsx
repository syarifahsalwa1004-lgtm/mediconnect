import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  CalendarCheck,
  CalendarDays,
  FilePlus2,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { initials } from "../../utils";

const NAV = {
  user: [
    { to: "/user", label: "Beranda", icon: LayoutDashboard, end: true },
    { to: "/user/doctors", label: "Cari Dokter", icon: Search },
    { to: "/user/appointments", label: "Janji Temu", icon: CalendarCheck },
    { to: "/user/apply-doctor", label: "Daftar Dokter", icon: FilePlus2 },
  ],
  doctor: [
    { to: "/doctor", label: "Ringkasan & Antrean", icon: Activity, end: true },
    { to: "/doctor/appointments", label: "Janji Temu", icon: CalendarDays },
    { to: "/doctor/profile", label: "Profil Saya", icon: UserCog },
  ],
  admin: [
    { to: "/admin", label: "Statistik", icon: LayoutDashboard, end: true },
    { to: "/admin/doctors", label: "Verifikasi Dokter", icon: HeartPulse },
    { to: "/admin/users", label: "Pengguna", icon: Users },
    { to: "/admin/appointments", label: "Janji Temu", icon: CalendarDays },
  ],
};

const ROLE_LABEL = { user: "Pasien", doctor: "Dokter", admin: "Administrator" };

export default function DashboardLayout({ role }) {
  const { user, logout, refresh } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(refresh, 30000);
    return () => clearInterval(id);
  }, [refresh]);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const unread = user.notification?.length || 0;
  const links = [...NAV[role], { to: `/${role}/notifications`, label: "Notifikasi", icon: Bell, badge: unread }];

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 bg-[#0b2b3a] text-slate-300 flex flex-col p-4 transition-transform duration-200 ${
          menuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between px-2 pb-6">
          <div className="flex items-center gap-2.5 font-extrabold text-lg text-white">
            <span className="w-8 h-8 rounded-xl bg-[#0F9D8A] text-white grid place-items-center">
              <Plus className="w-4 h-4 stroke-[2.75]" />
            </span>
            MediConnect
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="md:hidden p-1 text-slate-300 hover:text-white"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 flex flex-col gap-1">
          {links.map((l) => {
            const Icon = l.icon;
            return (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "bg-[#0F9D8A] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1">{l.label}</span>
                {l.badge > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-500 text-white">
                    {l.badge > 99 ? "99+" : l.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-200 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 px-4 sm:px-7 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            aria-label="Buka menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="ml-auto flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={toggle}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Ubah mode gelap"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigate(`/${role}/notifications`)}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Notifikasi"
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold grid place-items-center">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
              <span className="w-9 h-9 rounded-full bg-[#0F9D8A]/15 text-[#0F9D8A] font-bold text-xs grid place-items-center">
                {initials(user.fullName)}
              </span>
              <div className="hidden sm:block leading-tight">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {role === "doctor" ? `Dr. ${user.fullName}` : user.fullName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{ROLE_LABEL[role]}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
