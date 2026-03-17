import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import VendorDashboard from "./pages/VendorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminRequests from "./pages/AdminRequests";
import AdminUsers from "./pages/AdminUsers";
import AdminInventory from "./pages/AdminInventory";
import AdminLayout from "./pages/AdminLayout";
import UserLayout from "./pages/UserLayout";
import MainDashboard from "./pages/MainDashboard";
import "./App.css";

function App() {

  const getDefaultRoute = () => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!token) return "/login";

    switch (role) {
      case "ADMIN":
        return "/admin";
      case "USER":
        return "/user";   // ✅ FIXED
      case "VENDOR":
        return "/vendor";
      default:
        return "/login";
    }
  };

  const PrivateRoute = ({ children }) => {
    const token = localStorage.getItem("token");
    return token ? children : <Navigate to="/login" replace />;
  };

  const RoleRoute = ({ children, role }) => {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("role");

    if (!token) return <Navigate to="/login" replace />;

    if (role && userRole !== role) {
      return <Navigate to={getDefaultRoute()} replace />;
    }

    return children;
  };

  return (
    <BrowserRouter>
      <Routes>

        {/* Root Auto Redirect Based On Role */}
        <Route path="/" element={<Navigate to={getDefaultRoute()} replace />} />

        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Optional Main Dashboard */}
        <Route
          path="/main-dashboard"
          element={
            <PrivateRoute>
              <MainDashboard />
            </PrivateRoute>
          }
        />

        {/* ================= USER (NESTED WITH LAYOUT) ================= */}
        <Route
          path="/user"
          element={
            <RoleRoute role="USER">
              <UserLayout />
            </RoleRoute>
          }
        >
          <Route index element={<Dashboard />} />
        </Route>

        {/* ================= VENDOR ================= */}
        <Route
          path="/vendor"
          element={
            <RoleRoute role="VENDOR">
              <VendorDashboard />
            </RoleRoute>
          }
        />

        {/* ================= ADMIN ================= */}
        <Route
          path="/admin"
          element={
            <RoleRoute role="ADMIN">
              <AdminLayout />
            </RoleRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="requests" element={<AdminRequests />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="inventory" element={<AdminInventory />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to={getDefaultRoute()} replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;