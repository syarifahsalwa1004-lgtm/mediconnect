import { Navigate, Outlet, useLocation } from "react-router-dom";
import { homePathFor, roleOf, useAuth } from "../../context/AuthContext";
import { Loader } from "./UI";

// Blocks pages for logged-out visitors and for unauthorized roles
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 dark:bg-slate-950">
        <Loader label="Memeriksa sesi Anda..." />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(roleOf(user))) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}
