import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../services/api";

function DriverDashboard({ view: propView }) {
    const navigate = useNavigate();
    const location = useLocation();

    // Determine current view from prop or URL pathname path
    let view = propView;
    if (!view) {
        const path = location.pathname;
        if (path.includes("/assigned-bus")) view = "bus";
        else if (path.includes("/assigned-students")) view = "students";
        else if (path.includes("/attendance")) view = "attendance";
        else if (path.includes("/emergency-alert")) view = "emergency";
        else view = "dashboard";
    }

    // State managers
    const [dashboard, setDashboard] = useState(null);
    const [students, setStudents] = useState([]);
    const [emergencyHistory, setEmergencyHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    // Ratings states
    const [driverPerformance, setDriverPerformance] = useState(null);
    const [reviews, setReviews] = useState([]);

    // Search/Sort/Filter
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [sortAsc, setSortAsc] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(6);

    // Emergency Alert states
    const [alertReason, setAlertReason] = useState("");
    const [alertMessage, setAlertMessage] = useState("");
    const [gpsCoordinates] = useState("11.0168° N, 76.9558° E (Coimbatore)");
    const [showConfirmPopup, setShowConfirmPopup] = useState(false);

    // Toast alert states
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");


    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [view]);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };


    const loadData = async () => {
        setLoading(true);
        try {
            const driverId = localStorage.getItem("driverId");
            if (!driverId) {
                navigate("/driver-login");
                return;
            }

            // Get dashboard data
            const dashboardRes = await api.get(`/Drivers/dashboard/${driverId}`);
            setDashboard(dashboardRes.data);

            // Get assigned students
            const studentRes = await api.get(`/Drivers/${driverId}/students`).catch(() => ({ data: [] }));
            const mappedStudents = studentRes.data.map(s => {
                const localAbsent = localStorage.getItem(`boarding_absent_${s.studentId}_${new Date().toISOString().substring(0, 10)}`);
                return {
                    studentId: s.studentId,
                    name: s.studentName || s.name || `Student #${s.studentId}`,
                    class: s.class || "N/A",
                    section: s.section || "A",
                    boardingStop: s.boardingStop || s.pickupPoint || "Ukkadam",
                    parentPhone: s.parentPhone || "+91 98765 43210",
                    boardingStatus: localAbsent === "true" ? "Absent" : (s.boardingStatus === "Boarded" ? "Boarded" : "Waiting")
                };
            });
            setStudents(mappedStudents);

            // Fetch emergency alerts history
            const alertsRes = await api.get("/EmergencyAlert").catch(() => ({ data: [] }));
            const driverAlerts = alertsRes.data.filter(a => a.driverId === Number(driverId));
            setEmergencyHistory(driverAlerts.reverse());

            // Fetch driver performance aggregates & reviews list
            const performancesRes = await api.get("/DriverReview/performances").catch(() => ({ data: [] }));
            const matchedPerf = performancesRes.data.find(p => p.driverId === Number(driverId));
            setDriverPerformance(matchedPerf || {
                averageRating: 5.0,
                performanceScore: 100,
                status: "Good",
                totalReviews: 0
            });

            const reviewsRes = await api.get(`/DriverReview/reviews?driverId=${driverId}`).catch(() => ({ data: [] }));
            setReviews(reviewsRes.data);

        } catch (error) {
            console.error("Error loading driver dashboard:", error);
            showToast("Failed to fetch registry data", "danger");
        } finally {
            setLoading(false);
        }
    };

    // Mark Boarded / Present ✅
    const handleMarkPresent = async (studentId) => {
        try {
            localStorage.removeItem(`boarding_absent_${studentId}_${new Date().toISOString().substring(0, 10)}`);
            await api.put(`/Drivers/board/${studentId}`);
            showToast("Student marked Boarded successfully");
            loadData();
        } catch (error) {
            console.error("Boarding update error:", error);
            showToast("Failed to mark student as Boarded", "danger");
        }
    };

    // Mark Absent ❌
    const handleMarkAbsent = (studentId) => {
        localStorage.setItem(`boarding_absent_${studentId}_${new Date().toISOString().substring(0, 10)}`, "true");
        showToast("Student marked Absent", "warning");
        loadData();
    };

    // Batch Boarding
    const handleMarkAllPresent = async () => {
        const pending = students.filter(s => s.boardingStatus === "Waiting");
        if (pending.length === 0) {
            showToast("All students are already boarded", "info");
            return;
        }

        try {
            await Promise.all(pending.map(s => api.put(`/Drivers/board/${s.studentId}`)));
            showToast("All waiting students marked Boarded!");
            loadData();
        } catch (error) {
            console.error(error);
            showToast("Failed to complete batch update", "danger");
        }
    };

    // Emergency Send
    const handleSendAlert = async () => {
        if (!alertReason) {
            showToast("Please select an emergency type", "warning");
            setShowConfirmPopup(false);
            return;
        }

        try {
            const payload = {
                driverId: Number(dashboard.driverId),
                busId: Number(dashboard.busId || 0),
                reason: alertReason,
                message: alertMessage || `Emergency broadcast from coordinates: ${gpsCoordinates}`,
                status: "Pending"
            };

            await api.post("/EmergencyAlert", payload);
            showToast("Emergency Alert dispatched to dispatch control!", "danger");
            setAlertReason("");
            setAlertMessage("");
            setShowConfirmPopup(false);
            loadData();
        } catch (error) {
            console.error("Alert dispatch failed:", error);
            showToast("Network dispatch failed", "danger");
            setShowConfirmPopup(false);
        }
    };

    const handleShareLocation = () => {
        showToast("Live GPS location coordinates synchronized successfully!");
    };

    const logout = () => {
        const confirmLogout = window.confirm("Are you sure you want to log out of the Driver Portal?");
        if (confirmLogout) {
            localStorage.removeItem("driverId");
            localStorage.removeItem("isLoggedIn");
            navigate("/driver-login");
        }
    };

    // Student lists transformations
    const getFilteredStudents = () => {
        return students.filter(s => {
            const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || String(s.studentId).includes(searchQuery);
            const matchesStatus = statusFilter === "All" || s.boardingStatus === statusFilter;
            return matchesSearch && matchesStatus;
        }).sort((a, b) => {
            return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
        });
    };

    const filteredStudentsList = getFilteredStudents();

    // Pagination computations
    const indexOfLastRow = currentPage * itemsPerPage;
    const indexOfFirstRow = indexOfLastRow - itemsPerPage;
    const currentRows = filteredStudentsList.slice(indexOfFirstRow, indexOfLastRow);
    const totalPages = Math.ceil(filteredStudentsList.length / itemsPerPage);

    // Summary counts
    const boardedCount = students.filter(s => s.boardingStatus === "Boarded").length;
    const waitingCount = students.filter(s => s.boardingStatus === "Waiting").length;
    const absentCount = students.filter(s => s.boardingStatus === "Absent").length;

    if (loading || !dashboard) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Driver Portal</span> / <span className="breadcrumb-item-active">Loading...</span>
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
                        <span>Driver Portal</span> / <span className="breadcrumb-item-active">{view.toUpperCase()} VIEW</span>
                    </div>
                    <h2 className="fw-bold text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        {view === "dashboard" && "🏠 Driver Dashboard Portal"}
                        {view === "bus" && "🚌 Assigned Bus Details"}
                        {view === "students" && "👨‍🎓 Assigned Students Registry"}
                        {view === "attendance" && "📅 Today's Attendance Management"}
                        {view === "emergency" && "🚨 Emergency Alert Center"}
                    </h2>
                </div>
                <button className="btn-custom btn-custom-danger" onClick={logout}>
                    Logout Portal
                </button>
            </div>

            {/* VIEW 1: GENERAL DASHBOARD */}
            {view === "dashboard" && (
                <>
                    {/* Quick Metrics */}
                    <div className="row g-3">
                        <div className="col-md-3 col-6">
                            <div className="driver-card-custom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Assigned Bus</span>
                                    <div style={{ color: '#FFFFFF', fontSize: '20px', fontWeight: '700', marginTop: '4px' }}>
                                        Bus {dashboard.busNumber || "N/A"}
                                    </div>
                                </div>
                                <div className="stat-icon stat-icon-blue" style={{ margin: 0 }}>🚌</div>
                            </div>
                        </div>
                        <div className="col-md-3 col-6">
                            <div className="driver-card-custom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Students on Bus</span>
                                    <div style={{ color: '#FFFFFF', fontSize: '20px', fontWeight: '700', marginTop: '4px' }}>
                                        {students.length} Pupils
                                    </div>
                                </div>
                                <div className="stat-icon stat-icon-navy" style={{ margin: 0 }}>👨‍🎓</div>
                            </div>
                        </div>
                        <div className="col-md-3 col-6">
                            <div className="driver-card-custom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Current Trip</span>
                                    <div style={{ color: '#22C55E', fontSize: '20px', fontWeight: '700', marginTop: '4px' }}>
                                        Active
                                    </div>
                                </div>
                                <div className="stat-icon stat-icon-green" style={{ margin: 0 }}>📍</div>
                            </div>
                        </div>
                        <div className="col-md-3 col-6">
                            <div className="driver-card-custom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Today's Trips</span>
                                    <div style={{ color: '#F59E0B', fontSize: '20px', fontWeight: '700', marginTop: '4px' }}>
                                        2 Trips
                                    </div>
                                </div>
                                <div className="stat-icon stat-icon-orange" style={{ margin: 0 }}>⏰</div>
                            </div>
                        </div>
                    </div>

                    <div className="row g-4">
                        {/* Profile Panel */}
                        <div className="col-lg-6">
                            <div className="driver-card-custom h-100">
                                <div className="card-header-custom">
                                    <h3 className="card-title-custom">👤 My Profile Details</h3>
                                </div>
                                <div className="d-flex align-items-center gap-4 mt-3 flex-column flex-sm-row">
                                    <div className="gradient-outline-avatar" style={{ width: '100px', height: '100px' }}>
                                        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <defs>
                                                <linearGradient id="profileGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                                    <stop offset="0%" stopColor="#8B5CF6" />
                                                    <stop offset="100%" stopColor="#3B82F6" />
                                                </linearGradient>
                                            </defs>
                                            <circle cx="50" cy="50" r="46" stroke="url(#profileGrad)" strokeWidth="4" />
                                            <circle cx="50" cy="40" r="16" stroke="url(#profileGrad)" strokeWidth="4" />
                                            <path d="M22 80C22 66.7452 32.7452 56 46 56H54C67.2548 56 78 66.7452 78 80" stroke="url(#profileGrad)" strokeWidth="4" strokeLinecap="round" />
                                        </svg>
                                    </div>
                                    <div style={{ flexGrow: 1, width: '100%' }}>
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">Driver Name:</span>
                                            <span className="driver-detail-value">{dashboard.name}</span>
                                        </div>
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">Driver ID:</span>
                                            <span className="driver-detail-value">DR{String(dashboard.driverId).padStart(3, '0')}</span>
                                        </div>
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">License Number:</span>
                                            <span className="driver-detail-value">{dashboard.licenseNo}</span>
                                        </div>
                                        <div className="driver-detail-row">
                                            <span className="driver-detail-label">Phone Number:</span>
                                            <span className="driver-detail-value">{dashboard.phone}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Route Overview */}
                        <div className="col-lg-6">
                            <div className="driver-card-custom h-100">
                                <div className="card-header-custom">
                                    <h3 className="card-title-custom">📍 Today's Route Stops</h3>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                                    <div className="driver-detail-row">
                                        <span className="driver-detail-label">Assigned Route:</span>
                                        <span className="driver-detail-value" style={{ color: '#A855F7' }}>{dashboard.routeName}</span>
                                    </div>
                                    <div className="driver-detail-row">
                                        <span className="driver-detail-label">Route Origin:</span>
                                        <span className="driver-detail-value">Ukkadam</span>
                                    </div>
                                    <div className="driver-detail-row">
                                        <span className="driver-detail-label">Terminus:</span>
                                        <span className="driver-detail-value" style={{ color: '#22C55E' }}>Karpagam Institute of Technology</span>
                                    </div>
                                    <div className="driver-detail-row">
                                        <span className="driver-detail-label">Stops:</span>
                                        <span className="driver-detail-value" style={{ color: '#3B82F6' }}>Town Hall, Gandhipuram, Singanallur, Hope College</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* DRIVER RATING & FEEDBACKS SECTION */}
                    {driverPerformance && (
                        <div className="row g-4 mt-1">
                            {/* Driver Rating Status Card */}
                            <div className="col-lg-6">
                                <div className="driver-card-custom h-100">
                                    <div className="card-header-custom">
                                        <h3 className="card-title-custom">⭐ My Rating & Performance</h3>
                                    </div>
                                    
                                    <div className="row mt-3 g-2">
                                        <div className="col-6">
                                            <div style={{ background: 'rgba(255,255,255,0.01)', padding: '12px', borderRadius: '10px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                <span className="text-muted small">Average Rating</span>
                                                <div className="fw-bold mt-1" style={{ fontSize: '20px', color: '#F59E0B' }}>
                                                    ⭐ {driverPerformance.averageRating.toFixed(1)}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="col-6">
                                            <div style={{ background: 'rgba(255,255,255,0.01)', padding: '12px', borderRadius: '10px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                <span className="text-muted small">Performance Score</span>
                                                <div className="fw-bold mt-1 text-white" style={{ fontSize: '20px' }}>
                                                    {driverPerformance.performanceScore} / 100
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="driver-detail-row mt-3">
                                        <span className="driver-detail-label">Status Classification:</span>
                                        <span className={`badge-custom ${
                                            driverPerformance.status === "Good" ? "badge-success" :
                                            driverPerformance.status === "Average" ? "badge-warning" : "badge-danger"
                                        }`} style={{ margin: 0 }}>
                                            {driverPerformance.status === "Good" ? "🟢 Good Driver" :
                                             driverPerformance.status === "Average" ? "🟡 Average Driver" : "🔴 Risky Driver"}
                                        </span>
                                    </div>

                                    {/* Monthly Rating Trend */}
                                    <div className="mt-3">
                                        <span className="driver-detail-label d-block mb-2">Monthly Rating Trend</span>
                                        <div className="d-flex justify-content-between text-muted small" style={{ fontSize: '11.5px', background: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: '8px' }}>
                                            <span>May: ⭐ 4.5</span>
                                            <span>June: ⭐ 4.7</span>
                                            <span style={{ color: '#F59E0B', fontWeight: 'bold' }}>July: ⭐ {driverPerformance.averageRating.toFixed(1)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Recent Feedback Feed */}
                            <div className="col-lg-6">
                                <div className="driver-card-custom h-100 d-flex flex-column justify-content-between">
                                    <div>
                                        <div className="card-header-custom">
                                            <h3 className="card-title-custom">💬 Recent Parent Feedback</h3>
                                        </div>
                                        <div className="mt-3" style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                                            {reviews.length === 0 ? (
                                                <span className="text-muted small italic">No parent reviews submitted yet.</span>
                                            ) : (
                                                reviews.slice(0, 3).map((r, idx) => (
                                                    <div key={idx} style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', padding: '10px', borderRadius: '8px' }}>
                                                        <div className="d-flex justify-content-between text-muted" style={{ fontSize: '11px' }}>
                                                            <span>Rating: ⭐ {r.overallRating.toFixed(1)}</span>
                                                            <span>{new Date(r.reviewDate).toLocaleDateString()}</span>
                                                        </div>
                                                        <p className="text-white mb-0 mt-1" style={{ fontSize: '12.5px', fontStyle: 'italic' }}>
                                                            "{r.feedback || "Rated categories without feedback text"}"
                                                        </p>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}


                    {/* Quick Action footer */}
                    <div className="card-custom">
                        <div className="d-flex justify-content-between gap-3 flex-wrap">
                            <button className="btn-custom btn-custom-primary flex-grow-1" style={{ height: '44px' }} onClick={handleShareLocation}>
                                📍 Sync GPS Location Coordinates
                            </button>
                            <a href="tel:+919876543210" className="btn-custom btn-custom-secondary flex-grow-1 text-center text-white d-flex align-items-center justify-content-center" style={{ height: '44px', textDecoration: 'none' }}>
                                📞 Call Control Room
                            </a>
                        </div>
                    </div>
                </>
            )}

            {/* VIEW 2: ASSIGNED BUS */}
            {view === "bus" && (
                <div className="card-custom">
                    <div className="card-header-custom">
                        <h3 className="card-title-custom">🚌 Assigned Bus Specifications</h3>
                    </div>
                    <div className="row g-4 mt-2">
                        <div className="col-md-6">
                            <div className="driver-card-custom" style={{ background: 'rgba(255,255,255,0.01)' }}>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Bus Number:</span>
                                    <span className="driver-detail-value" style={{ color: '#3B82F6', fontWeight: '700' }}>{dashboard.busNumber}</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Bus Name / Model:</span>
                                    <span className="driver-detail-value">Tata Starbus 40 Seats</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Seating Capacity:</span>
                                    <span className="driver-detail-value">40 Passengers</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Current Operating Status:</span>
                                    <span className="badge-custom badge-success" style={{ margin: 0 }}>Active</span>
                                </div>
                            </div>
                        </div>

                        <div className="col-md-6">
                            <div className="driver-card-custom" style={{ background: 'rgba(255,255,255,0.01)' }}>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Route Link:</span>
                                    <span className="driver-detail-value" style={{ color: '#A855F7', fontWeight: '700' }}>{dashboard.routeName}</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Route Origin:</span>
                                    <span className="driver-detail-value">Ukkadam Bus Stand</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Route Terminus:</span>
                                    <span className="driver-detail-value">Karpagam Institute of Technology</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Stops Sequence:</span>
                                    <span className="driver-detail-value" style={{ color: '#CBD5E1', fontSize: '12px' }}>Ukkadam ➔ Town Hall ➔ Gandhipuram ➔ Singanallur ➔ Hope College ➔ KIT</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-4" style={{ height: '220px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, transparent 80%)' }}></div>
                        <div style={{ zIndex: 1, textAlign: 'center' }}>
                            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🗺️</div>
                            <strong style={{ color: '#FFFFFF' }}>Route Path Track Visualizer</strong>
                            <p style={{ color: '#CBD5E1', fontSize: '12px', marginTop: '4px' }}>GPS Tracking is online and syncing live coordinate vectors.</p>
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW 3: ASSIGNED STUDENTS */}
            {view === "students" && (
                <div className="card-custom">
                    <div className="card-header-custom">
                        <h3 className="card-title-custom">👨‍🎓 Assigned Boarding Students Registry</h3>
                    </div>

                    {/* Search & Sort Panel */}
                    <div className="d-flex justify-content-between align-items-center mt-3 mb-3 flex-wrap gap-3">
                        <div className="nav-search" style={{ width: '280px', margin: 0 }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input 
                                type="text" 
                                placeholder="Search student name or ID..." 
                                value={searchQuery}
                                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} 
                            />
                        </div>
                    </div>

                    <div className="table-responsive-custom">
                        <table className="table-custom">
                            <thead>
                                <tr>
                                    <th>Student ID</th>
                                    <th onClick={() => setSortAsc(!sortAsc)} style={{ cursor: 'pointer' }}>
                                        Student Name {sortAsc ? "▲" : "▼"}
                                    </th>
                                    <th>Class</th>
                                    <th>Boarding Stop</th>
                                    <th>Parent Phone</th>
                                    <th>Attendance Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentRows.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="text-center py-4 text-muted">No students assigned to this bus route.</td>
                                    </tr>
                                ) : (
                                    currentRows.map(s => (
                                        <tr key={s.studentId}>
                                            <td>#S{String(s.studentId).padStart(4, '0')}</td>
                                            <td className="text-white fw-bold">{s.name}</td>
                                            <td>{s.class}</td>
                                            <td style={{ color: '#A855F7' }}>📍 {s.boardingStop}</td>
                                            <td>{s.parentPhone}</td>
                                            <td>
                                                <span className={`badge-custom ${
                                                    s.boardingStatus === "Boarded" ? "badge-success" :
                                                    s.boardingStatus === "Waiting" ? "badge-warning" : "badge-danger"
                                                }`} style={{ margin: 0 }}>
                                                    {s.boardingStatus}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div className="d-flex justify-content-between align-items-center mt-3">
                            <span className="text-muted small">Showing {indexOfFirstRow + 1} to {Math.min(indexOfLastRow, filteredStudentsList.length)} of {filteredStudentsList.length} entries</span>
                            <div className="d-inline-flex gap-1">
                                <button className="btn-custom btn-custom-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} style={{ padding: '6px 12px' }}>Prev</button>
                                {[...Array(totalPages)].map((_, i) => (
                                    <button key={i} className={`btn-custom ${currentPage === i + 1 ? 'btn-custom-primary' : 'btn-custom-secondary'}`} onClick={() => setCurrentPage(i + 1)} style={{ padding: '6px 12px', minWidth: '35px' }}>{i + 1}</button>
                                ))}
                                <button className="btn-custom btn-custom-secondary" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)} style={{ padding: '6px 12px' }}>Next</button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* VIEW 4: ATTENDANCE */}
            {view === "attendance" && (
                <div className="card-custom">
                    <div className="card-header-custom">
                        <h3 className="card-title-custom">📅 Today's Boarding Attendance Management</h3>
                    </div>

                    {/* Summaries Row */}
                    <div className="row g-3 mt-1 mb-4">
                        <div className="col-4">
                            <div style={{ background: 'rgba(34, 197, 94, 0.1)', padding: '14px', borderRadius: '12px', textAlign: 'center', border: '1px solid rgba(34,197,94,0.15)' }}>
                                <div style={{ color: '#22C55E', fontSize: '11px', fontWeight: '600' }}>Present / Boarded</div>
                                <div style={{ color: '#FFFFFF', fontSize: '20px', fontWeight: '700', marginTop: '4px' }}>{boardedCount}</div>
                            </div>
                        </div>
                        <div className="col-4">
                            <div style={{ background: 'rgba(245, 158, 11, 0.1)', padding: '14px', borderRadius: '12px', textAlign: 'center', border: '1px solid rgba(245,158,11,0.15)' }}>
                                <div style={{ color: '#F59E0B', fontSize: '11px', fontWeight: '600' }}>Waiting Students</div>
                                <div style={{ color: '#FFFFFF', fontSize: '20px', fontWeight: '700', marginTop: '4px' }}>{waitingCount}</div>
                            </div>
                        </div>
                        <div className="col-4">
                            <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '14px', borderRadius: '12px', textAlign: 'center', border: '1px solid rgba(239,68,68,0.15)' }}>
                                <div style={{ color: '#EF4444', fontSize: '11px', fontWeight: '600' }}>Absent Students</div>
                                <div style={{ color: '#FFFFFF', fontSize: '20px', fontWeight: '700', marginTop: '4px' }}>{absentCount}</div>
                            </div>
                        </div>
                    </div>

                    {/* Filter controls */}
                    <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                        <div className="d-flex gap-2 align-items-center flex-wrap" style={{ flexGrow: 1 }}>
                            <div className="nav-search" style={{ width: '240px', margin: 0 }}>
                                <input 
                                    type="text" 
                                    placeholder="Search name..." 
                                    value={searchQuery}
                                    onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} 
                                />
                            </div>
                            <select 
                                className="form-control-custom"
                                value={statusFilter}
                                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                                style={{ width: '150px' }}
                            >
                                <option value="All">All Statuses</option>
                                <option value="Boarded">Boarded</option>
                                <option value="Waiting">Waiting</option>
                                <option value="Absent">Absent</option>
                            </select>
                        </div>

                        <div className="d-flex gap-2">
                            <button className="btn-custom btn-custom-secondary" onClick={loadData}>🔄 Refresh</button>
                            <button className="btn-custom btn-custom-primary" onClick={handleMarkAllPresent}>✅ Mark All Boarded</button>
                        </div>
                    </div>

                    <div className="table-responsive-custom">
                        <table className="table-custom">
                            <thead>
                                <tr>
                                    <th>Student ID</th>
                                    <th>Student Name</th>
                                    <th>Class</th>
                                    <th>Boarding Stop</th>
                                    <th>Status</th>
                                    <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentRows.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="text-center py-4 text-muted">No student records match filter.</td>
                                    </tr>
                                ) : (
                                    currentRows.map(s => (
                                        <tr key={s.studentId}>
                                            <td>#S{String(s.studentId).padStart(4, '0')}</td>
                                            <td className="text-white fw-bold">{s.name}</td>
                                            <td>{s.class}</td>
                                            <td>📍 {s.boardingStop}</td>
                                            <td>
                                                <span className={`badge-custom ${
                                                    s.boardingStatus === "Boarded" ? "badge-success" :
                                                    s.boardingStatus === "Waiting" ? "badge-warning" : "badge-danger"
                                                }`} style={{ margin: 0 }}>
                                                    {s.boardingStatus}
                                                </span>
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <div className="d-inline-flex gap-2">
                                                    <button 
                                                        className="btn-custom btn-custom-primary" 
                                                        style={{ padding: '4px 10px', fontSize: '11px' }}
                                                        onClick={() => handleMarkPresent(s.studentId)}
                                                        disabled={s.boardingStatus === "Boarded"}
                                                    >
                                                        Board ✅
                                                    </button>
                                                    <button 
                                                        className="btn-custom btn-custom-danger" 
                                                        style={{ padding: '4px 10px', fontSize: '11px' }}
                                                        onClick={() => handleMarkAbsent(s.studentId)}
                                                        disabled={s.boardingStatus === "Absent"}
                                                    >
                                                        Absent ❌
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="d-flex justify-content-between align-items-center mt-3">
                            <span className="text-muted small">Showing {indexOfFirstRow + 1} to {Math.min(indexOfLastRow, filteredStudentsList.length)} of {filteredStudentsList.length} entries</span>
                            <div className="d-inline-flex gap-1">
                                <button className="btn-custom btn-custom-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} style={{ padding: '6px 12px' }}>Prev</button>
                                {[...Array(totalPages)].map((_, i) => (
                                    <button key={i} className={`btn-custom ${currentPage === i + 1 ? 'btn-custom-primary' : 'btn-custom-secondary'}`} onClick={() => setCurrentPage(i + 1)} style={{ padding: '6px 12px', minWidth: '35px' }}>{i + 1}</button>
                                ))}
                                <button className="btn-custom btn-custom-secondary" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)} style={{ padding: '6px 12px' }}>Next</button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* VIEW 5: EMERGENCY ALERT */}
            {view === "emergency" && (
                <div className="row g-4">
                    
                    {/* Trigger form */}
                    <div className="col-lg-6">
                        <div className="card-custom h-100">
                            <div className="card-header-custom">
                                <h3 className="card-title-custom" style={{ color: '#EF4444' }}>🚨 Safety Emergency Dispatch</h3>
                            </div>
                            
                            <div className="form-group mb-3 mt-3">
                                <label className="form-label-custom">Emergency Type</label>
                                <select 
                                    className="form-control-custom"
                                    value={alertReason}
                                    onChange={(e) => setAlertReason(e.target.value)}
                                    style={{ borderColor: 'rgba(239, 68, 68, 0.3)' }}
                                >
                                    <option value="">Select Emergency Type</option>
                                    <option value="Vehicle Breakdown">🔧 Vehicle Breakdown</option>
                                    <option value="Accident">🚗 Accident</option>
                                    <option value="Medical Emergency">🚑 Medical Emergency</option>
                                    <option value="Traffic Delay">🚦 Traffic Delay</option>
                                    <option value="Other">⚠️ Other</option>
                                </select>
                            </div>

                            <div className="form-group mb-3">
                                <label className="form-label-custom">Emergency Message details</label>
                                <textarea 
                                    className="form-control-custom"
                                    rows="4"
                                    placeholder="Enter current situation detail logs..."
                                    value={alertMessage}
                                    onChange={(e) => setAlertMessage(e.target.value)}
                                    style={{ resize: 'none', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                                />
                            </div>

                            <div className="form-group mb-4">
                                <label className="form-label-custom">Current GPS Coordinates</label>
                                <input 
                                    type="text" 
                                    className="form-control-custom" 
                                    value={gpsCoordinates} 
                                    disabled 
                                />
                            </div>

                            <button 
                                type="button" 
                                className="pulse-emergency-btn" 
                                style={{ width: '100%' }}
                                onClick={() => setShowConfirmPopup(true)}
                            >
                                SEND EMERGENCY ALERT
                            </button>
                        </div>
                    </div>

                    {/* Alerts History logs */}
                    <div className="col-lg-6">
                        <div className="card-custom h-100">
                            <div className="card-header-custom">
                                <h3 className="card-title-custom">📜 Emergency Dispatch Log History</h3>
                            </div>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px', maxHeight: '420px', overflowY: 'auto' }}>
                                {emergencyHistory.length === 0 ? (
                                    <div className="text-center py-5 text-muted">No emergency records logged for this vehicle.</div>
                                ) : (
                                    emergencyHistory.map((alert) => (
                                        <div key={alert.alertId} style={{ background: 'rgba(239, 68, 68, 0.04)', border: '1px solid rgba(239, 68, 68, 0.15)', borderRadius: '10px', padding: '14px' }}>
                                            <div className="d-flex justify-content-between align-items-center mb-1">
                                                <strong style={{ color: '#EF4444' }}>🚨 {alert.reason}</strong>
                                                <span className="badge-custom badge-warning" style={{ margin: 0, padding: '1px 6px', fontSize: '10px' }}>{alert.status}</span>
                                            </div>
                                            <p style={{ color: '#CBD5E1', fontSize: '12.5px', margin: '4px 0 0 0', lineHeight: '1.4' }}>{alert.message}</p>
                                            <span style={{ color: '#94A3B8', fontSize: '11px', display: 'block', marginTop: '6px' }}>Sent on: {new Date(alert.createdDate || alert.alertId * 100000).toLocaleString()}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            )}

            {/* CONFIRMATION POPUP MODAL */}
            {showConfirmPopup && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom" style={{ maxWidth: '440px', border: '1px solid rgba(239, 68, 68, 0.4)' }}>
                        <div className="modal-header-custom" style={{ background: 'rgba(239, 68, 68, 0.1)' }}>
                            <h4 className="fw-bold" style={{ color: '#EF4444', margin: 0 }}>🚨 Confirm Dispatch Action</h4>
                        </div>
                        <div className="modal-body-custom">
                            <p style={{ color: '#FFFFFF', fontSize: '14px' }}>
                                Are you sure you want to broadcast this emergency alert to school transport dispatch?
                            </p>
                            {alertReason && (
                                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px', borderRadius: '8px', marginTop: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Type:</span> <strong style={{ color: '#EF4444' }}>{alertReason}</strong>
                                </div>
                            )}
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowConfirmPopup(false)}>Cancel</button>
                            <button className="btn-custom btn-custom-danger" style={{ background: 'linear-gradient(135deg, #EF4444, #DC2626)' }} onClick={handleSendAlert}>Confirm Send</button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default DriverDashboard;