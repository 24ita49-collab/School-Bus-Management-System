import { useEffect, useState } from "react";
import api from "../services/api";

function Notifications() {
    const [history, setHistory] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);

    const [selectedAlert, setSelectedAlert] = useState(null);
    const [showViewModal, setShowViewModal] = useState(false);

    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    useEffect(() => {
        loadHistory();
        const interval = setInterval(() => {
            loadHistory();
        }, 4000); // Live update feed
        return () => clearInterval(interval);
    }, []);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadHistory = async () => {
        try {
            const response = await api.get("/Notification/history");
            setHistory(response.data);
        } catch (error) {
            console.error("Error loading notification history:", error);
        } finally {
            setLoading(false);
        }
    };

    const deleteAlert = async (id) => {
        const confirmDelete = window.confirm("Delete this notification history record?");
        if (!confirmDelete) return;

        try {
            await api.delete(`/Notification/${id}`);
            showToast("Alert record deleted", "warning");
            loadHistory();
        } catch (error) {
            console.error(error);
            showToast("Failed to delete alert record", "danger");
        }
    };

    // Helper to parse bus stops from alert message
    const parseCurrentStop = (title, message) => {
        if (!message) return "N/A";
        
        // Extract reached stop (e.g. Singanallur)
        const reachedMatch = message.match(/reached\s+([^.]+)/);
        if (reachedMatch) {
            return reachedMatch[1].trim();
        }

        // Fallbacks
        if (message.includes("arrived at your child's boarding stop")) {
            const boardingMatch = message.match(/boarding stop\s+\(([^)]+)\)/);
            return boardingMatch ? boardingMatch[1].trim() : "Boarding Stop";
        }
        if (message.includes("safely reached")) {
            return "School (KIT)";
        }
        return "N/A";
    };

    const filteredHistory = history.filter(item => {
        const query = searchQuery.toLowerCase();
        return (
            item.studentName.toLowerCase().includes(query) ||
            item.busNumber.toLowerCase().includes(query) ||
            item.title.toLowerCase().includes(query)
        );
    });

    if (loading) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Admin</span> / <span className="breadcrumb-item-active">Notifications Monitoring</span>
                </div>
                <div className="skeleton-box" style={{ height: '350px', borderRadius: '18px' }}></div>
            </div>
        );
    }

    return (
        <div className="container-fluid animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            
            {/* Toast Alerts */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : toastType === "warning" ? "⚠️" : "❌"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Breadcrumb Header */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin Portal</span> / <span className="breadcrumb-item-active">Notification Monitor</span>
                    </div>
                    <h2 className="fw-bold text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        🔔 Parent Notifications Dispatch Desk
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        View live logs of automatic proximity warnings and alerts dispatched to student guardians.
                    </p>
                </div>
            </div>

            {/* Search filter bar */}
            <div className="card-custom">
                <div className="row g-3 align-items-center">
                    <div className="col-md-8">
                        <label className="form-label-custom">Search Alert Registry</label>
                        <input 
                            type="text" 
                            className="form-control-custom" 
                            placeholder="Search by Student Name, Bus Number, or alert title..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="col-md-4 text-end mt-4">
                        <span className="text-muted small">
                            Total Dispatched: <strong>{filteredHistory.length} Alerts</strong>
                        </span>
                    </div>
                </div>
            </div>

            {/* ADMIN MONITORING TABLE */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    <table className="table-custom">
                        <thead>
                            <tr>
                                <th>Student Name</th>
                                <th>Bus Number</th>
                                <th>Notification Type</th>
                                <th>Date</th>
                                <th>Time</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'center' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredHistory.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-5 text-muted">
                                        No dispatched alerts found in database logs.
                                    </td>
                                </tr>
                            ) : (
                                filteredHistory.map(item => {
                                    const displayType = item.notificationType || item.title || "Bus Update";
                                    const displayDate = item.date || (item.createdDate ? new Date(item.createdDate).toLocaleDateString() : "N/A");
                                    const displayTime = item.time || (item.createdDate ? new Date(item.createdDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "N/A");
                                    const displayStatus = item.status || (item.isRead ? "Read" : "Unread");
                                    const isReadStatus = displayStatus.toLowerCase() === "read";

                                    return (
                                        <tr key={item.notificationId}>
                                            <td className="fw-bold text-white">{item.studentName}</td>
                                            <td><span className="chip" style={{ fontSize: '12px', margin: 0 }}>{item.busNumber}</span></td>
                                            <td style={{ color: '#3B82F6', fontSize: '13px', fontWeight: '500' }}>{displayType}</td>
                                            <td style={{ color: '#CBD5E1', fontSize: '13px' }}>{displayDate}</td>
                                            <td style={{ color: '#CBD5E1', fontSize: '13px' }}>{displayTime}</td>
                                            <td>
                                                <div className="d-flex align-items-center gap-2">
                                                    <span className="badge-custom badge-success" style={{ fontSize: '10px' }}>
                                                        SENT
                                                    </span>
                                                    <span className={`badge-custom badge-${isReadStatus ? 'info' : 'warning'}`} style={{ fontSize: '10px' }}>
                                                        {displayStatus.toUpperCase()}
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="d-flex justify-content-center gap-2">
                                                    <button 
                                                        className="action-btn-custom action-btn-info"
                                                        onClick={() => {
                                                            setSelectedAlert(item);
                                                            setShowViewModal(true);
                                                        }}
                                                    >
                                                        👁️
                                                    </button>
                                                    <button 
                                                        className="action-btn-custom action-btn-danger"
                                                        onClick={() => deleteAlert(item.notificationId)}
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* DETAILS POPUP MODAL */}
            {showViewModal && selectedAlert && (
                <div className="modal-backdrop-custom">
                    <div className="modal-content-custom animate-zoom-in" style={{ maxWidth: '500px' }}>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h3 className="fw-bold text-white mb-0" style={{ fontSize: '19px' }}>👁️ Alert Dispatch File</h3>
                            <button className="btn-close-custom" onClick={() => setShowViewModal(false)}>✕</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <span className="badge-custom badge-primary" style={{ marginRight: '6px' }}>{selectedAlert.title}</span>
                                <span className="badge-custom badge-success">Sent to Parent</span>
                            </div>
                            
                            <div className="card-custom" style={{ background: 'rgba(255,255,255,0.02)', padding: '16px' }}>
                                <div className="small text-muted mb-1">DISPATCHED MESSAGE</div>
                                <div className="text-white" style={{ fontSize: '14px', lineHeight: '1.5' }}>{selectedAlert.message}</div>
                            </div>

                            <div className="row g-3">
                                <div className="col-6">
                                    <div className="small text-muted">STUDENT NAME</div>
                                    <div className="text-white mt-1">{selectedAlert.studentName}</div>
                                </div>
                                <div className="col-6">
                                    <div className="small text-muted">PARENT PHONE</div>
                                    <div className="text-white mt-1">{selectedAlert.parentPhone}</div>
                                </div>

                                <div className="col-6">
                                    <div className="small text-muted">BUS NUMBER</div>
                                    <div className="text-white mt-1">{selectedAlert.busNumber}</div>
                                </div>
                                <div className="col-6">
                                    <div className="small text-muted">ASSIGNED STOP</div>
                                    <div className="text-white mt-1">{selectedAlert.boardingStop}</div>
                                </div>
                            </div>
                        </div>
                        <div className="d-flex justify-content-end mt-4">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowViewModal(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Notifications;