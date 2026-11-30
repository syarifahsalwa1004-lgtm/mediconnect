import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { fmtDateTime } from "../../utils";
import { EmptyState, PageHeader, SkeletonTable } from "../common/UI";

export default function AdminUsers() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    api
      .get("/admin/users")
      .then((res) => setUsers(res.data.data || []))
      .catch((e) => toast(errMsg(e), "danger"))
      .finally(() => setLoading(false));
  }, [toast]);

  const shown = users.filter((u) => `${u.fullName} ${u.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5">
      <PageHeader title="Daftar Pengguna" subtitle="Seluruh akun pasien, dokter, dan admin yang terdaftar.">
        <input
          className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
          placeholder="Cari nama atau email..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </PageHeader>

      {loading ? (
        <SkeletonTable />
      ) : shown.length === 0 ? (
        <EmptyState icon={Users} title="Pengguna tidak ditemukan" />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Nama</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Telepon</th>
                  <th className="px-4 py-3.5">Peran</th>
                  <th className="px-4 py-3.5">Bergabung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {shown.map((u) => {
                  const role = u.type === "admin" ? "Admin" : u.isdoctor ? "Dokter" : "Pasien";
                  const badgeCls =
                    u.type === "admin"
                      ? "bg-[#0F9D8A]/15 text-[#0F9D8A]"
                      : u.isdoctor
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                        : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3.5 font-semibold">{u.fullName}</td>
                      <td className="px-4 py-3.5">{u.email}</td>
                      <td className="px-4 py-3.5">{u.phone}</td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeCls}`}>{role}</span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">{fmtDateTime(u.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
