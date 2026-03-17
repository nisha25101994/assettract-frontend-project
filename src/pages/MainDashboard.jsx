import { useNavigate } from "react-router-dom";

const MainDashboard = () => {
    const navigate = useNavigate();
    const role = localStorage.getItem("role");
    const userName = localStorage.getItem("userName") || "User";

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("userName");
        navigate("/login");
    };

    const panels = [
        {
            title: "Admin Panel",
            description: "Manage users, review asset requests, and configure system settings.",
            path: "/admin",
            role: "ADMIN",
            icon: "🛡️",
        },
        {
            title: "Vendor Portal",
            description: "List products, manage your inventory, and monitor stock levels.",
            path: "/vendor",
            role: "VENDOR",
            icon: "📦",
        },
        {
            title: "User Dashboard",
            description: "Browse available assets, request equipment, and track approvals.",
            path: "/dashboard",
            role: "USER",
            icon: "💼",
        },
        {
            title: "Supervisor Panel",
            description: "Review team requests and manage departmental asset distribution.",
            path: "/supervisor",
            role: "SUPERVISOR",
            icon: "👨‍💼",
        },
    ];

    const handlePanelClick = (panel) => {
        const userRole = role?.toUpperCase() || "";
        if (userRole === panel.role) {
            navigate(panel.path);
        } else {
            navigate("/login");
        }
    };

    const isLocked = (panel) => {
        const userRole = role?.toUpperCase() || "";
        return userRole !== panel.role;
    };

    return (
        <div className="portal-page">
            {/* Top Bar */}
            <div className="portal-topbar">
                <div className="portal-topbar-brand">
                    <div className="portal-topbar-logomark">AT</div>
                    <span>AssetTrack Pro</span>
                </div>
                <button
                    onClick={handleLogout}
                    style={{
                        padding: "9px 20px",
                        background: "rgba(255,255,255,.1)",
                        color: "rgba(255,255,255,.85)",
                        border: "1px solid rgba(255,255,255,.15)",
                        borderRadius: "8px",
                        fontSize: "13.5px",
                        fontWeight: 600,
                        cursor: "pointer",
                        transition: "background .2s",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,.18)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "rgba(255,255,255,.1)"}
                >
                    Sign Out
                </button>
            </div>

            {/* Body */}
            <div className="portal-body">
                <div className="portal-header">
                    <h1>Control Center</h1>
                    <p>Select your panel to continue. You're logged in as <strong style={{ color: "rgba(255,255,255,.8)" }}>{role || "Guest"}</strong>.</p>
                </div>

                <div className="portal-grid">
                    {panels.filter(p => p.role === (role?.toUpperCase())).map((panel) => {
                        const locked = isLocked(panel);
                        return (
                            <div
                                key={panel.role}
                                className={`portal-card ${locked ? "portal-card-locked" : ""}`}
                                onClick={() => !locked && handlePanelClick(panel)}
                                title={locked ? "You don't have access to this panel" : `Go to ${panel.title}`}
                            >
                                <div className="portal-card-icon">{panel.icon}</div>
                                <h2>{panel.title}</h2>
                                <p>{panel.description}</p>
                                {locked && (
                                    <p style={{
                                        marginTop: "14px",
                                        fontSize: "12px",
                                        color: "rgba(255,255,255,.4)",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "5px"
                                    }}>
                                        🔒 Requires {panel.role} role
                                    </p>
                                )}
                                {!locked && <div className="portal-card-arrow">→</div>}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="portal-footer">
                AssetTrack Pro © {new Date().getFullYear()} — Enterprise Asset Management Platform
            </div>
        </div>
    );
};

export default MainDashboard;