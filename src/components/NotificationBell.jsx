import { useEffect, useState } from "react";
import axios from "axios";
import { Bell } from "lucide-react";

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const token = localStorage.getItem("token");

  const fetchData = async () => {
    try {
      const res1 = await axios.get(
        "http://localhost:8081/api/notifications?size=10",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const res2 = await axios.get(
        "http://localhost:8081/api/notifications/unread-count",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setNotifications(res1.data.content || []);
      setUnread(res2.data.unreadCount || 0);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div style={{ position: "relative" }}>

      {/* Bell Button */}
      <div
        onClick={() => setOpen(!open)}
        style={{
          position: "relative",
          background: "#0f172a",
          padding: "10px",
          borderRadius: "12px",
          cursor: "pointer",
          transition: "all 0.3s ease",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Bell size={20} color="#fff" />

        {unread > 0 && (
          <span
            style={{
              position: "absolute",
              top: "-5px",
              right: "-5px",
              background: "#ef4444",
              color: "#fff",
              fontSize: "11px",
              fontWeight: "600",
              padding: "3px 6px",
              borderRadius: "50px",
              minWidth: "18px",
              textAlign: "center",
              boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
            }}
          >
            {unread}
          </span>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "55px",
            width: "320px",
            background: "#ffffff",
            borderRadius: "16px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
            padding: "15px",
            zIndex: 1000,
            animation: "fadeIn 0.2s ease-in-out",
          }}
        >
          <h4 style={{ marginBottom: "10px", fontWeight: "600" }}>
            Notifications
          </h4>

          {notifications.length === 0 ? (
            <p style={{ fontSize: "14px", color: "#777" }}>
              No notifications
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: "10px",
                  borderRadius: "10px",
                  marginBottom: "8px",
                  background: n.read ? "#f8fafc" : "#eef2ff",
                  fontSize: "14px",
                  transition: "all 0.2s",
                }}
              >
                {n.message}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;