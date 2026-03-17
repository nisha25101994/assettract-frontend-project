import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "../api/axios";
import "../App.css";

const Register = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("USER");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        const message = sessionStorage.getItem("registerSuccess");
        if (message) {
            setSuccessMessage(message);
            sessionStorage.removeItem("registerSuccess");
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await axios.post("/auth/register", {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password,
                role
            });

            // ✅ If backend sends success message
            const successMessage =
                response.data?.message || "Registration successful";

            sessionStorage.setItem("registerSuccess", successMessage);
            navigate("/login");


        } catch (err) {
            console.error("Registration failed", err);

            if (err.response) {
                let message = "Registration failed. Please try again.";

                if (typeof err.response.data === "string") {
                    message = err.response.data;
                } else if (err.response.data?.message) {
                    message = err.response.data.message;
                } else if (err.response.data?.error) {
                    message = err.response.data.error;
                }

                setError(message);
            } else {
                setError("Server is not reachable. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };
    const roleDescriptions = {
        USER: "Request and track company assets",
        VENDOR: "List and manage product inventory",
        ADMIN: "Full system administration access",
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
                    Join your organization's asset platform.
                </h1>
                <p className="auth-brand-subtext">
                    Create your account and get instant access to your role-specific dashboard — track assets, manage inventory, or oversee approvals.
                </p>
                <div className="auth-features">
                    {[
                        "Set up in under 2 minutes",
                        "Role-based dashboard access",
                        "Secure JWT authentication",
                        "Real-time request tracking",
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
                    <p className="form-eyebrow">Get started</p>
                    <h2>Create your account</h2>
                    <p className="form-tagline">Fill in your details to join the platform.</p>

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

                    <form onSubmit={handleSubmit} autoComplete="off">
                        <div className="form-group">
                            <label htmlFor="reg-name">Full Name</label>
                            <input
                                id="reg-name"
                                type="text"
                                placeholder="John Doe"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="reg-email">Email Address</label>
                            <input
                                id="reg-email"
                                type="email"
                                name="reg-email"
                                autoComplete="off"
                                placeholder="name@company.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="reg-password">Password</label>
                            <input
                                id="reg-password"
                                type="password"
                                name="reg-password"
                                autoComplete="new-password"
                                placeholder="Min. 8 characters"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="reg-role">Account Type</label>
                            <select
                                id="reg-role"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                            >
                                <option value="USER">Standard User</option>
                                <option value="VENDOR">Vendor / Supplier</option>
                                <option value="ADMIN">Administrator</option>
                            </select>
                            <p style={{ fontSize: "12px", color: "var(--slate-400)", marginTop: "6px" }}>
                                {roleDescriptions[role]}
                            </p>
                        </div>

                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading}
                            style={{ marginTop: "8px" }}
                        >
                            {loading ? "Creating account..." : "Create Account →"}
                        </button>
                    </form>

                    <p className="auth-footer-text">
                        Already have an account?{" "}
                        <Link to="/login">Sign in here</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;
