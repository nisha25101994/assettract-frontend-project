import { useEffect, useState } from "react";
import axios from "../api/axios";
import { useNavigate } from "react-router-dom";
import "../App.css";

const AdminRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [filter, setFilter] = useState("ALL");
    const [search, setSearch] = useState("");
    const [actionLoading, setActionLoading] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const role = localStorage.getItem("role");
        if (role !== "ADMIN") {
            navigate("/login");
            return;
        }
        fetchRequests();
    }, [navigate]);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const res = await axios.get("/admin/requests?size=100");
            const data = res.data.content !== undefined ? res.data.content : res.data;
            setRequests(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Error fetching requests", err);
            showToast("Failed to load requests.", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStatus = async (requestId, status) => {
        if (!requestId) {
            showToast("Error: Missing request ID", "error");
            return;
        }
        setActionLoading(requestId + "_" + status);
        try {
            const res = await axios.put(`/admin/requests/${requestId}/status`, { status });
            const updatedRequest = res.data;

            setRequests((prev) =>
                prev.map((r) =>
                    r.id === requestId
                        ? { ...r, ...updatedRequest }
                        : r
                )
            );

            showToast("Request updated successfully.", "success");
        } catch (err) {
            const msg =
                err?.response?.data?.error ||
                "Failed to update request.";
            showToast(msg, "error");
        } finally {
            setActionLoading(null);
        }
    };
    const showToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    // Apply status filter + search
    const filtered = requests.filter((r) => {
        const matchFilter = filter === "ALL" || r.status === filter;
        const q = search.toLowerCase();
        const matchSearch =
            !q ||
            r.item?.name?.toLowerCase().includes(q) ||
            r.requester?.name?.toLowerCase().includes(q) ||
            r.requester?.email?.toLowerCase().includes(q);
        return matchFilter && matchSearch;
    });

    const counts = {
        ALL: requests.length,
        PENDING: requests.filter((r) => r.status === "PENDING").length,
        APPROVED: requests.filter((r) => r.status === "APPROVED" || r.status === "APPROVED_BY_ADMIN").length,
        REJECTED: requests.filter((r) => r.status === "REJECTED").length,
        IN_PROGRESS: requests.filter((r) => r.status === "IN_PROGRESS").length,
        COMPLETED: requests.filter((r) => r.status === "COMPLETED").length,
        CANCELLED: requests.filter((r) => r.status === "CANCELLED").length,
    };

    const tabConfig = [
        { key: "ALL", label: "All", color: "var(--brand-600)" },
        { key: "PENDING", label: "Pending", color: "#d97706" },
        { key: "APPROVED", label: "Approved", color: "#065f46" },
        { key: "IN_PROGRESS", label: "In Progress", color: "#2563eb" },
        { key: "COMPLETED", label: "Completed", color: "#059669" },
        { key: "REJECTED", label: "Rejected", color: "#991b1b" },
        { key: "CANCELLED", label: "Cancelled", color: "#64748b" },
    ];

    return (
        <>
            <header className="top-header">
                <div className="header-left">
                    <h2>Asset Requests</h2>
                    <p className="header-breadcrumb">Admin Panel → All Requests</p>
                </div>
                <div className="header-right">
                    <button
                        onClick={fetchRequests}
                        disabled={loading}
                        style={{
                            padding: "7px 14px",
                            background: "var(--slate-100)",
                            border: "1px solid var(--slate-200)",
                            borderRadius: "8px",
                            fontSize: "13px",
                            fontWeight: 600,
                            cursor: "pointer",
                            color: "var(--slate-700)",
                        }}
                    >
                        🔄 Refresh
                    </button>
                    <span className="header-username">Administrator</span>
                    <div className="header-avatar">A</div>
                </div>
            </header>

            <div className="page-body">
                {/* Stats Row */}
                <div className="stats-grid">
                    {tabConfig.map((tab) => (
                        <div
                            key={tab.key}
                            className="stat-card"
                            style={{ cursor: "pointer", outline: filter === tab.key ? `2px solid ${tab.color}` : "none" }}
                            onClick={() => setFilter(tab.key)}
                        >
                            <div className="stat-icon" style={{
                                background: tab.key === "ALL" ? "var(--brand-50)" :
                                    tab.key === "PENDING" ? "var(--warning-bg)" :
                                        tab.key === "APPROVED" ? "var(--success-bg)" : "var(--danger-bg)"
                            }}>
                                {
                                    tab.key === "ALL" ? "📋" :
                                        tab.key === "PENDING" ? "⏳" :
                                            tab.key === "APPROVED" ? "✅" :
                                                tab.key === "COMPLETED" ? "✅" :
                                                    tab.key === "IN_PROGRESS" ? "🔄" :
                                                        tab.key === "REJECTED" ? "❌" :
                                                            tab.key === "CANCELLED" ? "🚫" :
                                                                "❌"
                                }                            </div>
                            <div className="stat-info">
                                <p className="stat-label">{tab.label} Requests</p>
                                <p className="stat-value" style={{ color: tab.color }}>{counts[tab.key]}</p>
                                <p className="stat-sub">Click to filter</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Filter Tabs + Search */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {tabConfig.map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setFilter(tab.key)}
                                className="btn-sm"
                                style={{
                                    background: filter === tab.key ? tab.color : "white",
                                    color: filter === tab.key ? "white" : "var(--slate-600)",
                                    border: `1.5px solid ${filter === tab.key ? tab.color : "var(--slate-200)"}`,
                                    borderRadius: "8px",
                                    fontSize: "13px",
                                    fontWeight: 600,
                                    transition: "all .2s",
                                }}
                            >
                                {tab.label}
                                <span style={{
                                    background: filter === tab.key ? "rgba(255,255,255,.25)" : "var(--slate-100)",
                                    color: filter === tab.key ? "white" : "var(--slate-500)",
                                    borderRadius: "99px",
                                    padding: "1px 7px",
                                    fontSize: "11px",
                                    marginLeft: "4px",
                                }}>
                                    {counts[tab.key]}
                                </span>
                            </button>
                        ))}
                    </div>

                    <input
                        type="text"
                        placeholder="🔍 Search by asset or requester..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{
                            padding: "9px 14px",
                            border: "1.5px solid var(--slate-200)",
                            borderRadius: "9px",
                            fontSize: "13.5px",
                            outline: "none",
                            color: "var(--slate-900)",
                            width: "280px",
                        }}
                        onFocus={(e) => { e.target.style.borderColor = "var(--brand-500)"; e.target.style.boxShadow = "0 0 0 3px rgba(59,130,246,.1)"; }}
                        onBlur={(e) => { e.target.style.borderColor = "var(--slate-200)"; e.target.style.boxShadow = "none"; }}
                    />
                </div>

                {/* Main Table */}
                <div className="card">
                    <div className="card-header">
                        <h3>
                            {filter === "ALL" ? "All Requests" : `${filter.charAt(0) + filter.slice(1).toLowerCase()} Requests`}
                        </h3>
                        <span className="badge badge-neutral">{filtered.length} record{filtered.length !== 1 && "s"}</span>
                    </div>
                    <div className="table-container">
                        {loading ? (
                            <div className="loading-wrap"><div className="spinner" /></div>
                        ) : filtered.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-icon">📭</div>
                                <p>No {filter !== "ALL" ? filter.toLowerCase() + " " : ""}requests found.</p>
                                {search && <span>Try clearing your search.</span>}
                            </div>
                        ) : (
                            <table>
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Asset Name</th>
                                        <th>Requester</th>
                                        <th>Qty</th>
                                        <th>Total Price</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((req, idx) => {
                                        return (
                                            <tr key={req.id}>
                                                <td style={{ color: "var(--slate-400)", fontSize: "12px" }}>{idx + 1}</td>
                                                <td>
                                                    <div style={{ fontWeight: 600, color: "var(--slate-900)" }}>
                                                        {req.item?.name ?? <span style={{ color: "var(--slate-400)" }}>—</span>}
                                                    </div>
                                                    {req.item?.vendor?.name && (
                                                        <div style={{ fontSize: "11px", color: "var(--brand-600)", fontWeight: 500, marginTop: "2px" }}>
                                                            🏭 {req.item.vendor.name}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                                                        <span style={{ fontWeight: 500, color: "var(--slate-900)" }}>
                                                            {req.requester?.name ?? "—"}
                                                        </span>
                                                        <span style={{ fontSize: "11px", color: "var(--slate-400)" }}>
                                                            {req.requester?.email ?? "—"}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td style={{ fontWeight: 600, color: "var(--slate-700)" }}>
                                                    {req.quantity}
                                                </td>
                                                <td style={{ fontWeight: 700, color: "var(--brand-700)" }}>
                                                    ₹{Number(req.totalPrice || 0).toLocaleString()}
                                                </td>
                                                <td style={{ color: "var(--slate-500)", fontSize: "12px", whiteSpace: "nowrap" }}>
                                                    {req.requestDate
                                                        ? new Date(req.requestDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
                                                        : "—"}
                                                </td>
                                                <td>
                                                    <span className={`badge ${req.status === "APPROVED_BY_ADMIN" || req.status === "COMPLETED" ? "badge-success" :
                                                        req.status === "APPROVED" || req.status === "IN_PROGRESS" ? "badge-info" :
                                                            req.status === "REJECTED" ? "badge-danger" :
                                                                req.status === "CANCELLED" ? "badge-neutral" : "badge-warning"
                                                        }`}>
                                                        {req.status === "APPROVED_BY_ADMIN" ? "✓ APPROVED" :
                                                            req.status === "APPROVED" ? "⏳ SUP. APPROVED" :
                                                                req.status}
                                                    </span>
                                                    {req.processedBy && (
                                                        <div style={{ fontSize: "10px", color: "var(--slate-400)", marginTop: "4px" }}>
                                                            {req.processedBy}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    {(req.status === "PENDING" || req.status === "APPROVED") ? (
                                                        <div style={{ display: "flex", gap: "6px" }}>
                                                            <button
                                                                onClick={() => handleUpdateStatus(req.id, "APPROVED_BY_ADMIN")}
                                                                className="btn-sm btn-success"
                                                                disabled={!!actionLoading}
                                                                title="Final Approve"
                                                                style={{ padding: "5px 10px" }}
                                                            >
                                                                {actionLoading === (req.id + "_APPROVED_BY_ADMIN") ? "..." : "Approve"}
                                                            </button>
                                                            <button
                                                                onClick={() => handleUpdateStatus(req.id, "REJECTED")}
                                                                className="btn-sm btn-danger"
                                                                disabled={!!actionLoading}
                                                                title="Reject Request"
                                                                style={{ padding: "5px 10px" }}
                                                            >
                                                                {actionLoading === (req.id + "_REJECTED") ? "..." : "Reject"}
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span style={{ color: "var(--slate-300)", fontSize: "13px" }}>—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>

                {/* Bulk Actions banner for pending */}
                {counts.PENDING > 0 && (
                    <div style={{
                        background: "#fef3c7",
                        border: "1px solid #fde68a",
                        borderRadius: "10px",
                        padding: "14px 20px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: "8px",
                    }}>
                        <p style={{ fontSize: "14px", color: "#92400e", fontWeight: 500 }}>
                            ⚠️ You have <strong>{counts.PENDING}</strong> pending request{counts.PENDING !== 1 ? "s" : ""} awaiting your review.
                        </p>
                        <button
                            className="btn-sm"
                            onClick={() => setFilter("PENDING")}
                            style={{ background: "#d97706", color: "white", border: "none", borderRadius: "7px" }}
                        >
                            View Pending →
                        </button>
                    </div>
                )}
            </div>

            {toast && (
                <div className="toast-overlay">
                    <div className={`toast ${toast.type}`}>
                        {toast.type === "success" ? "✅" : "❌"} {toast.message}
                    </div>
                </div>
            )}
        </>
    );
};

export default AdminRequests;