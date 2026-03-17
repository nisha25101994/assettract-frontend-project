import { useState, useEffect } from "react";
import axios from "../api/axios";
import { useNavigate } from "react-router-dom";
import "../App.css";

const AdminUsers = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [actionLoading, setActionLoading] = useState(null);
    const [search, setSearch] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        const role = localStorage.getItem("role");
        if (role !== "ADMIN") {
            navigate("/login");
            return;
        }
        fetchUsers();
    }, [navigate]);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await axios.get("/admin/users?size=100");
            const data = res.data.content || res.data;
            setUsers(Array.isArray(data) ? data : []);
        } catch (err) {
            showToast("Failed to load users.", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = async (user) => {
        const newStatus = !user.enabled;
        setActionLoading(user.id);
        try {
            await axios.put(`/admin/users/${user.id}/enable`, { enabled: newStatus });
            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, enabled: newStatus } : u));
            showToast(`User ${user.name} has been ${newStatus ? 'enabled' : 'disabled'}.`, "success");
        } catch (err) {
            showToast("Failed to update user status.", "error");
        } finally {
            setActionLoading(null);
        }
    };

    const showToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const filteredUsers = users.filter(u =>
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.role?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="admin-page">
            <header className="top-header">
                <div className="header-left">
                    <h2>User Management</h2>
                    <p className="header-breadcrumb">Admin Panel → Users</p>
                </div>
                <div className="header-right">
                    <button onClick={fetchUsers} disabled={loading} className="btn-sm" style={{ background: "var(--slate-100)", border: "1px solid var(--slate-200)", borderRadius: "8px" }}>
                        🔄 Refresh
                    </button>
                    <span className="header-username">Administrator</span>
                    <div className="header-avatar">A</div>
                </div>
            </header>

            <div className="page-body">
                <div style={{ marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <input
                        type="text"
                        placeholder="🔍 Search users by name, email or role..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{
                            padding: "10px 16px",
                            border: "1.5px solid var(--slate-200)",
                            borderRadius: "10px",
                            width: "100%",
                            maxWidth: "400px",
                            outline: "none"
                        }}
                    />
                    <div className="badge badge-neutral">{filteredUsers.length} Users Total</div>
                </div>

                <div className="card">
                    <div className="table-container">
                        {loading ? (
                            <div className="loading-wrap"><div className="spinner" /></div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-icon">👥</div>
                                <p>No users found matching your search.</p>
                            </div>
                        ) : (
                            <table>
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Account Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.map((user) => (
                                        <tr key={user.id}>
                                            <td>
                                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                                    <div className="sidebar-avatar" style={{ width: "32px", height: "32px", fontSize: "12px", background: user.enabled ? "var(--brand-600)" : "var(--slate-400)" }}>
                                                        {user.name?.charAt(0).toUpperCase() || "?"}
                                                    </div>
                                                    <span style={{ fontWeight: 600 }}>{user.name}</span>
                                                </div>
                                            </td>
                                            <td style={{ color: "var(--slate-500)" }}>{user.email}</td>
                                            <td>
                                                <span className={`badge ${user.role === 'ADMIN' ? 'badge-danger' : user.role === 'VENDOR' ? 'badge-info' : 'badge-neutral'}`} style={{ fontSize: "11px" }}>
                                                    {user.role}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`badge ${user.enabled ? 'badge-success' : 'badge-danger'}`} style={{ padding: "2px 8px" }}>
                                                    {user.enabled ? "Active" : "Disabled"}
                                                </span>
                                            </td>
                                            <td>
                                                <button
                                                    onClick={() => handleToggleStatus(user)}
                                                    disabled={actionLoading === user.id}
                                                    className={`btn-sm ${user.enabled ? 'btn-danger' : 'btn-success'}`}
                                                    style={{ minWidth: "90px", justifyContent: "center" }}
                                                >
                                                    {actionLoading === user.id ? "..." : user.enabled ? "Disable" : "Enable"}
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

export default AdminUsers;
