import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";

function ParentLogin() {
    const navigate = useNavigate();

    const [parent, setParent] = useState({
        studentId: "",
        parentPhone: ""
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
        setParent({
            ...parent,
            [e.target.name]: e.target.value
        });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!parent.studentId || !parent.parentPhone) {
            showToast("Please fill in Student ID and Guardian Phone", "warning");
            return;
        }

        setLoading(true);
        try {
            const response = await api.post("/Parent/login", parent);
            showToast(response.data.message || "Parent authentication successful");
            localStorage.setItem("parentStudentId", parent.studentId);
            setTimeout(() => {
                navigate("/parent-dashboard");
            }, 800);
        } catch (error) {
            console.error("Parent login error:", error);
            showToast("Invalid Student ID or Parent Phone", "danger");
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
                <div className="login-icon-custom" style={{ color: '#22C55E', background: 'rgba(34, 197, 94, 0.15)', border: '2px solid rgba(34, 197, 94, 0.2)' }}>
                    👨‍👩‍👦
                </div>

                <h2 className="login-title-custom">Parent Login</h2>
                <p className="login-subtitle-custom">School Bus Management System</p>

                <form onSubmit={handleLogin}>
                    <div className="login-form-group">
                        <label>Student ID</label>
                        <input
                            type="number"
                            name="studentId"
                            className="login-input-custom"
                            placeholder="Enter Student ID"
                            value={parent.studentId}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="login-form-group">
                        <label>Parent Phone Number</label>
                        <input
                            type="text"
                            name="parentPhone"
                            className="login-input-custom"
                            placeholder="Enter Parent Phone Number"
                            value={parent.parentPhone}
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

export default ParentLogin;