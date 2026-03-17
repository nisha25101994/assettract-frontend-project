import { useEffect, useState } from "react";
import axios from "../api/axios";

const VendorManageRequests = () => {
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [lowStock, setLowStock] = useState([]);

  useEffect(() => {
    fetchRequests();
    fetchAnalytics();
    fetchLowStock();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await axios.get("/vendor/requests?size=100");
      setRequests(res.data.content || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    const res = await axios.get("/vendor/analytics");
    setAnalytics(res.data);
  };

  const fetchLowStock = async () => {
    const res = await axios.get("/vendor/low-stock");
    setLowStock(res.data);
  };

  const updateStatus = async (id, status) => {
    await axios.put(`/vendor/requests/${id}/status`, { status });
    fetchRequests();
    fetchAnalytics();
  };

  const handleBulkApprove = async () => {
    if (selected.length === 0) return;
    await axios.put("/vendor/requests/bulk-approve", selected);
    setSelected([]);
    fetchRequests();
    fetchAnalytics();
  };

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  };

  return (
    <div className="page-body">
      <h2>Manage Incoming Requests</h2>

      {/* Analytics Cards */}
      {analytics && (
        <div className="stats-grid">
          <div className="stat-card">
            <p>Total Requests</p>
            <h3>{analytics.totalRequests}</h3>
          </div>
          <div className="stat-card">
            <p>Approved</p>
            <h3>{analytics.approvedRequests}</h3>
          </div>
          <div className="stat-card">
            <p>Total Revenue</p>
            <h3>₹{analytics.totalRevenue}</h3>
          </div>
        </div>
      )}

      {/* Low Stock Warning */}
      {lowStock.length > 0 && (
        <div style={{
          background: "#fee2e2",
          padding: "10px",
          borderRadius: "8px",
          marginBottom: "15px"
        }}>
          ⚠ Low Stock Alert:
          {lowStock.map(item => (
            <span key={item.id} style={{ marginLeft: "10px" }}>
              {item.name} ({item.quantityAvailable})
            </span>
          ))}
        </div>
      )}

      {/* Bulk Approve Button */}
      {selected.length > 0 && (
        <button
          onClick={handleBulkApprove}
          style={{
            marginBottom: "10px",
            padding: "6px 12px",
            background: "#16a34a",
            color: "white",
            border: "none",
            borderRadius: "6px"
          }}
        >
          Bulk Approve ({selected.length})
        </button>
      )}

      {/* Requests Table */}
      {loading ? (
        <p>Loading...</p>
      ) : requests.length === 0 ? (
        <p>No requests received yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Select</th>
              <th>Asset</th>
              <th>User</th>
              <th>Quantity</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => (
              <tr key={req.id}>
                <td>
                  {req.status === "PENDING" && (
                    <input
                      type="checkbox"
                      checked={selected.includes(req.id)}
                      onChange={() => toggleSelect(req.id)}
                    />
                  )}
                </td>
                <td>{req.item?.name}</td>
                <td>{req.requester?.name}</td>
                <td>{req.quantity}</td>
                <td>
                  {req.status}
                  {req.processedBy && (
                    <div style={{ fontSize: "11px", color: "#666" }}>
                      By: {req.processedBy}
                    </div>
                  )}
                </td>
                <td>
                  {req.status === "PENDING" && (
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        onClick={() => updateStatus(req.id, "APPROVED")}
                        style={{ padding: "6px 12px", background: "#16a34a", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => updateStatus(req.id, "REJECTED")}
                        style={{ padding: "6px 12px", background: "#dc2626", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                  {req.status === "APPROVED" && (
                    <button
                      onClick={() => updateStatus(req.id, "COMPLETED")}
                      style={{ padding: "8px 14px", background: "#2563eb", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "13px", fontWeight: "600", width: "100%" }}
                    >
                      📦 Mark Completed
                    </button>
                  )}
                  {req.status === "COMPLETED" && (
                    <span style={{ color: "#16a34a", fontSize: "13px", fontWeight: "600" }}>✓ Processed</span>
                  )}
                  {req.status === "RECEIVED" && (
                    <span style={{ color: "var(--brand-600)", fontSize: "13px", fontWeight: "600" }}>✅ Delivered & Received</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default VendorManageRequests;