import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "../api/axios";
import "../App.css";
import { useLocation } from "react-router-dom";

const DEMO_ACCOUNTS = [
    { label: "Admin", email: "admin@assettrack.com", password: "admin123", color: "#6366f1", bg: "#eef2ff", icon: "🛡️" },
    { label: "Vendor", email: "vendor@assettrack.com", password: "vendor123", color: "#0891b2", bg: "#e0f2fe", icon: "📦" },
];

const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const location = useLocation();
    const successMessage = location.state?.successMessage;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const response = await axios.post("/auth/login", { email, password });
            const { token, role, name } = response.data;
            localStorage.setItem("token", token);
            localStorage.setItem("role", role);
            if (name) localStorage.setItem("userName", name);
            navigate("/main-dashboard");
        } catch (err) {
            console.error("Login failed", err);
            const msg = err?.response?.data?.error || "Invalid email or password. Please try again.";
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const fillDemo = (account) => {
        setEmail(account.email);
        setPassword(account.password);
        setError("");
    };

    return (
        <div className="auth-page">
            {/* Left Brand Panel */}
            <div className="auth-brand-panel">
                <div className="auth-brand-logo">
                    <div className="auth-brand-logomark">AT</div>
                    <span className="auth-brand-name">AssetTrack Pro</span>
                </div>
                <h1 className="auth-brand-headline">
                    Manage your enterprise assets with precision.
                </h1>
                <p className="auth-brand-subtext">
                    A unified platform for tracking assets, managing requests, and overseeing your organization's resources — all in one place.
                </p>
                <div className="auth-features">
                    {[
                        "Secure JWT authentication",
                        "Role-based access control",
                        "Real-time request tracking",
                        "Vendor & admin dashboards",
                    ].map((f) => (
                        <div className="auth-feature-item" key={f}>
                            <div className="auth-feature-dot" />
                            {f}
                        </div>
                    ))}
                </div>
            </div>

            {/* Right Form Panel */}
            <div className="auth-form-panel">
                <div className="auth-form-box">
                    <p className="form-eyebrow">Welcome back 👋</p>
                    <h2>Sign in to your account</h2>
                    <p className="form-tagline">Access your workspace and manage assets seamlessly.</p>

                    {successMessage && (
                        <div style={{
                            background: "#d1fae5",
                            color: "#065f46",
                            padding: "12px 16px",
                            borderRadius: "8px",
                            fontSize: "13.5px",
                            marginBottom: "20px",
                            border: "1px solid #a7f3d0",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px"
                        }}>
                            ✅ {successMessage}
                        </div>
                    )}

                    {error && (
                        <div style={{
                            background: "#fee2e2",
                            color: "#991b1b",
                            padding: "12px 16px",
                            borderRadius: "8px",
                            fontSize: "13.5px",
                            marginBottom: "20px",
                            border: "1px solid #fecaca",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px"
                        }}>
                            ⚠️ {error}
                        </div>
                    )}

                    {/* Demo Quick Fill */}
                    <div style={{ marginBottom: "24px" }}>
                        <p style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--slate-500)", marginBottom: "10px" }}>
                            Quick Demo:
                        </p>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            {DEMO_ACCOUNTS.map((acc) => (
                                <button
                                    key={acc.label}
                                    type="button"
                                    onClick={() => fillDemo(acc)}
                                    style={{
                                        padding: "5px 14px",
                                        borderRadius: "999px",
                                        fontSize: "12.5px",
                                        fontWeight: 600,
                                        border: `1.5px solid ${acc.color}44`,
                                        background: acc.bg,
                                        color: acc.color,
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "5px",
                                        transition: "opacity .2s",
                                    }}
                                >
                                    {acc.icon} {acc.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} autoComplete="off">
                        <div className="form-group">
                            <label htmlFor="login-email">Email Address</label>
                            <input
                                id="login-email"
                                type="email"
                                name="login-email"
                                autoComplete="off"
                                placeholder="name@company.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="login-password">Password</label>
                            <input
                                id="login-password"
                                type="password"
                                name="login-password"
                                autoComplete="new-password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading}
                            style={{ marginTop: "8px" }}
                        >
                            {loading ? "Signing in..." : "Sign In →"}
                        </button>
                    </form>

                    <p className="auth-footer-text">
                        Don't have an account?{" "}
                        <Link to="/register">Create one here</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
