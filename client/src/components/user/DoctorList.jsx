import { useEffect, useState } from "react";
import { BadgeCheck, Clock, MapPin, Search, Stethoscope } from "lucide-react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { fmtMoney, initials, todayStr } from "../../utils";
import { EmptyState, PageHeader, SkeletonCards, StarRating } from "../common/UI";
import BookingModal from "./BookingModal";

export default function DoctorList() {
  const toast = useToast();
  const [filters, setFilters] = useState({
    search: "",
    specialization: "",
    city: "",
    date: "",
    sort: "rating",
    availableOnly: false,
    page: 1,
  });
  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [cities, setCities] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = { ...filters, limit: 9 };
        if (!params.date) delete params.date;
        if (!params.availableOnly) delete params.availableOnly;
        Object.keys(params).forEach((k) => params[k] === "" && delete params[k]);

        const { data } = await api.get("/user/getalldoctorsu", { params });
        if (cancelled) return;
        const payload = data.data;
        setDoctors(payload.doctors || []);
        setPagination(payload.pagination || { total: 0, page: 1, totalPages: 1 });
        setSpecializations(payload.specializations || []);
        setCities(payload.cities || []);
      } catch (e) {
        if (!cancelled) toast(errMsg(e), "danger");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, reload, toast]);

  const set = (name, value) => setFilters((f) => ({ ...f, [name]: value, page: name === "page" ? value : 1 }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cari Dokter"
        subtitle="Pilih spesialisasi, kota, dan tanggal untuk melihat jadwal dokter terverifikasi."
      />

      {/* Chip Spesialisasi */}
      {specializations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => set("specialization", "")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              filters.specialization === ""
                ? "bg-[#0F9D8A] border-[#0F9D8A] text-white"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#0F9D8A]"
            }`}
          >
            Semua Spesialisasi
          </button>
          {specializations.map((spec) => (
            <button
              key={spec}
              type="button"
              onClick={() => set("specialization", filters.specialization === spec ? "" : spec)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                filters.specialization === spec
                  ? "bg-[#0F9D8A] border-[#0F9D8A] text-white"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#0F9D8A]"
              }`}
            >
              {spec}
            </button>
          ))}
        </div>
      )}

      {/* Bar Filter */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Cari Nama / Spesialisasi</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={filters.search}
                onChange={(e) => set("search", e.target.value)}
                placeholder="Misal: Anita, Jantung, Bandung"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Kota</label>
            <select
              value={filters.city}
              onChange={(e) => set("city", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
            >
              <option value="">Semua Kota</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Tanggal</label>
            <input
              type="date"
              min={todayStr()}
              value={filters.date}
              onChange={(e) => set("date", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Urutkan</label>
            <select
              value={filters.sort}
              onChange={(e) => set("sort", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
            >
              <option value="rating">Rating Tertinggi</option>
              <option value="fees">Biaya Terendah</option>
              <option value="fees_desc">Biaya Tertinggi</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center justify-between gap-2 pb-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                disabled={!filters.date}
                checked={filters.availableOnly}
                onChange={(e) => set("availableOnly", e.target.checked)}
                className="rounded text-[#0F9D8A] focus:ring-[#0F9D8A]"
              />
              Ada slot
            </label>
            <button
              type="button"
              onClick={() =>
                setFilters({ search: "", specialization: "", city: "", date: "", sort: "rating", availableOnly: false, page: 1 })
              }
              className="text-xs font-semibold text-[#0F9D8A] hover:underline"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Daftar Dokter */}
      {loading ? (
        <SkeletonCards count={6} />
      ) : doctors.length === 0 ? (
        <EmptyState icon={Stethoscope} title="Dokter tidak ditemukan">
          Coba ubah kata kunci pencarian, kota, atau spesialisasi Anda.
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {doctors.map((d) => {
              const slotsToday = d.freeSlots !== undefined ? d.freeSlots : d.freeSlotsToday || 0;
              return (
                <div
                  key={d._id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col hover:shadow-lg transition"
                >
                  <div className="flex items-start gap-3.5 mb-3">
                    <span className="w-12 h-12 rounded-full bg-[#0F9D8A]/15 text-[#0F9D8A] font-extrabold text-sm grid place-items-center shrink-0">
                      {initials(d.fullName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-bold text-slate-900 dark:text-white truncate">Dr. {d.fullName}</h3>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F9D8A]/15 text-[#0F9D8A] text-[10px] font-bold">
                          <BadgeCheck className="w-3 h-3" /> Terverifikasi
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-semibold text-[#0F9D8A]">{d.specialization}</span>
                        <span className="text-slate-300">&bull;</span>
                        <StarRating value={d.ratingAvg} count={d.ratingCount} />
                      </div>
                    </div>
                  </div>

                  {d.bio && <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">{d.bio}</p>}

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 mb-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#0F9D8A]" />
                      <span>
                        {d.city || d.address} &middot; {d.experience} tahun pengalaman
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#0F9D8A]" />
                      <span>
                        Praktik {d.timings?.start} - {d.timings?.end} WIB
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">{fmtMoney(d.fees)}</div>
                      <div className={`text-[11px] font-semibold ${slotsToday > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`}>
                        {filters.date
                          ? slotsToday > 0
                            ? `${slotsToday} slot tersedia`
                            : "Penuh di tanggal ini"
                          : slotsToday > 0
                            ? `${slotsToday} slot tersedia hari ini`
                            : "Slot hari ini habis"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected(d)}
                      className="px-4 py-2 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] text-white text-xs font-bold transition cursor-pointer"
                    >
                      Buat Janji
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-3">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => set("page", pagination.page - 1)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <span className="text-xs text-slate-500">
                Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} dokter)
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => set("page", pagination.page + 1)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          )}
        </>
      )}

      {selected && (
        <BookingModal
          show
          doctor={selected}
          initialDate={filters.date}
          onHide={() => setSelected(null)}
          onBooked={() => setReload((n) => n + 1)}
        />
      )}
    </div>
  );
}
