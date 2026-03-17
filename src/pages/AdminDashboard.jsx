import { useState, useEffect } from "react";
import axios from "../api/axios";
import { useNavigate, Link } from "react-router-dom";
import "../App.css";

const AdminDashboard = () => {
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalRequests: 0,
        pendingRequests: 0
    });
    const [recentRequests, setRecentRequests] = useState([]);
    const [recentUsers, setRecentUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [actionLoading, setActionLoading] = useState(null);
    const [userActionLoading, setUserActionLoading] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const role = localStorage.getItem("role");
        if (role !== "ADMIN") {
            navigate("/login");
            return;
        }
        fetchDashboardData();
    }, [navigate]);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const [statsRes, requestsRes, usersRes] = await Promise.all([
                axios.get("/admin/stats"),
                axios.get("/admin/requests?size=5"),
                axios.get("/admin/users?size=5")
            ]);
            setStats(statsRes.data);

            const reqData = requestsRes.data.content || requestsRes.data;
            setRecentRequests(Array.isArray(reqData) ? reqData : []);

            const userData = usersRes.data.content || usersRes.data;
            setRecentUsers(Array.isArray(userData) ? userData : []);
        } catch (err) {
            showToast("Failed to load dashboard data.", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStatus = async (requestId, status) => {
        setActionLoading(requestId);
        try {
            await axios.put(`/admin/requests/${requestId}/status`, { status });
            showToast(`Request updated to ${status.replace(/_/g, ' ')}`, "success");
            fetchDashboardData();
        } catch (err) {
            showToast("Failed to update request.", "error");
        } finally {
            setActionLoading(null);
        }
    };

    const handleToggleUserStatus = async (user) => {
        const newStatus = !user.enabled;
        setUserActionLoading(user.id);
        try {
            await axios.put(`/admin/users/${user.id}/enable`, { enabled: newStatus });
            showToast(`User ${user.name} ${newStatus ? 'enabled' : 'disabled'}`, "success");
            fetchDashboardData();
        } catch (err) {
            showToast("Failed to update user status.", "error");
        } finally {
            setUserActionLoading(null);
        }
    };

    const showToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    return (
        <div className="admin-dashboard-page">
            <header className="top-header">
                <div className="header-left">
                    <h2>Admin Dashboard</h2>
                    <p className="header-breadcrumb">Control Center → Overview</p>
                </div>
                <div className="header-right">
                    <button
                        onClick={fetchDashboardData}
                        disabled={loading}
                        style={{ padding: "7px 14px", background: "var(--slate-100)", border: "1px solid var(--slate-200)", borderRadius: "8px", fontSize: "13px", fontWeight: 600, cursor: "pointer", color: "var(--slate-700)" }}
                    >
                        🔄 Refresh
                    </button>
                    <span className="header-username">Administrator</span>
                    <div className="header-avatar">A</div>
                </div>
            </header>

            <div className="page-body">
                {/* Stats Grid */}
                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-icon blue">👥</div>
                        <div className="stat-info">
                            <p className="stat-label">Total Users</p>
                            <p className="stat-value">{stats.totalUsers}</p>
                            <p className="stat-sub">Registered accounts</p>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon amber">📋</div>
                        <div className="stat-info">
                            <p className="stat-label">Total Requests</p>
                            <p className="stat-value">{stats.totalRequests}</p>
                            <p className="stat-sub">Across all time</p>
                        </div>
                    </div>
                    <div className="stat-card" style={{ border: stats.pendingRequests > 0 ? "1px solid var(--warning)" : "1px solid var(--slate-200)" }}>
                        <div className="stat-icon amber" style={{ background: stats.pendingRequests > 0 ? "var(--warning-bg)" : "" }}>⏳</div>
                        <div className="stat-info">
                            <p className="stat-label">Pending Reviews</p>
                            <p className="stat-value" style={{ color: stats.pendingRequests > 0 ? "var(--warning)" : "" }}>{stats.pendingRequests}</p>
                            <p className="stat-sub">Needs attention</p>
                        </div>
                    </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "24px", marginBottom: "32px" }}>
                    {/* Recent Requests Table */}
                    <div className="card" style={{ marginBottom: 0 }}>
                        <div className="card-header">
                            <h3>Recent Asset Requests</h3>
                            <Link to="/admin/requests" className="btn-sm btn-outline-primary">All Requests →</Link>
                        </div>
                        <div className="table-container">
                            {loading ? (
                                <div className="loading-wrap"><div className="spinner" /></div>
                            ) : recentRequests.length === 0 ? (
                                <div className="empty-state"><p>No recent requests.</p></div>
                            ) : (
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Asset</th>
                                            <th>Requester</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentRequests.map((req) => (
                                            <tr key={req.id}>
                                                <td>
                                                    <div style={{ fontWeight: 600, fontSize: "13.5px" }}>{req.item?.name || "Asset"}</div>
                                                    <div style={{ fontSize: "11px", color: "var(--slate-400)" }}>₹{Number(req.item?.price || 0).toLocaleString()}</div>
                                                </td>
                                                <td>
                                                    <div style={{ fontWeight: 500, fontSize: "13px" }}>{req.requester?.name}</div>
                                                </td>
                                                <td>
                                                    <span className={`badge ${req.status === "APPROVED_BY_ADMIN" ? "badge-success" :
                                                            req.status === "REJECTED" ? "badge-danger" :
                                                                req.status === "APPROVED" ? "badge-info" : "badge-warning"
                                                        }`} style={{ fontSize: "10px" }}>
                                                        {req.status === "APPROVED_BY_ADMIN" ? "✓ APPROVED" :
                                                            req.status === "APPROVED" ? "⏳ SUP. APP" : req.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    {(req.status === "PENDING" || req.status === "APPROVED") ? (
                                                        <button
                                                            disabled={actionLoading === req.id}
                                                            onClick={() => handleUpdateStatus(req.id, "APPROVED_BY_ADMIN")}
                                                            className="btn-sm btn-success"
                                                            style={{ padding: "4px 8px", fontSize: "11px" }}
                                                        >
                                                            {actionLoading === req.id ? "..." : "✓"}
                                                        </button>
                                                    ) : <span style={{ color: "var(--slate-300)" }}>—</span>}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>

                    {/* Recent Users / Quick Management */}
                    <div className="card" style={{ marginBottom: 0 }}>
                        <div className="card-header">
                            <h3>Quick User Control</h3>
                            <Link to="/admin/users" className="btn-sm btn-outline-primary">All Users →</Link>
                        </div>
                        <div className="table-container">
                            {loading ? (
                                <div className="loading-wrap"><div className="spinner" /></div>
                            ) : (
                                <table>
                                    <thead>
                                        <tr>
                                            <th>User</th>
                                            <th>Role</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentUsers.map((user) => (
                                            <tr key={user.id}>
                                                <td>
                                                    <div style={{ fontWeight: 600, fontSize: "13px" }}>{user.name}</div>
                                                    <div style={{ fontSize: "11px", color: "var(--slate-400)" }}>{user.email?.split('@')[0]}...</div>
                                                </td>
                                                <td>
                                                    <span style={{ fontSize: "11px", fontWeight: 700, opacity: 0.7 }}>{user.role}</span>
                                                </td>
                                                <td>
                                                    <button
                                                        disabled={userActionLoading === user.id}
                                                        onClick={() => handleToggleUserStatus(user)}
                                                        className={`btn-sm ${user.enabled ? 'btn-danger' : 'btn-success'}`}
                                                        style={{ padding: "4px 10px", fontSize: "10px", minWidth: "65px" }}
                                                    >
                                                        {userActionLoading === user.id ? "..." : user.enabled ? "Disable" : "Enable"}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom Action Cards */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                    <div className="card" style={{ padding: "24px", position: "relative", overflow: "hidden" }}>
                        <div style={{ position: "absolute", top: "-10px", right: "-10px", fontSize: "60px", opacity: 0.05 }}>👥</div>
                        <h4 style={{ marginBottom: "8px", fontSize: "18px" }}>User Management</h4>
                        <p style={{ fontSize: "13.5px", color: "var(--slate-500)", marginBottom: "20px", lineHeight: "1.5" }}>
                            Access the full directory of users. Enable or disable accounts, verify registrations, and manage system access levels.
                        </p>
                        <button className="btn-sm btn-outline-primary" onClick={() => navigate("/admin/users")} style={{ padding: "10px 18px" }}>
                            Go to Users Panel →
                        </button>
                    </div>
                    <div className="card" style={{ padding: "24px", position: "relative", overflow: "hidden" }}>
                        <div style={{ position: "absolute", top: "-10px", right: "-10px", fontSize: "60px", opacity: 0.05 }}>📦</div>
                        <h4 style={{ marginBottom: "8px", fontSize: "18px" }}>Inventory View</h4>
                        <p style={{ fontSize: "13.5px", color: "var(--slate-500)", marginBottom: "20px", lineHeight: "1.5" }}>
                            Browse the entire product catalog across all vendors. Monitor stock quantities and track asset pricing globally.
                        </p>
                        <button className="btn-sm btn-outline-primary" onClick={() => navigate("/admin/inventory")} style={{ padding: "10px 18px" }}>
                            Browse Inventory →
                        </button>
                    </div>
                </div>
            </div>

            {toast && (
                <div className="toast-overlay">
                    <div className={`toast ${toast.type}`}>
                        {toast.type === "success" ? "✅" : "❌"} {toast.message}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;