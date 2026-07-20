import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function ParentNotifications() {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [selectedNotification, setSelectedNotification] = useState(null);
    const [showViewModal, setShowViewModal] = useState(false);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    // Metadata details for rating redirect
    const [studentDetails, setStudentDetails] = useState(null);
    const [busDetails, setBusDetails] = useState(null);
    const [submittedReviews, setSubmittedReviews] = useState([]);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadNotifications = async () => {
        try {
            const studentId = localStorage.getItem("parentStudentId");
            if (!studentId) return;

            const response = await api.get(`/Parent/notifications/${studentId}`);
            setNotifications(response.data);
        } catch (error) {
            console.error("Error loading parent notifications:", error);
        }
    };

    const loadReviewContexts = async () => {
        try {
            const studentId = localStorage.getItem("parentStudentId");
            if (!studentId) return;

            // Fetch student
            const studentRes = await api.get(`/Students/${studentId}`);
            setStudentDetails(studentRes.data);

            if (studentRes.data.busId) {
                // Fetch bus matching student bus
                const busRes = await api.get(`/Buses/${studentRes.data.busId}`);
                setBusDetails(busRes.data);
            }

            // Fetch all submitted reviews
            const reviewsRes = await api.get("/DriverReview/reviews").catch(() => ({ data: [] }));
            setSubmittedReviews(reviewsRes.data);
        } catch (error) {
            console.error("Error fetching review context parameters:", error);
        }
    };

    useEffect(() => {
        loadNotifications();
        loadReviewContexts();
        const interval = setInterval(() => {
            loadNotifications();
        }, 3000); // Poll every 3 seconds for instant refresh
        return () => clearInterval(interval);
    }, []);

    const markAsRead = async (id) => {
        try {
            await api.put(`/Notification/read/${id}`);
            showToast("Notification marked as read");
            loadNotifications();
        } catch (error) {
            console.error(error);
            showToast("Failed to update status", "danger");
        }
    };

    const deleteNotification = async (id) => {
        const confirmDel = window.confirm("Are you sure you want to delete this notification?");
        if (!confirmDel) return;

        try {
            await api.delete(`/Notification/${id}`);
            showToast("Notification deleted", "warning");
            loadNotifications();
        } catch (error) {
            console.error(error);
            showToast("Failed to delete notification", "danger");
        }
    };

    // Helper parser to extract rich metadata fields from notifications
    const parseNotification = (n) => {
        const title = n.title || "Bus Update";
        const message = n.message || "";
        
        const details = {
            id: n.notificationId,
            title: title,
            message: message,
            studentName: "Your Child",
            busNumber: "N/A",
            driverName: "N/A",
            currentStop: "N/A",
            boardingStop: "N/A",
            destination: "Karpagam Institute of Technology, Coimbatore", // Default Destination
            date: "N/A",
            time: "N/A",
            statusText: "Success",
            statusColor: "success", // success, primary (bus update), warning (traffic alert), danger (emergency)
            icon: "🔔",
            isRead: n.isRead,
            isTripCompleted: false
        };

        // Extract Date and Time from CreatedDate
        if (n.createdDate) {
            const d = new Date(n.createdDate);
            details.date = d.toLocaleDateString();
            details.time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }

        // 1. Resolve Student Name from message
        const studentNameMatch = message.match(/Student\s+Name:\s*([^\n\r]+)/i);
        if (studentNameMatch) {
            details.studentName = studentNameMatch[1].trim();
        } else {
            const childMatch = message.match(/child\s+\(?([^)]+)\)?/i);
            if (childMatch) {
                details.studentName = childMatch[1].replace(/[()]/g, "").trim();
            }
        }

        // 2. Resolve metadata fields from message text
        const busMatch = message.match(/Bus\s+Number:\s*([^\n\r]+)/i) || message.match(/Bus:\s*([^,]+)/) || message.match(/Bus\s+\(([^)]+)\)/i);
        const driverMatch = message.match(/Driver:\s*([^,]+)/) || message.match(/Driver\s+\(([^)]+)\)/i);
        const currentStopMatch = message.match(/CurrentStop:\s*([^,]+)/) || message.match(/CurrentLocation:\s*([^,]+)/) || message.match(/reached\s+([^,.]+)/);
        
        const boardingStopMatch = message.match(/Assigned\s+Stop:\s*([^\n\r]+)/i) ||
                                   message.match(/BoardingStop:\s*([^,]+)/) || 
                                   message.match(/Boarding\s+Stop:\s*([^\n\r]+)/i) || 
                                   message.match(/boarding stop\s+\(([^)]+)\)/) || 
                                   message.match(/from\s+\(([^)]+)\)\s+at/);
                                   
        const etaMatch = message.match(/ETA:\s*([^,]+)/) || message.match(/ExpectedArrival:\s*([^,]+)/);
        
        const dropStopMatch = message.match(/Drop\s+Stop:\s*([^\n\r]+)/i) ||
                               message.match(/DropStop:\s*([^,]+)/) || 
                               message.match(/dropped at the destination\s+\(([^)]+)\)/) ||
                               message.match(/safely dropped at\s+\(([^)]+)\)\s+at/);

        if (busMatch) details.busNumber = busMatch[1].trim();
        if (driverMatch) details.driverName = driverMatch[1].trim();
        if (currentStopMatch) details.currentStop = currentStopMatch[1].trim();
        if (boardingStopMatch) details.boardingStop = boardingStopMatch[1].trim();
        if (etaMatch) details.eta = etaMatch[1].trim();
        if (dropStopMatch) {
            details.destination = dropStopMatch[1].trim();
            details.boardingStop = dropStopMatch[1].trim();
        }

        // Overwrite/fallback with joined database values directly if available
        if (n.busNumber && n.busNumber !== "N/A") details.busNumber = n.busNumber;
        if (n.driverName && n.driverName !== "N/A") details.driverName = n.driverName;

        // Fallback for Bus Number if labels are absent
        if (details.busNumber === "N/A") {
            const simpleBus = message.match(/bus\s+([A-Z0-9]+)/i);
            if (simpleBus) details.busNumber = simpleBus[1].trim();
        }

        // 3. Map Notification Categories (Title, Status Text, Color, Icon)
        const t = title.toLowerCase();
        if (t.includes("boarded")) {
            details.icon = "🚌";
            details.statusText = "🟢 Boarded Successfully";
            details.statusColor = "success";
        } else if (t.includes("started") || t.includes("bus started")) {
            details.icon = "🚌";
            details.statusText = "Bus Started";
            details.statusColor = "primary";
        } else if (t.includes("absent") || t.includes("student absent")) {
            details.icon = "❌";
            details.statusText = "Student Absent";
            details.statusColor = "danger";
        } else if (t.includes("approaching")) {
            details.icon = "📍";
            details.statusText = "🔵 Bus Approaching";
            details.statusColor = "primary"; // Bus Update
        } else if (t.includes("delay") || t.includes("traffic")) {
            details.icon = "🚦";
            details.statusText = "Traffic Alert";
            details.statusColor = "warning"; // Traffic Alert
        } else if (t.includes("arrived")) {
            details.icon = "🚌";
            details.statusText = "Bus Arrived";
            details.statusColor = "success"; // Success
        } else if (t.includes("reached school") || t.includes("school")) {
            details.icon = "🏫";
            details.statusText = "Reached School";
            details.statusColor = "success"; // Success
            details.destination = "Karpagam Institute of Technology, Coimbatore";
            details.isTripCompleted = true;
        } else if (t.includes("dropped") || t.includes("dropped safely")) {
            details.icon = "🏠";
            details.statusText = "Dropped Safely";
            details.statusColor = "success"; // Success
            details.isTripCompleted = true;
        } else if (t.includes("emergency") || t.includes("alert")) {
            details.icon = "🚨";
            details.statusText = "Emergency";
            details.statusColor = "danger"; // Emergency
        } else {
            details.icon = "🔔";
            details.statusText = "Bus Update";
            details.statusColor = "primary";
        }

        return details;
    };

    const hasReviewedTrip = (notificationId) => {
        return submittedReviews.some(r => r.tripId === notificationId);
    };

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return (
        <div className="container-fluid animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Toast Alerts */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : toastType === "warning" ? "⚠️" : "❌"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Header section with bell unread count */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Parent Portal</span> / <span className="breadcrumb-item-active">Notifications Center</span>
                    </div>
                    <h2 className="fw-bold text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        🔔 Parent Alerts Hub
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Track real-time bus proximity alerts, boarding countdowns, delays, and arrivals.
                    </p>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <span className="badge-custom badge-success" style={{ fontSize: '13px', padding: '6px 12px' }}>
                        {unreadCount} Unread Notifications
                    </span>
                </div>
            </div>

            {/* NOTIFICATION CARDS LIST */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {notifications.length === 0 ? (
                    <div className="card-custom text-center py-5 text-muted">
                        <div style={{ fontSize: '40px', marginBottom: '10px' }}>📭</div>
                        <h4 className="text-white fw-bold">No Alerts Registry</h4>
                        <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>
                            You will receive automatic alerts when your child's bus transitions states along the route.
                        </p>
                    </div>
                ) : (
                    notifications.map(item => {
                        const parsed = parseNotification(item);
                        return (
                            <div 
                                key={item.notificationId} 
                                className={`card-custom ${!parsed.isRead ? 'border-primary' : ''}`}
                                style={{
                                    borderLeft: !parsed.isRead ? '4px solid #3B82F6' : '1px solid rgba(255, 255, 255, 0.08)',
                                    background: !parsed.isRead ? 'rgba(59, 130, 246, 0.05)' : 'rgba(255, 255, 255, 0.03)',
                                    padding: '20px'
                                }}
                            >
                                <div className="d-flex justify-content-between align-items-start gap-3">
                                    <div style={{ display: 'flex', gap: '16px' }}>
                                        <div style={{ 
                                            fontSize: '28px', 
                                            width: '50px', 
                                            height: '50px', 
                                            borderRadius: '12px', 
                                            background: 'rgba(255,255,255,0.03)', 
                                            display: 'flex', 
                                            alignItems: 'center', 
                                            justifyContent: 'center' 
                                        }}>
                                            {parsed.icon}
                                        </div>
                                        <div>
                                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                                <h4 className="fw-bold text-white mb-0" style={{ fontSize: '16px' }}>
                                                    {parsed.title}
                                                </h4>
                                                
                                                {/* Category status badge */}
                                                <span className={`badge-custom badge-${parsed.statusColor}`} style={{ fontSize: '10px', padding: '2px 8px' }}>
                                                    {parsed.statusText}
                                                </span>

                                                {!parsed.isRead && (
                                                    <span className="badge-custom badge-warning" style={{ fontSize: '10px', padding: '2px 6px' }}>
                                                        NEW
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-white mt-2 mb-3" style={{ fontSize: '14px', lineHeight: '1.5' }}>
                                                {parsed.message}
                                            </p>
                                            
                                            {/* Metadata chips layout */}
                                            <div className="d-flex flex-wrap gap-2">
                                                <span className="chip" style={{ fontSize: '11px', margin: 0 }}>
                                                    Student: {parsed.studentName}
                                                </span>
                                                <span className="chip" style={{ fontSize: '11px', margin: 0 }}>
                                                    Bus: {parsed.busNumber}
                                                </span>
                                                <span className="chip" style={{ fontSize: '11px', margin: 0 }}>
                                                    Driver: {parsed.driverName}
                                                </span>
                                                {parsed.currentStop !== "N/A" && (
                                                    <span className="chip" style={{ fontSize: '11px', margin: 0, color: '#A855F7' }}>
                                                        Current Stop: {parsed.currentStop}
                                                    </span>
                                                )}
                                                {parsed.boardingStop !== "N/A" && (
                                                    <span className="chip" style={{ fontSize: '11px', margin: 0, color: '#3B82F6' }}>
                                                        {parsed.title.toLowerCase().includes("drop") ? "Drop Stop" : "Boarding Stop"}: {parsed.boardingStop}
                                                    </span>
                                                )}
                                                <span className="chip" style={{ fontSize: '11px', margin: 0, color: '#10B981' }}>
                                                    Destination: {parsed.destination}
                                                </span>
                                            </div>

                                            {/* RATE DRIVER TRIP COMPLETED ACTION BUTTON */}
                                            {parsed.isTripCompleted && studentDetails && busDetails && (
                                                <div className="mt-3">
                                                    {hasReviewedTrip(item.notificationId) ? (
                                                        <span className="badge-custom badge-success d-inline-flex align-items-center gap-1" style={{ fontSize: '12px', padding: '6px 12px', margin: 0 }}>
                                                            🟢 Review Submitted
                                                        </span>
                                                    ) : (
                                                        <button 
                                                            className="btn-custom btn-custom-primary d-inline-flex align-items-center gap-2"
                                                            style={{ padding: '6px 14px', fontSize: '13px' }}
                                                            onClick={() => navigate(`/parent-rate-driver?tripId=${item.notificationId}&studentId=${studentDetails.studentId}&busId=${studentDetails.busId}&driverId=${busDetails.driverId}`)}
                                                        >
                                                            ⭐ Rate Driver
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    {/* Action controls */}
                                    <div className="d-flex flex-column gap-2 text-end">
                                        <span className="text-muted small" style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                                            {parsed.date} {parsed.time}
                                        </span>
                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button 
                                                className="action-btn-custom action-btn-info" 
                                                title="View Alert File"
                                                onClick={() => {
                                                    setSelectedNotification(parsed);
                                                    setShowViewModal(true);
                                                }}
                                            >
                                                👁️
                                            </button>
                                            {!parsed.isRead && (
                                                <button 
                                                    className="action-btn-custom action-btn-success" 
                                                    title="Mark as Read"
                                                    onClick={() => markAsRead(item.notificationId)}
                                                >
                                                    ✓
                                                </button>
                                            )}
                                            <button 
                                                className="action-btn-custom action-btn-danger" 
                                                title="Delete Alert"
                                                onClick={() => deleteNotification(item.notificationId)}
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* DETAIL MODAL DIALOG POPUP */}
            {showViewModal && selectedNotification && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom">
                        <div className="modal-header-custom">
                            <h4 className="fw-bold mb-0 text-white">
                                {selectedNotification.icon} {selectedNotification.title}
                            </h4>
                            <button className="close-btn-custom" onClick={() => setShowViewModal(false)}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            <div className="d-flex flex-column gap-3">
                                <div>
                                    <label className="text-muted small">Alert Message Context</label>
                                    <p className="text-white mt-1 mb-0" style={{ fontSize: '15px', lineHeight: '1.6' }}>
                                        {selectedNotification.message}
                                    </p>
                                </div>
                                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '15px' }}>
                                    <label className="text-muted small mb-2 d-block">Tracking Parameters Registry</label>
                                    <div className="d-flex flex-column gap-2">
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">Student Name:</span>
                                            <span className="driver-detail-value">{selectedNotification.studentName}</span>
                                        </div>
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">Assigned Vehicle Fleet:</span>
                                            <span className="driver-detail-value" style={{ color: '#3B82F6' }}>Bus {selectedNotification.busNumber}</span>
                                        </div>
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">Assigned Driver name:</span>
                                            <span className="driver-detail-value">{selectedNotification.driverName}</span>
                                        </div>
                                        {selectedNotification.currentStop !== "N/A" && (
                                            <div className="driver-detail-row">
                                                <span className="driver-detail-label">Reported Location Node:</span>
                                                <span className="driver-detail-value" style={{ color: '#A855F7' }}>📍 {selectedNotification.currentStop}</span>
                                            </div>
                                        )}
                                        {selectedNotification.boardingStop !== "N/A" && (
                                            <div className="driver-detail-row">
                                                <span className="driver-detail-label">
                                                    {selectedNotification.title.toLowerCase().includes("drop") ? "Child Drop Node" : "Child Boarding Node"}:
                                                </span>
                                                <span className="driver-detail-value" style={{ color: '#3B82F6' }}>📍 {selectedNotification.boardingStop}</span>
                                            </div>
                                        )}
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">Destination Terminus:</span>
                                            <span className="driver-detail-value" style={{ color: '#10B981' }}>{selectedNotification.destination}</span>
                                        </div>
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">
                                                {selectedNotification.title.toLowerCase().includes("drop") ? "Drop Time" : "Boarding Time"}:
                                            </span>
                                            <span className="driver-detail-value">{selectedNotification.time}</span>
                                        </div>
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">Current Date:</span>
                                            <span className="driver-detail-value">{selectedNotification.date}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowViewModal(false)}>
                                Close View
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default ParentNotifications;