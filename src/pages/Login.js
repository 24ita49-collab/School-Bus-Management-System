import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";

function Login() {
    const navigate = useNavigate();

    const [admin, setAdmin] = useState({
        username: "",
        password: ""
    });

    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");
    const [loading, setLoading] = useState(false);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const handleChange = (e) => {
        setAdmin({
            ...admin,
            [e.target.name]: e.target.value
        });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!admin.username || !admin.password) {
            showToast("Please enter your credentials", "warning");
            return;
        }

        setLoading(true);
        try {
            const response = await api.post("/Admin/login", admin);
            showToast(response.data.message || "Login successful!");
            localStorage.setItem("isLoggedIn", "true");
            setTimeout(() => {
                navigate("/dashboard");
            }, 800);
        } catch (error) {
            console.error("Login failed:", error);
            showToast("Invalid Username or Password", "danger");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page-custom">
            {/* Glowing background blobs */}
            <div className="glow-blob-1"></div>
            <div className="glow-blob-2"></div>

            {/* Toast Alerts */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : toastType === "warning" ? "⚠️" : "❌"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            <div className="login-card-custom">
                <div className="login-icon-custom">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M4 18V8.5C4 6.01472 6.01472 4 8.5 4H15.5C17.9853 4 20 6.01472 20 8.5V18C20 19.6569 18.6569 21 17 21H7C5.34315 21 4 19.6569 4 18Z" stroke="currentColor" strokeWidth="2.5"/>
                        <path d="M6 14H18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
                        <circle cx="8" cy="18" r="1.5" fill="currentColor"/>
                        <circle cx="16" cy="18" r="1.5" fill="currentColor"/>
                    </svg>
                </div>

                <h2 className="login-title-custom">School Bus</h2>
                <h3 className="login-title-custom" style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text-muted)' }}>Management System</h3>
                <p className="login-subtitle-custom">Administrator Login Portal</p>

                <form onSubmit={handleLogin}>
                    <div className="login-form-group">
                        <label>Username</label>
                        <input
                            type="text"
                            name="username"
                            className="login-input-custom"
                            placeholder="Enter administrative username"
                            value={admin.username}
                            onChange={handleChange}
                            autoComplete="username"
                        />
                    </div>

                    <div className="login-form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            name="password"
                            className="login-input-custom"
                            placeholder="Enter system security password"
                            value={admin.password}
                            onChange={handleChange}
                            autoComplete="current-password"
                        />
                    </div>

                    <button type="submit" className="login-btn-gradient" disabled={loading}>
                        {loading ? "Authenticating..." : "Login to System"}
                    </button>
                </form>

                <a href="#forgot" onClick={(e) => { e.preventDefault(); showToast("Reset link dispatched to system email.", "warning"); }} className="login-link-forgot">
                    Forgot Administrative Password?
                </a>

                {/* switch portals */}
                <div className="login-portal-change">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <Link to="/parent-login" className="login-portal-link">
                            👨‍👩‍👧 Parent Login
                        </Link>
                        <Link to="/driver-login" className="login-portal-link">
                            👨‍✈️ Driver Login
                        </Link>
                    </div>
                </div>

                <div className="text-muted small mt-4" style={{ fontSize: '11px', opacity: 0.6 }}>
                    © 2026 School Bus Management System. All rights reserved.
                </div>
            </div>
        </div>
    );
}

export default Login;