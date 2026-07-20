import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";

function DriverLogin() {
    const navigate = useNavigate();

    const [driver, setDriver] = useState({
        phone: "",
        licenseNo: ""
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
        setDriver({
            ...driver,
            [e.target.name]: e.target.value
        });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!driver.phone || !driver.licenseNo) {
            showToast("Please enter your Phone and License Number", "warning");
            return;
        }

        setLoading(true);
        try {
            const response = await api.post("/Drivers/login", driver);
            showToast("Driver authentication successful");
            localStorage.setItem("driverId", response.data.driverId);
            setTimeout(() => {
                navigate("/driver-dashboard");
            }, 800);
        } catch (error) {
            console.error("Driver login error:", error);
            showToast("Invalid Phone Number or License Number", "danger");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page-custom">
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
                <div className="login-icon-custom" style={{ color: '#F59E0B', background: 'rgba(245, 158, 11, 0.15)', border: '2px solid rgba(245, 158, 11, 0.2)' }}>
                    🚌
                </div>

                <h2 className="login-title-custom">Driver Login</h2>
                <p className="login-subtitle-custom">School Bus Management System</p>

                <form onSubmit={handleLogin}>
                    <div className="login-form-group">
                        <label>Driver ID</label>
                        <input
                            type="text"
                            name="phone"
                            className="login-input-custom"
                            placeholder="Enter Driver ID (Phone Number)"
                            value={driver.phone}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="login-form-group">
                        <label>License Number</label>
                        <input
                            type="text"
                            name="licenseNo"
                            className="login-input-custom"
                            placeholder="Enter License Number"
                            value={driver.licenseNo}
                            onChange={handleChange}
                        />
                    </div>

                    <button type="submit" className="login-btn-gradient" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>

                <div className="login-portal-change">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <Link to="/login" className="login-portal-link">
                            💼 Admin Login
                        </Link>
                        <Link to="/parent-login" className="login-portal-link">
                            👨‍👩‍👧 Parent Login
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

export default DriverLogin;