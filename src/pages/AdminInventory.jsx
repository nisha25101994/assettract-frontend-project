import { useState, useEffect } from "react";
import axios from "../api/axios";
import { useNavigate } from "react-router-dom";
import "../App.css";

const AdminInventory = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [search, setSearch] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        const role = localStorage.getItem("role");
        if (role !== "ADMIN") {
            navigate("/login");
            return;
        }
        fetchInventory();
    }, [navigate]);

    const fetchInventory = async () => {
        setLoading(true);
        try {
            const res = await axios.get("/items?size=100");
            const data = res.data.content || res.data;
            setItems(Array.isArray(data) ? data : []);
        } catch (err) {
            showToast("Failed to load inventory.", "error");
        } finally {
            setLoading(false);
        }
    };

    const showToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const filteredItems = items.filter(i =>
        i.name?.toLowerCase().includes(search.toLowerCase()) ||
        i.vendor?.name?.toLowerCase().includes(search.toLowerCase()) ||
        i.description?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="admin-page">
            <header className="top-header">
                <div className="header-left">
                    <h2>Global Inventory</h2>
                    <p className="header-breadcrumb">Admin Panel → All Assets</p>
                </div>
                <div className="header-right">
                    <button onClick={fetchInventory} disabled={loading} className="btn-sm" style={{ background: "var(--slate-100)", border: "1px solid var(--slate-200)", borderRadius: "8px" }}>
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
                        placeholder="🔍 Search inventory by name, vendor or description..."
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
                    <div className="badge badge-neutral">{filteredItems.length} Items listed</div>
                </div>

                <div className="card">
                    <div className="table-container">
                        {loading ? (
                            <div className="loading-wrap"><div className="spinner" /></div>
                        ) : filteredItems.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-icon">📦</div>
                                <p>No assets found in inventory.</p>
                            </div>
                        ) : (
                            <table>
                                <thead>
                                    <tr>
                                        <th>Asset Name</th>
                                        <th>Vendor</th>
                                        <th>Price</th>
                                        <th>Quantity Available</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredItems.map((item) => (
                                        <tr key={item.id}>
                                            <td>
                                                <div style={{ fontWeight: 600, color: "var(--slate-900)" }}>{item.name}</div>
                                                <div style={{ fontSize: "12px", color: "var(--slate-500)", marginTop: "2px" }}>{item.description?.substring(0, 60)}{item.description?.length > 60 ? "..." : ""}</div>
                                            </td>
                                            <td>
                                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                                    <span style={{ fontSize: "16px" }}>🏭</span>
                                                    <span style={{ fontWeight: 500 }}>{item.vendor?.name || "N/A"}</span>
                                                </div>
                                            </td>
                                            <td style={{ fontWeight: 600 }}>₹{Number(item.price).toLocaleString()}</td>
                                            <td>
                                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                    <div style={{ width: "100px", background: "var(--slate-100)", height: "8px", borderRadius: "4px", overflow: "hidden" }}>
                                                        <div style={{ width: `${Math.min(item.quantityAvailable * 2, 100)}%`, background: item.quantityAvailable > 5 ? "var(--success)" : "var(--danger)", height: "100%" }} />
                                                    </div>
                                                    <span style={{ fontSize: "13px", fontWeight: 600 }}>{item.quantityAvailable}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`badge ${item.quantityAvailable > 0 ? "badge-success" : "badge-danger"}`}>
                                                    {item.quantityAvailable > 0 ? "In Stock" : "Out of Stock"}
                                                </span>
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

export default AdminInventory;
