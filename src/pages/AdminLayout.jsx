import { Link, useLocation, Outlet, useNavigate, Navigate } from "react-router-dom";
import "../App.css";
import NotificationBell from "../components/NotificationBell";

const AdminLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Role guard: only ADMIN can access
  const role = localStorage.getItem("role");
  if (role !== "ADMIN") {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/login");
  };

  const navLinks = [
    { to: "/admin", label: "Dashboard", icon: "📊", exact: true },
    { to: "/admin/requests", label: "Asset Requests", icon: "📋" },
    { to: "/admin/users", label: "User Management", icon: "👥" },
    { to: "/admin/inventory", label: "Inventory View", icon: "📦" },
  ];

  const isActive = (link) => {
    if (link.exact) return location.pathname === link.to;
    return location.pathname.startsWith(link.to);
  };

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-logo">
            <div className="sidebar-logomark">AT</div>
            <span className="sidebar-brand-name">AssetTrack Pro</span>
          </div>

          <p className="sidebar-label">Admin Menu</p>
          <nav className="sidebar-nav">


            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`nav-item ${isActive(link) ? "active" : ""}`}
              >
                <span className="nav-icon">{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="sidebar-avatar">A</div>
            <div className="sidebar-user-info">
              <p className="user-name">Administrator</p>
              <p className="user-role">Admin Account</p>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-logout">
            Sign Out
          </button>
        </div>
      </aside>

      {/* Nested Content */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;