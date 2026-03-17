import { useState, useEffect } from "react";
import axios from "../api/axios";
import { useNavigate } from "react-router-dom";
import "../App.css";

const VendorDashboard = () => {
    const [inventory, setInventory] = useState([]);
    const [vendorRequests, setVendorRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("inventory");
    const [toast, setToast] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [editingItem, setEditingItem] = useState(null);   // item being edited
    const [confirmDelete, setConfirmDelete] = useState(null); // item to delete
    const [actionLoading, setActionLoading] = useState(null);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [selectedRequests, setSelectedRequests] = useState([]); // For bulk approve
    const [analytics, setAnalytics] = useState(null);
    const [lowStockItems, setLowStockItems] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [lastUnreadCount, setLastUnreadCount] = useState(0);
    const [loadingNotifications, setLoadingNotifications] = useState(false);

    // New Item form
    const [form, setForm] = useState({ name: "", description: "", price: "", quantityAvailable: "" });

    // Edit form
    const [editForm, setEditForm] = useState({ name: "", description: "", price: "", quantityAvailable: "" });

    const navigate = useNavigate();

    useEffect(() => {
        fetchAnalytics();
        fetchUnreadCount();
        fetchLowStock();
        const poll = setInterval(() => {
            fetchUnreadCount();
            fetchLowStock();
        }, 30000);
        return () => clearInterval(poll);
    }, []);

    const fetchLowStock = async () => {
        try {
            const res = await axios.get("/items/my?size=100");
            const data = res.data.content || res.data || [];
            setLowStockItems(data.filter(i => i.quantityAvailable > 0 && i.quantityAvailable <= 5));
        } catch (e) { console.info("Low stock check failed"); }
    };

    const fetchAnalytics = async () => {
        try {
            const res = await axios.get("/vendor/analytics");
            setAnalytics(res.data);
        } catch (err) {
            console.info("Analytics endpoint not ready or failing.");
        }
    };

    const fetchNotifications = async () => {
        setLoadingNotifications(true);
        try {
            const res = await axios.get("/notifications");
            const data = res.data.content !== undefined ? res.data.content : (Array.isArray(res.data) ? res.data : []);
            setNotifications(data);
            fetchUnreadCount();
        } catch (err) {
            console.error("Error fetching notifications", err);
        } finally {
            setLoadingNotifications(false);
        }
    };

    const fetchUnreadCount = async () => {
        try {
            const res = await axios.get("/notifications/unread-count");
            const count = (res.data && res.data.unreadCount !== undefined) ? res.data.unreadCount : (res.data || 0);

            // 🔔 Show proactive toast for new requests/alerts
            if (count > lastUnreadCount && lastUnreadCount !== 0) {
                showToast("New notification received!", "success");
            }

            setUnreadCount(count);
            setLastUnreadCount(count);
        } catch (err) {
            console.error("Error fetching unread count", err);
        }
    };

    const markAsRead = async (id) => {
        try {
            await axios.put(`/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
            fetchUnreadCount();
        } catch (err) {
            console.error("Error marking notification as read", err);
        }
    };

    const markAllAsRead = async () => {
        try {
            await Promise.all(notifications.filter(n => !n.read).map(n => axios.put(`/notifications/${n.id}/read`)));
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
            setLastUnreadCount(0);
            showToast("All notifications marked as read.", "success");
        } catch (err) {
            showToast("Failed to mark all as read.", "error");
        }
    };

    useEffect(() => {
        const role = localStorage.getItem("role");
        if (role !== "VENDOR") {
            navigate("/login");
            return;
        }

        fetchInventory();
        fetchVendorRequests();

        const poll = setInterval(() => {
            fetchVendorRequests();
        }, 10000); // every 10 sec

        return () => clearInterval(poll);

    }, [navigate]);

    const fetchInventory = async () => {
        setLoading(true);
        try {
            const res = await axios.get("/items/my?size=100");
            // Support both Page object and simple array
            const data = res.data.content !== undefined ? res.data.content : res.data;
            setInventory(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Error fetching inventory", err);
            showToast("Failed to load inventory.", "error");
        } finally {
            setLoading(false);
        }
    };

    const fetchVendorRequests = async () => {
        try {
            const res = await axios.get("/vendor/requests?size=100");
            const data = res.data.content !== undefined ? res.data.content : res.data;
            setVendorRequests(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Error fetching requests", err);
        }
    };

    const handleUpdateStatus = async (requestId, status) => {
        setActionLoading(requestId);
        try {
            await axios.put(`/vendor/requests/${requestId}/status`, { status });
            showToast(`Request updated to ${status}.`, "success");
            fetchVendorRequests();
            fetchInventory();
            fetchUnreadCount();
            fetchAnalytics();
        } catch (err) {
            const msg = err?.response?.data?.error || "Failed to update status.";
            showToast(msg, "error");
        } finally {
            setActionLoading(null);
        }
    };

    const handleBulkApprove = async () => {
        if (selectedRequests.length === 0) return;
        setActionLoading("bulk");
        try {
            await axios.put("/vendor/requests/bulk-approve", selectedRequests);
            showToast(`Approved ${selectedRequests.length} requests successfully.`, "success");
            setSelectedRequests([]);
            fetchVendorRequests();
            fetchInventory();
            fetchAnalytics();
        } catch (err) {
            showToast("Bulk approval failed.", "error");
        } finally {
            setActionLoading(null);
        }
    };

    const toggleRequestSelection = (id) => {
        setSelectedRequests(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const handleRestock = async (item) => {
        const amount = window.prompt(`How many units of "${item.name}" want to add to stock?`, "10");
        if (!amount || isNaN(amount)) return;

        setActionLoading("restock_" + item.id);
        try {
            await axios.put(`/items/${item.id}`, {
                ...item,
                quantityAvailable: (item.quantityAvailable || 0) + parseInt(amount)
            });
            showToast(`Restocked ${amount} units of ${item.name}.`, "success");
            fetchInventory();
        } catch (err) {
            showToast("Failed to restock item.", "error");
        } finally {
            setActionLoading(null);
        }
    };

    const handleAddItem = async (e) => {
        e.preventDefault();
        if (!form.name.trim() || !form.price || !form.quantityAvailable) {
            showToast("Please fill in all required fields.", "error");
            return;
        }
        setSubmitting(true);
        try {
            await axios.post("/items", {
                name: form.name.trim(),
                description: form.description.trim(),
                price: parseFloat(form.price),
                quantityAvailable: parseInt(form.quantityAvailable, 10),
            });
            showToast(`"${form.name}" added to catalog!`, "success");
            setForm({ name: "", description: "", price: "", quantityAvailable: "" });
            setActiveTab("inventory");
            fetchInventory();
        } catch (err) {
            const msg = err?.response?.data?.error || "Failed to add item.";
            showToast(msg, "error");
        } finally {
            setSubmitting(false);
        }
    };

    const openEdit = (item) => {
        setEditingItem(item);
        setEditForm({
            name: item.name || "",
            description: item.description || "",
            price: item.price?.toString() || "",
            quantityAvailable: item.quantityAvailable?.toString() || "",
        });
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await axios.put(`/items/${editingItem.id}`, {
                name: editForm.name.trim(),
                description: editForm.description.trim(),
                price: parseFloat(editForm.price),
                quantityAvailable: parseInt(editForm.quantityAvailable, 10),
            });
            showToast("Item updated successfully!", "success");
            setEditingItem(null);
            fetchInventory();
        } catch (err) {
            const msg = err?.response?.data?.error || "Failed to update item.";
            showToast(msg, "error");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await axios.delete(`/items/${id}`);
            showToast("Item deleted from catalog.", "success");
            setConfirmDelete(null);
            fetchInventory();
        } catch (err) {
            const msg = err?.response?.data?.error || "Failed to delete item.";
            showToast(msg, "error");
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("userName");
        navigate("/login");
    };

    const showToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const totalUnits = inventory.reduce((sum, i) => sum + (i.quantityAvailable || 0), 0);
    const totalValue = inventory.reduce((sum, i) => sum + ((i.price || 0) * (i.quantityAvailable || 0)), 0);
    const outOfStockCount = inventory.filter((i) => i.quantityAvailable <= 0).length;
    // Define which statuses count as a "New Order" (waiting for vendor action)
    const NEW_ORDER_STATUSES = ['APPROVED_BY_ADMIN', 'APPROVED', 'APPROVED_BY_SUPERVISOR'];

    const filteredRequests = vendorRequests.filter(req => {
        if (statusFilter === "ALL") return true;
        if (statusFilter === "PENDING") return NEW_ORDER_STATUSES.includes(req.status);
        if (statusFilter === "ACTIVE") return req.status === "IN_PROGRESS";
        if (statusFilter === "COMPLETED") return ["COMPLETED", "CANCELLED", "REJECTED", "RECEIVED"].includes(req.status);
        return true;
    });

    const pendingRequestsCount = vendorRequests.filter(r => NEW_ORDER_STATUSES.includes(r.status)).length;

    return (
        <div className="dashboard-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-top">
                    <div className="sidebar-logo">
                        <div className="sidebar-logomark">AT</div>
                        <span className="sidebar-brand-name">AssetTrack Pro</span>
                    </div>

                    <p className="sidebar-label">Vendor Menu</p>
                    <nav className="sidebar-nav">
                        <button
                            className={`nav-item ${activeTab === "inventory" ? "active" : ""}`}
                            onClick={() => setActiveTab("inventory")}
                            style={{ border: "none", background: "none", width: "100%", textAlign: "left" }}
                        >
                            <span className="nav-icon">📦</span>
                            <span>My Inventory</span>
                        </button>
                        <button
                            className={`nav-item ${activeTab === "requests" ? "active" : ""}`}
                            onClick={() => { setActiveTab("requests"); fetchVendorRequests(); }}
                            style={{ border: "none", background: "none", width: "100%", textAlign: "left" }}
                        >
                            <span className="nav-icon">📋</span>
                            <span>Manage Requests</span>
                            {pendingRequestsCount > 0 && <span className="nav-badge">{pendingRequestsCount}</span>}
                        </button>
                        <button
                            className={`nav-item ${activeTab === "notifications" ? "active" : ""}`}
                            onClick={() => { setActiveTab("notifications"); fetchNotifications(); }}
                            style={{ border: "none", background: "none", width: "100%", textAlign: "left" }}
                        >
                            <span className="nav-icon">🔔</span>
                            <span>Notifications</span>
                            {unreadCount > 0 && <span className="nav-badge" style={{ background: "var(--brand-500)" }}>{unreadCount}</span>}
                        </button>
                        <button
                            className={`nav-item ${activeTab === "add" ? "active" : ""}`}
                            onClick={() => setActiveTab("add")}
                            style={{ border: "none", background: "none", width: "100%", textAlign: "left" }}
                        >
                            <span className="nav-icon">➕</span>
                            <span>Add New Asset</span>
                        </button>
                    </nav>
                </div>

                <div className="sidebar-footer">
                    <div className="sidebar-user-card">
                        <div className="sidebar-avatar">V</div>
                        <div className="sidebar-user-info">
                            <p className="user-name">{localStorage.getItem("userName") || "Vendor"}</p>
                            <p className="user-role">Vendor Account</p>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="btn-logout">Sign Out</button>
                </div>
            </aside>

            {/* Main */}
            <main className="main-content">
                <header className="top-header">
                    <div className="header-left">
                        <h2>{activeTab === "inventory" ? "My Inventory" : "Add New Asset"}</h2>
                        <p className="header-breadcrumb">Vendor Dashboard → {activeTab === "inventory" ? "Manage Items" : "List New Item"}</p>
                    </div>
                    <div className="header-right">
                        <button
                            onClick={() => { fetchInventory(); fetchVendorRequests(); fetchAnalytics(); fetchUnreadCount(); }}
                            style={{ padding: "7px 14px", background: "var(--slate-100)", border: "1px solid var(--slate-200)", borderRadius: "8px", fontSize: "13px", fontWeight: 600, cursor: "pointer", color: "var(--slate-700)" }}
                        >🔄 Refresh All Data</button>
                        <div className="header-avatar">V</div>
                    </div>
                </header>

                <div className="page-body">
                    {/* Stats */}
                    <div className="stats-grid">
                        <div className="stat-card">
                            <div className="stat-icon blue">🗂️</div>
                            <div className="stat-info">
                                <p className="stat-label">Total Listings</p>
                                <p className="stat-value">{inventory.length}</p>
                                <p className="stat-sub">Items in catalog</p>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon green">💰</div>
                            <div className="stat-info">
                                <p className="stat-label">Revenue</p>
                                <p className="stat-value">₹{(analytics?.totalRevenue || 0).toLocaleString()}</p>
                                <p className="stat-sub">Lifetime Earnings</p>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon red">⚠️</div>
                            <div className="stat-info">
                                <p className="stat-label">Out of Stock</p>
                                <p className="stat-value">{outOfStockCount}</p>
                                <p className="stat-sub">Needs restocking</p>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon amber">💎</div>
                            <div className="stat-info">
                                <p className="stat-label">Stock Value</p>
                                <p className="stat-value">₹{totalValue.toLocaleString()}</p>
                                <p className="stat-sub">Current Assets</p>
                            </div>
                        </div>
                    </div>

                    {/* Low Stock Banner */}
                    {lowStockItems.length > 0 && (
                        <div className="alert-banner-warning fade-in">
                            <span className="alert-icon">⚠️</span>
                            <div className="alert-content">
                                <strong>Low Stock Alert:</strong> {lowStockItems.map(i => `${i.name} (${i.quantityAvailable})`).join(", ")}
                            </div>
                            <button className="btn-alert-action" onClick={() => setActiveTab("inventory")}>Manage Inventory</button>
                        </div>
                    )}

                    {/* ===== INVENTORY TAB ===== */}
                    {activeTab === "inventory" && (
                        <div className="card">
                            <div className="card-header">
                                <h3>📦 My Inventory</h3>
                                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                                    <span className="badge badge-neutral">{inventory.length} items</span>
                                    <button
                                        className="btn-sm btn-success"
                                        onClick={() => setActiveTab("add")}
                                    >
                                        + Add New Item
                                    </button>
                                </div>
                            </div>
                            <div className="table-container">
                                {loading ? (
                                    <div className="loading-wrap"><div className="spinner" /></div>
                                ) : inventory.length === 0 ? (
                                    <div className="empty-state">
                                        <div className="empty-icon">📭</div>
                                        <p>Your inventory is empty.</p>
                                        <span>Add your first item to get started.</span>
                                        <button
                                            className="btn-sm btn-success"
                                            style={{ marginTop: "18px" }}
                                            onClick={() => setActiveTab("add")}
                                        >
                                            + Add First Item
                                        </button>
                                    </div>
                                ) : (
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>#</th>
                                                <th>Item Name</th>
                                                <th>Description</th>
                                                <th>Price</th>
                                                <th>Stock</th>
                                                <th>Status</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {inventory.map((item, idx) => (
                                                <tr key={item.id}>
                                                    <td style={{ color: "var(--slate-400)", fontSize: "12px" }}>{idx + 1}</td>
                                                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                                                    <td style={{ color: "var(--slate-500)", maxWidth: "200px" }}>
                                                        <span style={{ fontSize: "13px" }}>{item.description || "—"}</span>
                                                    </td>
                                                    <td style={{ fontWeight: 600, color: "var(--brand-700)" }}>
                                                        ₹{Number(item.price).toLocaleString()}
                                                    </td>
                                                    <td>
                                                        <span className="badge badge-neutral">{item.quantityAvailable}</span>
                                                    </td>
                                                    <td>
                                                        <span className={`badge ${item.quantityAvailable > 0 ? "badge-success" : "badge-danger"}`}>
                                                            {item.quantityAvailable > 0 ? "In Stock" : "Out of Stock"}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div style={{ display: "flex", gap: "8px" }}>
                                                            {item.quantityAvailable === 0 && (
                                                                <button
                                                                    className="btn-sm btn-success"
                                                                    onClick={() => handleRestock(item)}
                                                                    disabled={actionLoading === "restock_" + item.id}
                                                                >
                                                                    {actionLoading === "restock_" + item.id ? "..." : "📦 Restock"}
                                                                </button>
                                                            )}
                                                            <button
                                                                className="btn-sm btn-outline-primary"
                                                                onClick={() => openEdit(item)}
                                                            >
                                                                ✏️ Edit
                                                            </button>
                                                            <button
                                                                className="btn-sm btn-danger"
                                                                onClick={() => setConfirmDelete(item)}
                                                            >
                                                                🗑 Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ===== REQUESTS TAB ===== */}
                    {activeTab === "requests" && (
                        <div className="card">
                            <div className="card-header">
                                <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                                    <h3>📋 Manage Incoming Requests</h3>
                                    <div className="filter-tab-row">
                                        {[
                                            { id: "ALL", label: "ALL" },
                                            { id: "PENDING", label: "NEW ORDER" },
                                            { id: "ACTIVE", label: "PROCESSING" },
                                            { id: "COMPLETED", label: "FINISHED" }
                                        ].map(f => (
                                            <button
                                                key={f.id}
                                                className={`filter-tab ${statusFilter === f.id ? "active" : ""}`}
                                                onClick={() => setStatusFilter(f.id)}
                                            >
                                                {f.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <span className="badge badge-neutral">{filteredRequests.length} listed</span>
                            </div>
                            <div className="table-container">
                                {selectedRequests.length > 0 && (
                                    <div className="bulk-action-bar fade-in">
                                        <span>Selected <strong>{selectedRequests.length}</strong> items for approval</span>
                                        <button className="btn-bulk-approve" onClick={handleBulkApprove} disabled={actionLoading === "bulk"}>
                                            {actionLoading === "bulk" ? "Processing..." : "Confirm Bulk Approve"}
                                        </button>
                                    </div>
                                )}
                                {filteredRequests.length === 0 ? (
                                    <div className="empty-state">
                                        <div className="empty-icon">📭</div>
                                        <p>No requests found for this filter.</p>
                                    </div>
                                ) : (
                                    <table>
                                        <thead>
                                            <tr>
                                                <th style={{ width: "40px" }}>
                                                    <input
                                                        type="checkbox"
                                                        onChange={(e) => {
                                                            if (e.target.checked) setSelectedRequests(filteredRequests.filter(r => NEW_ORDER_STATUSES.includes(r.status)).map(r => r.id));
                                                            else setSelectedRequests([]);
                                                        }}
                                                    />
                                                </th>
                                                <th>Item</th>
                                                <th>User</th>
                                                <th>Qty</th>
                                                <th>Total</th>
                                                <th>Status</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredRequests.map((req) => (
                                                <tr key={req.id}>
                                                    <td>
                                                        {NEW_ORDER_STATUSES.includes(req.status) && (
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedRequests.includes(req.id)}
                                                                onChange={() => toggleRequestSelection(req.id)}
                                                            />
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div style={{ fontWeight: 600 }}>{req.item?.name}</div>
                                                        <div style={{ fontSize: "11px", color: "var(--slate-400)" }}>#{req.id}</div>
                                                    </td>
                                                    <td>
                                                        <div style={{ fontSize: "13px", fontWeight: 500 }}>{req.requester?.name}</div>
                                                        <div style={{ fontSize: "11px", color: "var(--slate-500)" }}>{req.requester?.email}</div>
                                                    </td>
                                                    <td>{req.quantity}</td>
                                                    <td style={{ fontWeight: 600 }}>₹{(req.totalPrice || (req.item?.price * req.quantity) || 0).toLocaleString()}</td>
                                                    <td>
                                                        <span className={`badge ${NEW_ORDER_STATUSES.includes(req.status) ? 'badge-success' :
                                                            req.status === 'REJECTED' ? 'badge-danger' :
                                                                req.status === 'IN_PROGRESS' ? 'badge-info' :
                                                                    req.status === 'COMPLETED' ? 'badge-success' :
                                                                        req.status === 'CANCELLED' ? 'badge-neutral' :
                                                                            'badge-warning'
                                                            }`}>
                                                            {NEW_ORDER_STATUSES.includes(req.status) ? 'New Order' : req.status}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        {NEW_ORDER_STATUSES.includes(req.status) ? (
                                                            <div style={{ display: "flex", gap: "8px" }}>
                                                                <button
                                                                    className="btn-sm btn-success"
                                                                    disabled={actionLoading === req.id}
                                                                    onClick={() => handleUpdateStatus(req.id, 'IN_PROGRESS')}
                                                                >
                                                                    Accept & Start
                                                                </button>
                                                                <button
                                                                    className="btn-sm btn-danger"
                                                                    disabled={actionLoading === req.id}
                                                                    onClick={() => handleUpdateStatus(req.id, 'REJECTED')}
                                                                >
                                                                    Reject
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div style={{ display: "flex", gap: "8px" }}>
                                                                {req.status === 'IN_PROGRESS' && (
                                                                    <>
                                                                        <button
                                                                            className="btn-sm btn-success"
                                                                            onClick={() => handleUpdateStatus(req.id, 'COMPLETED')}
                                                                        >
                                                                            Complete
                                                                        </button>
                                                                        <button
                                                                            className="btn-sm btn-danger"
                                                                            onClick={() => handleUpdateStatus(req.id, 'CANCELLED')}
                                                                        >
                                                                            Cancel
                                                                        </button>
                                                                    </>
                                                                )}
                                                                {req.status === 'PENDING' && (
                                                                    <span style={{ fontSize: '11px', color: '#666', fontStyle: 'italic' }}>
                                                                        ⏳ Awaiting Admin Review
                                                                    </span>
                                                                )}
                                                                {(req.status === 'COMPLETED' || req.status === 'RECEIVED') && (
                                                                    <span style={{ color: '#16a34a', fontSize: '12px', fontWeight: '700' }}>
                                                                        ✓ Processed
                                                                    </span>
                                                                )}
                                                                {(req.status === 'REJECTED' || req.status === 'CANCELLED') && (
                                                                    <span style={{ color: '#dc2626', fontSize: '12px', fontWeight: '700' }}>
                                                                        — Closed
                                                                    </span>
                                                                )}
                                                            </div>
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

                    {/* ===== NOTIFICATIONS TAB ===== */}
                    {activeTab === "notifications" && (
                        <div className="card">
                            <div className="card-header">
                                <h3>🔔 Alerts & Notifications</h3>
                                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                                    <button
                                        className="btn-sm btn-outline-primary"
                                        onClick={markAllAsRead}
                                        disabled={unreadCount === 0}
                                    >
                                        Mark All Read
                                    </button>
                                    <span className="badge badge-neutral">{notifications.length} total</span>
                                </div>
                            </div>
                            <div style={{ padding: "24px" }}>
                                {loadingNotifications ? (
                                    <div className="loading-wrap"><div className="spinner" /></div>
                                ) : notifications.length === 0 ? (
                                    <div className="empty-state">
                                        <div className="empty-icon">🔔</div>
                                        <p>You're all caught up!</p>
                                        <span>Significant events will appear here.</span>
                                    </div>
                                ) : (
                                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                        {notifications.map((notif) => (
                                            <div
                                                key={notif.id}
                                                style={{
                                                    padding: "16px",
                                                    background: notif.read ? "var(--slate-50)" : "white",
                                                    border: "1px solid",
                                                    borderColor: notif.read ? "var(--slate-200)" : "var(--brand-200)",
                                                    borderRadius: "12px",
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center"
                                                }}
                                            >
                                                <div style={{ display: "flex", gap: "14px", alignItems: "start" }}>
                                                    <div style={{
                                                        width: "40px",
                                                        height: "40px",
                                                        borderRadius: "10px",
                                                        background: notif.read ? "var(--slate-100)" : "var(--brand-50)",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        fontSize: "18px"
                                                    }}>
                                                        {notif.message.includes("approved") ? "✅" : notif.message.includes("New") ? "📦" : "🔔"}
                                                    </div>
                                                    <div>
                                                        <p style={{
                                                            fontSize: "14px",
                                                            fontWeight: notif.read ? 500 : 600,
                                                            color: notif.read ? "var(--slate-600)" : "var(--slate-900)",
                                                            marginBottom: "4px"
                                                        }}>
                                                            {notif.message}
                                                        </p>
                                                        <span style={{ fontSize: "12px", color: "var(--slate-400)" }}>
                                                            {(() => {
                                                                try {
                                                                    const date = Array.isArray(notif.createdAt)
                                                                        ? new Date(notif.createdAt[0], notif.createdAt[1] - 1, notif.createdAt[2], notif.createdAt[3], notif.createdAt[4])
                                                                        : new Date(notif.createdAt);
                                                                    return isNaN(date.getTime()) ? "Just now" : date.toLocaleString("en-US", {
                                                                        month: "short",
                                                                        day: "numeric",
                                                                        hour: "2-digit",
                                                                        minute: "2-digit"
                                                                    });
                                                                } catch (e) { return "Just now"; }
                                                            })()}
                                                        </span>
                                                    </div>
                                                </div>
                                                {!notif.read && (
                                                    <button
                                                        onClick={() => markAsRead(notif.id)}
                                                        className="btn-sm btn-outline-primary"
                                                    >
                                                        Mark Read
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ===== ADD ITEM TAB ===== */}
                    {activeTab === "add" && (
                        <div className="card" style={{ maxWidth: "600px" }}>
                            <div className="card-header">
                                <h3>➕ Add New Asset to Catalog</h3>
                            </div>
                            <form onSubmit={handleAddItem} style={{ padding: "24px" }}>
                                <div style={{ display: "grid", gap: "18px" }}>
                                    <div className="form-group">
                                        <label className="form-label">Item Name <span style={{ color: "red" }}>*</span></label>
                                        <input
                                            className="form-input"
                                            type="text"
                                            placeholder="e.g. Dell XPS 15 Laptop"
                                            value={form.name}
                                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Description</label>
                                        <textarea
                                            className="form-input"
                                            rows={3}
                                            placeholder="Brief description of the asset..."
                                            value={form.description}
                                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                                            style={{ resize: "vertical" }}
                                        />
                                    </div>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                                        <div className="form-group">
                                            <label className="form-label">Price (INR) <span style={{ color: "red" }}>*</span></label>
                                            <input
                                                className="form-input"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                placeholder="0.00"
                                                value={form.price}
                                                onChange={(e) => setForm({ ...form, price: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Stock Quantity <span style={{ color: "red" }}>*</span></label>
                                            <input
                                                className="form-input"
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={form.quantityAvailable}
                                                onChange={(e) => setForm({ ...form, quantityAvailable: e.target.value })}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div style={{ display: "flex", gap: "12px", paddingTop: "4px" }}>
                                        <button
                                            type="submit"
                                            className="btn-primary"
                                            style={{ flex: 1 }}
                                            disabled={submitting}
                                        >
                                            {submitting ? "Adding..." : "Add to Catalog"}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-sm"
                                            onClick={() => { setForm({ name: "", description: "", price: "", quantityAvailable: "" }); setActiveTab("inventory"); }}
                                            style={{ padding: "0 20px", background: "var(--slate-100)", border: "1px solid var(--slate-200)", color: "var(--slate-700)", borderRadius: "9px", cursor: "pointer" }}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </main>

            {/* ===== EDIT MODAL ===== */}
            {editingItem && (
                <div className="modal-overlay" onClick={() => setEditingItem(null)}>
                    <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>✏️ Edit Item</h3>
                            <button className="modal-close" onClick={() => setEditingItem(null)}>✕</button>
                        </div>
                        <form onSubmit={handleEditSubmit}>
                            <div style={{ display: "grid", gap: "16px", padding: "0 0 20px 0" }}>
                                <div className="form-group">
                                    <label className="form-label">Item Name</label>
                                    <input
                                        className="form-input"
                                        type="text"
                                        value={editForm.name}
                                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Description</label>
                                    <textarea
                                        className="form-input"
                                        rows={2}
                                        value={editForm.description}
                                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                        style={{ resize: "vertical" }}
                                    />
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                                    <div className="form-group">
                                        <label className="form-label">Price (INR)</label>
                                        <input
                                            className="form-input"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={editForm.price}
                                            onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Stock Quantity</label>
                                        <input
                                            className="form-input"
                                            type="number"
                                            min="0"
                                            value={editForm.quantityAvailable}
                                            onChange={(e) => setEditForm({ ...editForm, quantityAvailable: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: "flex", gap: "12px" }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={submitting}>
                                    {submitting ? "Saving..." : "Save Changes"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setEditingItem(null)}
                                    style={{ padding: "0 20px", background: "var(--slate-100)", border: "1px solid var(--slate-200)", color: "var(--slate-700)", borderRadius: "9px", cursor: "pointer", fontWeight: 600 }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ===== DELETE CONFIRM MODAL ===== */}
            {confirmDelete && (
                <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
                    <div className="modal-card" style={{ maxWidth: "420px" }} onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>🗑 Confirm Deletion</h3>
                            <button className="modal-close" onClick={() => setConfirmDelete(null)}>✕</button>
                        </div>
                        <p style={{ color: "var(--slate-600)", marginBottom: "24px", lineHeight: 1.6 }}>
                            Are you sure you want to delete <strong>"{confirmDelete.name}"</strong>?
                            This action cannot be undone.
                        </p>
                        <div style={{ display: "flex", gap: "12px" }}>
                            <button
                                className="btn-sm btn-danger"
                                style={{ flex: 1, padding: "12px" }}
                                onClick={() => handleDelete(confirmDelete.id)}
                            >
                                Yes, Delete
                            </button>
                            <button
                                className="btn-sm"
                                style={{ flex: 1, padding: "12px", background: "var(--slate-100)", border: "1px solid var(--slate-200)", color: "var(--slate-700)", borderRadius: "9px", cursor: "pointer", fontWeight: 600 }}
                                onClick={() => setConfirmDelete(null)}
                            >
                                Cancel
                            </button>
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

            {/* Required dynamic styles for new components */}
            <style>{`
                .fade-in { animation: fadeIn 0.3s ease-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                
                .nav-item.active {
                    background: rgba(255, 255, 255, 0.1) !important;
                    color: white !important;
                    border: 1px solid rgba(255, 255, 255, 0.2) !important;
                    box-shadow: 0 0 15px rgba(37, 99, 235, 0.2) !important;
                }
                .nav-item.active .nav-icon { color: white !important; }

                .filter-tab-row { display: flex; gap: 4px; background: var(--slate-100); padding: 4px; border-radius: 8px; margin-left: 20px; }
                .filter-tab { 
                    padding: 4px 12px; font-size: 11px; font-weight: 700; 
                    border-radius: 6px; border: none; background: transparent; 
                    color: var(--slate-500); cursor: pointer; transition: all 0.2s;
                }
                .filter-tab.active { background: white; color: var(--brand-600); box-shadow: 0 2px 4px rgba(0,0,0,0.05); }

                .alert-banner-warning {
                    background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px;
                    padding: 12px 20px; margin-bottom: 24px; display: flex; align-items: center; gap: 15px;
                }
                .alert-icon { font-size: 20px; }
                .alert-content { flex: 1; font-size: 14px; color: #9a3412; }
                .btn-alert-action { background: #f97316; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; }

                .bulk-action-bar {
                    background: var(--brand-50); border: 1px solid var(--brand-100);
                    padding: 10px 20px; margin: 0 0 10px 0; border-radius: 8px;
                    display: flex; justify-content: space-between; align-items: center; font-size: 14px;
                }
                .btn-bulk-approve { background: #16a34a; color: white; border: none; padding: 6px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; }

                .toast-portal { position: fixed; bottom: 24px; right: 24px; z-index: 9999; }
                .toast-card-new { 
                    background: white; border-radius: 12px; padding: 12px 20px; 
                    box-shadow: 0 10px 40px rgba(0,0,0,0.15); border: 1px solid var(--slate-200);
                    display: flex; align-items: center; gap: 12px; animation: slideIn 0.3s ease-out;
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

export default VendorDashboard;
