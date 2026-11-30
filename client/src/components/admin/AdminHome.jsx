import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, HeartPulse, Hourglass, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { STATUS_LABEL } from "../../utils";
import { PageHeader, SkeletonCards } from "../common/UI";

const STATUS_COLORS = {
  completed: "#0F9D8A",
  approved: "#16a34a",
  pending: "#f59e0b",
  cancelled: "#64748b",
  rejected: "#dc2626",
};

export default function AdminHome() {
  const toast = useToast();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get("/admin/stats")
      .then((res) => setStats(res.data.data))
      .catch((e) => toast(errMsg(e), "danger"));
  }, [toast]);

  if (!stats) return <SkeletonCards count={4} />;

  const cards = [
    { label: "Total Pasien", value: stats.users, icon: Users, to: "/admin/users" },
    { label: "Dokter Terverifikasi", value: stats.approvedDoctors, icon: HeartPulse, to: "/admin/doctors" },
    { label: "Menunggu Verifikasi", value: stats.pendingDoctors, icon: Hourglass, to: "/admin/doctors", highlight: stats.pendingDoctors > 0 },
    { label: "Total Janji Temu", value: stats.appointments, icon: CalendarDays, to: "/admin/appointments" },
  ];

  const statusData = Object.keys(STATUS_COLORS).map((key) => ({
    key,
    name: STATUS_LABEL[key] || key,
    value: stats.appointmentsByStatus?.[key] || 0,
    color: STATUS_COLORS[key],
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Statistik Platform" subtitle="Ringkasan operasional MediConnect dalam 30 hari terakhir." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              to={c.to}
              key={c.label}
              className={`rounded-2xl p-5 border flex items-center gap-4 transition hover:shadow-md ${
                c.highlight
                  ? "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
              }`}
            >
              <span className="w-12 h-12 rounded-2xl bg-[#0F9D8A]/15 text-[#0F9D8A] grid place-items-center shrink-0">
                <Icon className="w-6 h-6" />
              </span>
              <div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{c.value}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{c.label}</div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Grafik Garis 30 Hari */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <h3 className="font-bold text-base mb-4">Tren Janji Temu Per Hari (30 Hari Terakhir)</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={stats.appointmentsPerDay || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" name="Janji Temu" stroke="#0F9D8A" strokeWidth={2.5} dot={{ r: 2.5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Grafik Donat Distribusi Status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-bold text-base mb-4">Distribusi Status Janji Temu</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {statusData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Grafik Batang Spesialisasi Terpopuler */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-bold text-base mb-4">Spesialisasi Terpopuler</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.topSpecializations || []} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="specialization" width={115} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Jumlah" fill="#0F9D8A" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
