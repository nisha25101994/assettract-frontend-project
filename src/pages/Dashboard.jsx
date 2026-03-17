import { useState, useEffect, useRef } from "react";
import axios from "../api/axios";
import { useNavigate } from "react-router-dom";
import "../App.css";
import { Bell, Package, CheckCircle, Clock, Filter, Trash2 } from "lucide-react";

const Dashboard = () => {
    const [items, setItems] = useState([]);
    const [myRequests, setMyRequests] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [loadingRequests, setLoadingRequests] = useState(false);
    const [loadingNotifications, setLoadingNotifications] = useState(false);
    const [requesting, setRequesting] = useState(null);
    const [toast, setToast] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTab, setActiveTab] = useState("browse");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [selectedRequest, setSelectedRequest] = useState(null);
    const [showModal, setShowModal] = useState(false);

    // --- Payment Method State ---
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");
    const [paymentConfirmed, setPaymentConfirmed] = useState(false);
    const [confirmingPayment, setConfirmingPayment] = useState(false);

    const navigate = useNavigate();
    const prevUnreadCount = useRef(0);
    const userName = localStorage.getItem("userName") || "User";
    const userRole = localStorage.getItem("role") || "USER";

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) {
            navigate("/login");
            return;
        }
        fetchDashboardData();

        // 🔄 Proactive Polling for real-time history/status updates
        const poll = setInterval(() => {
            silentFetchUpdates();
        }, 10000);
        return () => clearInterval(poll);
    }, [navigate]);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            await Promise.all([
                fetchItems(),
                fetchMyRequests(),
                fetchUnreadCount()
            ]);
        } finally {
            setLoading(false);
        }
    };

    const silentFetchUpdates = async () => {
        try {
            const [unreadRes, reqRes] = await Promise.all([
                axios.get("/notifications/unread-count"),
                axios.get("/requests/my?size=100")
            ]);

            const newCount = unreadRes.data || 0;
            // 🔔 Logic: If unread count increases, show proactive notification
            if (newCount > prevUnreadCount.current) {
                showToast("Notification: Your request status was updated!", "success");
            }
            prevUnreadCount.current = newCount;
            setUnreadCount(newCount);

            setMyRequests(reqRes.data.content || reqRes.data || []);
        } catch (err) {
            console.error("Silent update failed", err);
        }
    };

    const fetchItems = async () => {
        try {
            const res = await axios.get("/items?size=100");
            setItems(res.data.content || res.data || []);
        } catch (err) {
            showToast("Failed to load catalog.", "error");
        }
    };

    const fetchMyRequests = async () => {
        setLoadingRequests(true);
        try {
            const res = await axios.get("/requests/my?size=100");
            const data = res.data.content || res.data || [];
            setMyRequests(data);
        } catch (err) {
            console.info("Request list fetch failed");
        } finally {
            setLoadingRequests(false);
        }
    };

    const fetchNotifications = async () => {
        setLoadingNotifications(true);
        try {
            const res = await axios.get("/notifications?size=50");
            setNotifications(res.data || []);
            fetchUnreadCount();
        } catch (err) {
            console.error("Notifications fetch failed", err);
        } finally {
            setLoadingNotifications(false);
        }
    };

    const fetchUnreadCount = async () => {
        try {
            const res = await axios.get("/notifications/unread-count");
            const count = res.data || 0;
            setUnreadCount(count);
            prevUnreadCount.current = count;
        } catch (err) {
            console.error("Unread count fetch failed", err);
        }
    };

    const handleRequest = async (itemId, itemName) => {
        setRequesting(itemId);
        try {
            await axios.post("/requests", { itemId, quantity: 1 });
            showToast(`Success! Requested "${itemName}".`, "success");
            fetchItems();
            fetchMyRequests();
        } catch (err) {
            showToast(err?.response?.data?.error || "Request failed.", "error");
        } finally {
            setRequesting(null);
        }
    };

    const handleCancelRequest = async (id) => {
        if (!window.confirm("Are you sure you want to cancel this request?")) return;
        try {
            await axios.put(`/requests/${id}/cancel`);
            showToast("Request cancelled successfully.", "success");
            fetchMyRequests();
        } catch (err) {
            showToast("Failed to cancel request.", "error");
        }
    };

    const markAsRead = async (id) => {
        try {
            await axios.put(`/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
            fetchUnreadCount();
        } catch (err) {
            console.error("Mark as read failed", err);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("userName");
        navigate("/login");
    };

    const getTimelineSteps = (status) => {
        const steps = ["PENDING", "APPROVED_BY_ADMIN", "IN_PROGRESS", "COMPLETED"];
        const currentIndex = steps.indexOf(status);

        return steps.map((step, index) => ({
            label: step.replace("_", " "),
            completed: index <= currentIndex
        }));
    };
    const downloadReceipt = (req) => {
        const total = req.totalPrice || req.item?.price || 0;

        const content = `
AssetTrack Pro Receipt

Request ID: ${req.id}
Asset: ${req.item?.name}
Total: ₹${Number(total).toLocaleString()}
Status: ${req.status}
`;

        const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `receipt_${req.id}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const showToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const filteredItems = items.filter(
        (item) =>
            item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredRequests = myRequests.filter(req => {
        if (statusFilter === "ALL") return true;
        if (statusFilter === "ACTIVE") return ["PENDING", "APPROVED_BY_ADMIN", "IN_PROGRESS"].includes(req.status);
        if (statusFilter === "FINISHED") return ["COMPLETED", "CANCELLED", "REJECTED"].includes(req.status);
        return req.status === statusFilter;
    });

    const inStockCount = items.filter((i) => i.quantityAvailable > 0).length;
    const pendingCount = myRequests.filter((r) => ["PENDING", "IN_PROGRESS"].includes(r.status)).length;
    const approvedCount = myRequests.filter((r) => r.status === "APPROVED_BY_ADMIN" || r.status === "APPROVED").length;

    return (
        <div className="dashboard-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-top">
                    <div className="sidebar-logo">
                        <div className="sidebar-logomark">AT</div>
                        <span className="sidebar-brand-name">AssetTrack Pro</span>
                    </div>

                    <p className="sidebar-label">User Menu</p>
                    <nav className="sidebar-nav">
                        <button
                            className={`nav-item ${activeTab === "browse" ? "active" : ""}`}
                            onClick={() => setActiveTab("browse")}
                        >
                            <span className="nav-icon">📦</span>
                            <span>Asset Catalog</span>
                        </button>
                        <button
                            className={`nav-item ${activeTab === "requests" ? "active" : ""}`}
                            onClick={() => { setActiveTab("requests"); fetchMyRequests(); }}
                        >
                            <span className="nav-icon">📋</span>
                            <span>My History</span>
                        </button>
                    </nav>
                </div>

                <div className="sidebar-footer">
                    <div className="sidebar-user-card">
                        <div className="sidebar-avatar">{userName.charAt(0).toUpperCase()}</div>
                        <div className="sidebar-user-info">
                            <p className="user-name">{userName}</p>
                            <p className="user-role">{userRole.toLowerCase()}</p>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="btn-logout">Sign Out</button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <header className="top-header">
                    <div className="header-left">
                        <h2>{activeTab === "browse" ? "Asset Catalog" : activeTab === "requests" ? "Request History" : "Notifications"}</h2>
                        <p className="header-breadcrumb">
                            Dashboard → {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
                        </p>
                    </div>
                    <div className="header-right">
                        <div
                            onClick={() => { setActiveTab("notifications"); fetchNotifications(); }}
                            style={{
                                position: "relative",
                                cursor: "pointer",
                                padding: "9px",
                                background: activeTab === "notifications" ? "var(--brand-50)" : "var(--slate-50)",
                                border: `1px solid ${activeTab === "notifications" ? "var(--brand-200)" : "var(--slate-200)"}`,
                                borderRadius: "10px",
                                display: "flex"
                            }}
                        >
                            <Bell size={18} color={activeTab === "notifications" ? "var(--brand-600)" : "var(--slate-600)"} />
                            {unreadCount > 0 && <span className="notification-dot">{unreadCount}</span>}
                        </div>

                        <button onClick={fetchDashboardData} disabled={loading} className="btn-refresh">
                            🔄 Refresh
                        </button>

                        <div className="header-avatar">{userName.charAt(0).toUpperCase()}</div>
                    </div>
                </header>

                <div className="page-body">
                    {/* Compact Stats Grid */}
                    <div className="stats-grid">
                        <div className="stat-card">
                            <div className="stat-icon blue">🏠</div>
                            <div className="stat-info">
                                <p className="stat-label">In Catalog</p>
                                <p className="stat-value">{items.length}</p>
                                <p className="stat-sub">Total Assets</p>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon green">✨</div>
                            <div className="stat-info">
                                <p className="stat-label">Available</p>
                                <p className="stat-value">{inStockCount}</p>
                                <p className="stat-sub">Units in Stock</p>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon amber">⌛</div>
                            <div className="stat-info">
                                <p className="stat-label">Active</p>
                                <p className="stat-value">{pendingCount}</p>
                                <p className="stat-sub">Pending Review</p>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon blue">✅</div>
                            <div className="stat-info">
                                <p className="stat-label">Approved</p>
                                <p className="stat-value">{approvedCount}</p>
                                <p className="stat-sub">Successful Requests</p>
                            </div>
                        </div>
                    </div>

                    {/* Content Area */}
                    {activeTab === "browse" && (
                        <div className="fade-in">
                            <div style={{ marginBottom: "24px" }}>
                                <input
                                    type="text"
                                    placeholder="🔍 Search for hardware, software, or office supplies..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="search-input-fancy"
                                />
                            </div>

                            {loading ? (
                                <div className="loading-state-wrap"><div className="spinner-large" /></div>
                            ) : filteredItems.length === 0 ? (
                                <div className="empty-state-card">
                                    <Package size={48} color="var(--slate-300)" />
                                    <p>No assets match your current search.</p>
                                </div>
                            ) : (
                                <div className="grid-container">
                                    {filteredItems.map((item) => (
                                        <div key={item.id} className="item-card-new">
                                            <div className="item-card-banner">₹{Number(item.price).toLocaleString()}</div>
                                            <div className="item-body">
                                                <h4 className="item-title">{item.name}</h4>
                                                <p className="item-desc">{item.description}</p>
                                                <div className="item-meta-row">
                                                    <span className={`stock-indicator ${item.quantityAvailable > 0 ? "in" : "out"}`}>
                                                        {item.quantityAvailable > 0 ? `In Stock: ${item.quantityAvailable}` : "Out of Stock"}
                                                    </span>
                                                    {item.vendor && <span className="vendor-tag">🏭 {item.vendor.name}</span>}
                                                </div>
                                                <button
                                                    onClick={() => handleRequest(item.id, item.name)}
                                                    className="btn-request-primary"
                                                    disabled={item.quantityAvailable <= 0 || requesting === item.id}
                                                >
                                                    {requesting === item.id ? "Processing..." : item.quantityAvailable > 0 ? "Request Sample" : "Unavailable"}
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === "requests" && (
                        <div className="card fade-in">
                            <div className="card-header" style={{ padding: "16px 24px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                    <h3>My History</h3>
                                    <div className="filter-tab-row">
                                        {["ALL", "ACTIVE", "FINISHED"].map(f => (
                                            <button
                                                key={f}
                                                className={`filter-tab ${statusFilter === f ? "active" : ""}`}
                                                onClick={() => setStatusFilter(f)}
                                            >
                                                {f}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <span className="badge badge-neutral">{filteredRequests.length} Entries</span>
                            </div>
                            <div className="table-container">
                                {loadingRequests ? (
                                    <div className="loading-state-wrap"><div className="spinner" /></div>
                                ) : filteredRequests.length === 0 ? (
                                    <div className="empty-state-card" style={{ padding: "60px" }}>
                                        <Clock size={40} color="var(--slate-300)" />
                                        <p>No history found for the selected filter.</p>
                                    </div>
                                ) : (
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Ref #</th>
                                                <th>Asset</th>
                                                <th>Status</th>
                                                <th>Date</th>
                                                <th>Officer</th>
                                                <th style={{ textAlign: "right" }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredRequests.map((req, idx) => (
                                                <tr key={req.id}>
                                                    <td className="table-dim-text">#{req.id}</td>
                                                    <td>
                                                        <div style={{ fontWeight: 600 }}>{req.item?.name || "Deleted Asset"}</div>
                                                        <div style={{ fontSize: "11px", color: "var(--slate-400)" }}>₹{Number(req.totalPrice || req.item?.price || 0).toLocaleString()}</div>
                                                    </td>
                                                    <td>
                                                        <span className={`badge ${req.status === "APPROVED_BY_ADMIN" || req.status === "APPROVED" || req.status === "COMPLETED" ? "badge-success" :
                                                            req.status === "REJECTED" || req.status === "CANCELLED" ? "badge-danger" :
                                                                req.status === "IN_PROGRESS" ? "badge-info" : "badge-warning"
                                                            }`}>
                                                            {req.status === "APPROVED_BY_ADMIN" || req.status === "APPROVED" ? "Approved" :
                                                                req.status === "IN_PROGRESS" ? "Processing" :
                                                                    req.status === "PENDING" ? "Awaiting" : req.status}
                                                        </span>
                                                    </td>
                                                    <td className="table-dim-text">
                                                        {req.requestDate ? new Date(req.requestDate).toLocaleDateString() : "Pending"}
                                                    </td>
                                                    <td>{req.processedBy || "—"}</td>
                                                    <td style={{ textAlign: "right", display: "flex", gap: "8px", justifyContent: "flex-end" }}>

                                                        {/* View Button */}
                                                        <button
                                                            onClick={() => {
                                                                setSelectedRequest(req);
                                                                setShowModal(true);
                                                            }}
                                                            style={{
                                                                padding: "6px 10px",
                                                                fontSize: "12px",
                                                                borderRadius: "6px",
                                                                border: "1px solid var(--brand-300)",
                                                                background: "white",
                                                                cursor: "pointer",
                                                                fontWeight: 600
                                                            }}
                                                        >
                                                            👁 View
                                                        </button>

                                                        {/* Cancel Button */}
                                                        {req.status === "PENDING" && (
                                                            <button
                                                                onClick={() => handleCancelRequest(req.id)}
                                                                className="btn-icon-danger"
                                                                title="Cancel Request"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        )}

                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === "notifications" && (
                        <div className="fade-in">
                            <div className="card shadow-lg" style={{ maxWidth: "800px", margin: "0 auto" }}>
                                <div className="card-header">
                                    <h3>System Notifications</h3>
                                    <button onClick={fetchNotifications} className="btn-sm btn-outline-primary">Refresh</button>
                                </div>
                                <div className="card-body" style={{ padding: "0" }}>
                                    {loadingNotifications ? (
                                        <div className="loading-state-wrap"><div className="spinner" /></div>
                                    ) : notifications.length === 0 ? (
                                        <div className="empty-state-card" style={{ padding: "100px 0" }}>
                                            <Bell size={40} color="var(--slate-200)" />
                                            <p>No new messages.</p>
                                        </div>
                                    ) : (
                                        <div className="notification-list">
                                            {notifications.map((notif) => (
                                                <div key={notif.id} className={`notification-item ${notif.read ? "read" : "unread"}`}>
                                                    <div className="notif-content">
                                                        <p className="notif-msg">{notif.message}</p>
                                                        <span className="notif-time">
                                                            {(() => {
                                                                try {
                                                                    const date = Array.isArray(notif.createdAt)
                                                                        ? new Date(notif.createdAt[0], notif.createdAt[1] - 1, notif.createdAt[2], notif.createdAt[3], notif.createdAt[4])
                                                                        : new Date(notif.createdAt);
                                                                    return isNaN(date.getTime()) ? "Recent" : date.toLocaleString();
                                                                } catch (e) { return "Recent"; }
                                                            })()}
                                                        </span>
                                                    </div>
                                                    {!notif.read && (
                                                        <button onClick={() => markAsRead(notif.id)} className="btn-notif-read">Mark Read</button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {showModal && selectedRequest && (
                <div
                    style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(15,23,42,0.6)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        zIndex: 9999,
                        backdropFilter: "blur(4px)",
                        padding: "20px"
                    }}
                    onClick={() => { setShowModal(false); setSelectedPaymentMethod(""); setPaymentConfirmed(false); }}
                >
                    <div
                        style={{
                            background: "white",
                            width: "100%",
                            maxWidth: "580px",
                            borderRadius: "20px",
                            boxShadow: "0 25px 80px rgba(0,0,0,0.25)",
                            display: "flex",
                            flexDirection: "column",
                            maxHeight: "90vh",
                            overflow: "hidden"
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* ── Modal Header (fixed) ── */}
                        <div style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "20px 24px",
                            borderBottom: "1px solid #f1f5f9",
                            flexShrink: 0
                        }}>
                            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: "#0f172a" }}>📄 Request Details</h2>
                            <button
                                onClick={() => { setShowModal(false); setSelectedPaymentMethod(""); setPaymentConfirmed(false); }}
                                style={{
                                    background: "#f1f5f9", border: "none", borderRadius: "8px",
                                    width: "32px", height: "32px", cursor: "pointer",
                                    fontSize: "16px", color: "#64748b", display: "flex",
                                    alignItems: "center", justifyContent: "center",
                                    transition: "background 0.2s"
                                }}
                                onMouseOver={e => e.currentTarget.style.background = "#e2e8f0"}
                                onMouseOut={e => e.currentTarget.style.background = "#f1f5f9"}
                            >✕</button>
                        </div>

                        {/* ── Modal Body (scrollable) ── */}
                        <div style={{ overflowY: "auto", padding: "20px 24px", flex: 1 }}>

                            {/* Request Info */}
                            <div style={{
                                background: "#f8fafc",
                                borderRadius: "12px",
                                padding: "16px",
                                lineHeight: "1.9",
                                fontSize: "14px",
                                color: "#334155"
                            }}>
                                <p style={{ margin: "0 0 4px" }}><strong style={{ color: "#0f172a" }}>Request ID:</strong> <span style={{ color: "#2563eb", fontWeight: 700 }}>#{selectedRequest.id}</span></p>
                                <p style={{ margin: "0 0 4px" }}><strong style={{ color: "#0f172a" }}>Asset:</strong> {selectedRequest.item?.name}</p>
                                <p style={{ margin: "0 0 4px" }}><strong style={{ color: "#0f172a" }}>Quantity:</strong> {selectedRequest.quantity || 1}</p>
                                <p style={{ margin: "0 0 4px" }}><strong style={{ color: "#0f172a" }}>Total Price:</strong> <span style={{ color: "#16a34a", fontWeight: 700 }}>₹{Number(selectedRequest.totalPrice || selectedRequest.item?.price || 0).toLocaleString()}</span></p>
                                <p style={{ margin: "0 0 4px" }}><strong style={{ color: "#0f172a" }}>Requested Date:</strong> {selectedRequest.requestDate ? new Date(selectedRequest.requestDate).toLocaleDateString() : "—"}</p>
                                <p style={{ margin: 0 }}><strong style={{ color: "#0f172a" }}>Approved By:</strong> {selectedRequest.processedBy || "—"}</p>
                            </div>

                            {/* Timeline */}
                            <div style={{ marginTop: "20px" }}>
                                <h4 style={{ marginBottom: "14px", fontSize: "13px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>Request Timeline</h4>
                                {getTimelineSteps(selectedRequest.status).map((step, idx) => (
                                    <div key={idx} style={{ display: "flex", alignItems: "center", marginBottom: "10px" }}>
                                        <div style={{
                                            width: "24px", height: "24px", borderRadius: "50%", flexShrink: 0,
                                            background: step.completed ? "linear-gradient(135deg,#16a34a,#22c55e)" : "#e5e7eb",
                                            color: "white", display: "flex", alignItems: "center",
                                            justifyContent: "center", fontSize: "12px", fontWeight: "bold",
                                            boxShadow: step.completed ? "0 2px 8px rgba(22,163,74,0.35)" : "none"
                                        }}>
                                            {step.completed ? "✓" : ""}
                                        </div>
                                        <span style={{
                                            marginLeft: "12px", fontWeight: step.completed ? "600" : "400",
                                            color: step.completed ? "#16a34a" : "#94a3b8", fontSize: "13px"
                                        }}>{step.label}</span>
                                    </div>
                                ))}
                            </div>

                            {/* ── Payment Method Section ── */}
                            {selectedRequest.status === "COMPLETED" && (
                                <div style={{ marginTop: "20px", borderTop: "1px solid #f1f5f9", paddingTop: "20px" }}>
                                    <h4 style={{ marginBottom: "14px", fontSize: "13px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>💳 Payment Method</h4>

                                    {selectedRequest.paymentConfirmed ? (
                                        /* Already paid (from DB) */
                                        <div style={{
                                            display: "flex", alignItems: "center", gap: "12px",
                                            background: "linear-gradient(135deg,#f0fdf4,#dcfce7)",
                                            border: "1px solid #86efac", borderRadius: "12px",
                                            padding: "14px 18px", color: "#15803d", fontWeight: "600", fontSize: "14px"
                                        }}>
                                            <span style={{ fontSize: "22px" }}>✅</span>
                                            Payment confirmed via <strong style={{ marginLeft: "4px" }}>{selectedRequest.paymentMethod === "UPI" ? "UPI" : selectedRequest.paymentMethod === "CARD" ? "Debit / Credit Card" : selectedRequest.paymentMethod === "NET_BANKING" ? "Net Banking" : selectedRequest.paymentMethod === "CASH" ? "Cash" : selectedRequest.paymentMethod}</strong>
                                        </div>
                                    ) : (
                                        !paymentConfirmed ? (
                                            /* Payment method picker */
                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                                {[
                                                    { id: "UPI", label: "UPI", icon: "📱", desc: "Google Pay, PhonePe, Paytm", grad: "linear-gradient(135deg,#6366f1,#8b5cf6)" },
                                                    { id: "CARD", label: "Debit / Credit Card", icon: "💳", desc: "Visa, Mastercard, RuPay", grad: "linear-gradient(135deg,#0ea5e9,#2563eb)" },
                                                    { id: "NET_BANKING", label: "Net Banking", icon: "🏦", desc: "All major banks", grad: "linear-gradient(135deg,#f59e0b,#f97316)" },
                                                    { id: "CASH", label: "Cash", icon: "💵", desc: "Pay at counter", grad: "linear-gradient(135deg,#10b981,#16a34a)" },
                                                ].map((method) => {
                                                    const isSelected = selectedPaymentMethod === method.id;
                                                    return (
                                                        <div
                                                            key={method.id}
                                                            onClick={() => setSelectedPaymentMethod(method.id)}
                                                            style={{
                                                                border: isSelected ? "2px solid #2563eb" : "1.5px solid #e2e8f0",
                                                                borderRadius: "14px",
                                                                padding: "14px",
                                                                cursor: "pointer",
                                                                background: isSelected ? "linear-gradient(135deg,#eff6ff,#dbeafe)" : "white",
                                                                transition: "all 0.2s cubic-bezier(0.4,0,0.2,1)",
                                                                transform: isSelected ? "scale(1.02)" : "scale(1)",
                                                                boxShadow: isSelected
                                                                    ? "0 4px 20px rgba(37,99,235,0.18)"
                                                                    : "0 1px 4px rgba(0,0,0,0.04)",
                                                                position: "relative"
                                                            }}
                                                            onMouseOver={e => { if (!isSelected) { e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)"; e.currentTarget.style.borderColor = "#93c5fd"; } }}
                                                            onMouseOut={e => { if (!isSelected) { e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.04)"; e.currentTarget.style.borderColor = "#e2e8f0"; } }}
                                                        >
                                                            {isSelected && (
                                                                <div style={{
                                                                    position: "absolute", top: "10px", right: "10px",
                                                                    width: "18px", height: "18px", borderRadius: "50%",
                                                                    background: "#2563eb", color: "white", fontSize: "10px",
                                                                    display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold"
                                                                }}>✓</div>
                                                            )}
                                                            <div style={{
                                                                width: "38px", height: "38px", borderRadius: "10px",
                                                                background: method.grad,
                                                                display: "flex", alignItems: "center", justifyContent: "center",
                                                                fontSize: "18px", marginBottom: "10px",
                                                                boxShadow: "0 2px 8px rgba(0,0,0,0.15)"
                                                            }}>{method.icon}</div>
                                                            <div style={{ fontWeight: "700", fontSize: "13px", color: "#0f172a" }}>{method.label}</div>
                                                            <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "3px" }}>{method.desc}</div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            /* Payment just confirmed */
                                            <div style={{
                                                display: "flex", flexDirection: "column", alignItems: "center", gap: "8px",
                                                background: "linear-gradient(135deg,#f0fdf4,#dcfce7)",
                                                border: "1px solid #86efac", borderRadius: "14px",
                                                padding: "20px", color: "#15803d"
                                            }}>
                                                <div style={{ fontSize: "32px" }}>🎉</div>
                                                <div style={{ fontWeight: "800", fontSize: "15px" }}>Payment Confirmed!</div>
                                                <div style={{ fontSize: "12px", color: "#166534", background: "white", padding: "4px 12px", borderRadius: "20px", fontWeight: "600" }}>
                                                    Paid via {selectedPaymentMethod === "UPI" ? "UPI" : selectedPaymentMethod === "CARD" ? "Debit / Credit Card" : selectedPaymentMethod === "NET_BANKING" ? "Net Banking" : "Cash"}
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </div>

                        {/* ── Modal Footer (sticky — always visible) ── */}
                        <div style={{
                            padding: "16px 24px",
                            borderTop: "1px solid #f1f5f9",
                            flexShrink: 0,
                            background: "white",
                            display: "flex",
                            gap: "10px",
                            flexDirection: "column"
                        }}>
                            {/* Confirm Payment Button — only for COMPLETED & not yet paid */}
                            {selectedRequest.status === "COMPLETED" && !selectedRequest.paymentConfirmed && !paymentConfirmed && (
                                <button
                                    disabled={!selectedPaymentMethod || confirmingPayment}
                                    onClick={async () => {
                                        setConfirmingPayment(true);
                                        try {
                                            await axios.put(`/requests/${selectedRequest.id}/payment`, {
                                                paymentMethod: selectedPaymentMethod
                                            });
                                            setPaymentConfirmed(true);
                                            // Update the selectedRequest object so the UI reflects DB state
                                            setSelectedRequest(prev => ({
                                                ...prev,
                                                paymentConfirmed: true,
                                                paymentMethod: selectedPaymentMethod
                                            }));
                                            // Refresh requests list to reflect payment status
                                            fetchMyRequests();
                                            showToast("Payment confirmed successfully!", "success");
                                        } catch (err) {
                                            showToast(err?.response?.data?.error || "Payment confirmation failed.", "error");
                                        } finally {
                                            setConfirmingPayment(false);
                                        }
                                    }}
                                    style={{
                                        width: "100%",
                                        padding: "13px",
                                        background: selectedPaymentMethod
                                            ? "linear-gradient(135deg,#2563eb,#1d4ed8)"
                                            : "#cbd5e1",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "12px",
                                        cursor: selectedPaymentMethod ? "pointer" : "not-allowed",
                                        fontWeight: "700",
                                        fontSize: "14px",
                                        transition: "all 0.2s",
                                        boxShadow: selectedPaymentMethod ? "0 4px 15px rgba(37,99,235,0.35)" : "none",
                                        letterSpacing: "0.01em"
                                    }}
                                    onMouseOver={e => { if (selectedPaymentMethod) e.currentTarget.style.transform = "translateY(-1px)"; }}
                                    onMouseOut={e => { e.currentTarget.style.transform = "translateY(0)"; }}
                                >
                                    {confirmingPayment ? "Processing..." : selectedPaymentMethod ? `✅ Confirm Payment via ${selectedPaymentMethod === "UPI" ? "UPI" : selectedPaymentMethod === "CARD" ? "Card" : selectedPaymentMethod === "NET_BANKING" ? "Net Banking" : "Cash"}` : "Select a payment method above"}
                                </button>
                            )}

                            {/* Download Receipt Button */}
                            {selectedRequest.status === "COMPLETED" && (
                                <button
                                    onClick={() => downloadReceipt(selectedRequest)}
                                    style={{
                                        width: "100%",
                                        padding: "11px",
                                        background: "white",
                                        color: "#2563eb",
                                        border: "1.5px solid #bfdbfe",
                                        borderRadius: "12px",
                                        cursor: "pointer",
                                        fontWeight: "700",
                                        fontSize: "14px",
                                        transition: "all 0.2s"
                                    }}
                                    onMouseOver={e => { e.currentTarget.style.background = "#eff6ff"; e.currentTarget.style.borderColor = "#93c5fd"; }}
                                    onMouseOut={e => { e.currentTarget.style.background = "white"; e.currentTarget.style.borderColor = "#bfdbfe"; }}
                                >
                                    ⬇ Download Receipt
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {/* Premium Toast Overlays */}
            {toast && (
                <div className="toast-portal">
                    <div className={`toast-card-new ${toast.type}`}>
                        <div className="toast-icon-wrap">{toast.type === "success" ? "✅" : "❌"}</div>
                        <div className="toast-text-wrap">{toast.message}</div>
                    </div>
                </div>
            )}

            {/* Required dynamic styles for new components without modifying App.css */}
            <style>{`
                .fade-in { animation: fadeIn 0.3s ease-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                
                .notification-dot {
                    position: absolute; top: -4px; right: -4px;
                    background: var(--danger-600); color: white;
                    font-size: 10px; font-weight: 800;
                    min-width: 18px; height: 18px;
                    border-radius: 9px; display: flex;
                    align-items: center; justify-content: center;
                    border: 2px solid white;
                }

                .filter-tab-row { display: flex; gap: 4px; background: var(--slate-100); padding: 4px; border-radius: 8px; margin-left: 20px; }
                .filter-tab { 
                    padding: 4px 12px; font-size: 11px; font-weight: 700; 
                    border-radius: 6px; border: none; background: transparent; 
                    color: var(--slate-500); cursor: pointer; transition: all 0.2s;
                }
                .filter-tab.active { background: white; color: var(--brand-600); box-shadow: 0 2px 4px rgba(0,0,0,0.05); }

                .nav-item {
    background: #1e293b;
    color: #cbd5e1;
}

.nav-item:hover {
    background: #334155;
}

.nav-item.active {
    background: #2563eb;
    color: white;
}
                .nav-item.active .nav-icon { color: white !important; }

                .search-input-fancy {
                    width: 100%; max-width: 500px; padding: 14px 20px;
                    border: 1px solid var(--slate-200); border-radius: 12px;
                    font-size: 14px; background: white; outline: none;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.02);
                }
                .search-input-fancy:focus { border-color: var(--brand-500); box-shadow: 0 4px 20px rgba(37, 99, 235, 0.08); }

                .item-card-new { border-radius: 16px; border: 1px solid var(--slate-200); background: white; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); position: relative; overflow: hidden; }
                .item-card-new:hover { transform: translateY(-5px); box-shadow: 0 12px 30px rgba(0,0,0,0.08); border-color: var(--brand-200); }
                .item-card-banner { position: absolute; top: 0; right: 0; background: var(--brand-600); color: white; padding: 4px 12px; font-size: 12px; font-weight: 700; border-bottom-left-radius: 12px; }
                
                .item-meta-row { display: flex; justify-content: space-between; align-items: center; margin: 16px 0; }
                .stock-indicator { font-size: 12px; font-weight: 600; padding: 3px 8px; border-radius: 6px; }
                .stock-indicator.in { background: var(--success-bg); color: #065f46; }
                .stock-indicator.out { background: var(--danger-bg); color: #991b1b; }
                .vendor-tag { font-size: 11px; color: var(--slate-500); }

                .btn-request-primary { 
                    width: 100%; padding: 10px; border-radius: 10px; border: none;
                    background: var(--brand-600); color: white; font-weight: 700;
                    cursor: pointer; transition: background 0.2s;
                }
                .btn-request-primary:hover:not(:disabled) { background: var(--brand-700); }
                .btn-request-primary:disabled { opacity: 0.5; cursor: not-allowed; }

                .notification-item { padding: 16px 24px; border-bottom: 1px solid var(--slate-100); display: flex; justify-content: space-between; align-items: center; transition: background 0.2s; }
                .notification-item.unread { background: #f0f7ff; border-left: 4px solid var(--brand-600); }
                .notification-item:hover { background: #f8fafc; }
                .notif-msg { font-size: 14px; font-weight: 500; color: var(--slate-800); }
                .notif-time { font-size: 12px; color: var(--slate-400); margin-top: 4px; display: block; }
                .btn-notif-read { background: transparent; border: 1px solid var(--brand-300); color: var(--brand-600); font-size: 11px; padding: 4px 8px; border-radius: 6px; font-weight: 600; cursor: pointer; }

                .btn-icon-danger { background: transparent; color: var(--danger-600); padding: 5px; border-radius: 6px; display: inline-flex; cursor: pointer; border: 1px solid transparent; }
                .btn-icon-danger:hover { background: var(--danger-bg); border-color: var(--danger-200); }

                .toast-portal { position: fixed; bottom: 24px; right: 24px; z-index: 9999; }
                .toast-card-new { 
                    background: white; border-radius: 12px; padding: 12px 20px; 
                    box-shadow: 0 10px 40px rgba(0,0,0,0.15); border: 1px solid var(--slate-200);
                    display: flex; alignItems: center; gap: 12px; animation: slideIn 0.3s ease-out;
                }
                @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
                .toast-card-new.success { border-left: 5px solid var(--success); }
                .toast-card-new.error { border-left: 5px solid var(--danger); }
                .toast-icon-wrap { font-size: 20px; }
                .toast-text-wrap { font-size: 14px; font-weight: 600; color: var(--slate-800); }
            `}</style>
        </div>
    );
};

export default Dashboard;