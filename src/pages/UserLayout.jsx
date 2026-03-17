import { Outlet, Navigate } from "react-router-dom";
import "../App.css";

const UserLayout = () => {
  const role = localStorage.getItem("role");

  if (role !== "USER") {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="dashboard-layout">
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default UserLayout;