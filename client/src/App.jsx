import { Link, Navigate, Route, Routes } from "react-router-dom";

import Home from "./components/common/Home";
import Login from "./components/common/Login";
import Register from "./components/common/Register";
import Notification from "./components/common/Notification";
import ProtectedRoute from "./components/common/ProtectedRoute";
import DashboardLayout from "./components/common/DashboardLayout";

import UserDashboard from "./components/user/UserDashboard";
import DoctorList from "./components/user/DoctorList";
import UserAppointments from "./components/user/UserAppointments";
import ApplyDoctor from "./components/user/ApplyDoctor";

import DoctorDashboard from "./components/doctor/DoctorDashboard";
import DoctorAppointments from "./components/doctor/DoctorAppointments";
import DoctorProfile from "./components/doctor/DoctorProfile";

import AdminHome from "./components/admin/AdminHome";
import AdminDoctors from "./components/admin/AdminDoctors";
import AdminUsers from "./components/admin/AdminUsers";
import AdminAppointments from "./components/admin/AdminAppointments";

function NotFound() {
  return (
    <div className="min-h-screen grid place-items-center bg-slate-50 dark:bg-slate-950 text-center p-6">
      <div>
        <h1 className="text-6xl font-extrabold text-[#0F9D8A]">404</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 mb-5">Halaman tidak ditemukan.</p>
        <Link to="/" className="px-5 py-2.5 rounded-xl bg-[#0F9D8A] text-white font-semibold">
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Pasien */}
      <Route element={<ProtectedRoute roles={["user"]} />}>
        <Route path="/user" element={<DashboardLayout role="user" />}>
          <Route index element={<UserDashboard />} />
          <Route path="doctors" element={<DoctorList />} />
          <Route path="appointments" element={<UserAppointments />} />
          <Route path="apply-doctor" element={<ApplyDoctor />} />
          <Route path="notifications" element={<Notification />} />
        </Route>
      </Route>

      {/* Dokter */}
      <Route element={<ProtectedRoute roles={["doctor"]} />}>
        <Route path="/doctor" element={<DashboardLayout role="doctor" />}>
          <Route index element={<DoctorDashboard />} />
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="profile" element={<DoctorProfile />} />
          <Route path="notifications" element={<Notification />} />
        </Route>
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute roles={["admin"]} />}>
        <Route path="/admin" element={<DashboardLayout role="admin" />}>
          <Route index element={<AdminHome />} />
          <Route path="doctors" element={<AdminDoctors />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="notifications" element={<Notification />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
