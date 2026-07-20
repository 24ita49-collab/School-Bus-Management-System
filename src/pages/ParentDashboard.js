import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function ParentDashboard() {
    const navigate = useNavigate();

    const [dashboard, setDashboard] = useState(null);
    const [attendance, setAttendance] = useState([]);
    const [busLocation, setBusLocation] = useState(null);
    const [routeStops, setRouteStops] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAttendanceModal, setShowAttendanceModal] = useState(false);
    const [showNotificationAlert, setShowNotificationAlert] = useState(true);

    useEffect(() => {
        loadDashboard();
        
        // Loop refresh updates
        const interval = setInterval(() => {
            loadDashboard();
        }, 5000);

        return () => {
            clearInterval(interval);
        };
    }, []);

    const loadDashboard = async () => {
        try {
            const studentId = localStorage.getItem("parentStudentId");
            if (!studentId) {
                navigate("/parent-login");
                return;
            }

            const [dashRes, attendanceRes, locRes, notifRes] = await Promise.all([
                api.get(`/Parent/dashboard/${studentId}`).catch(() => null),
                api.get(`/Parent/attendance/${studentId}`).catch(() => ({ data: [] })),
                api.get(`/Parent/buslocation/${studentId}`).catch(() => null),
                api.get(`/Parent/notifications/${studentId}`).catch(() => ({ data: [] }))
            ]);

            if (dashRes && dashRes.data) {
                setDashboard(dashRes.data);
                // Fetch route stops
                const stopsRes = await api.get(`/Stops/route/${dashRes.data.busId ? dashRes.data.busId : 1}`).catch(() => ({ data: [] }));
                setRouteStops(stopsRes.data);
            }
            setAttendance(attendanceRes.data);
            if (locRes) setBusLocation(locRes.data);
            setNotifications(notifRes.data);
        } catch (error) {
            console.error("Error loading parent dashboard data:", error);
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        const confirmLogout = window.confirm("Are you sure you want to logout of the Parent Portal?");
        if (confirmLogout) {
            localStorage.removeItem("parentStudentId");
            navigate("/");
        }
    };

    if (loading || !dashboard) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Parent Portal</span> / <span className="breadcrumb-item-active">Dashboard</span>
                </div>
                <div className="skeleton-box" style={{ height: '80px', borderRadius: '18px', marginBottom: '24px' }}></div>
                <div className="row g-4">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="col-md-3">
                            <div className="card-custom" style={{ height: '120px' }}>
                                <div className="skeleton-box"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Resolve boarding / drop stops from dashboard database values
    const boardingStop = dashboard.boardingStop || "Hope College";
    const dropStop = dashboard.dropStop || "Karpagam Institute of Technology";

    // Resolve current stop, next stop, etc. from busLocation & routeStops
    let currentStopName = "Not Started";
    let nextStopName = "None";
    let previousStopName = "None";
    let etaString = "N/A";
    
    // Find closest or current stop index in routeStops based on busLocation coords
    let busStopIdx = -1;
    if (busLocation && routeStops.length > 0) {
        etaString = busLocation.eta || "N/A";
        // Find matching stop coordinates
        busStopIdx = routeStops.findIndex(s => Math.abs(s.latitude - busLocation.latitude) < 0.001 && Math.abs(s.longitude - busLocation.longitude) < 0.001);
        if (busStopIdx !== -1) {
            currentStopName = routeStops[busStopIdx].stopName;
            nextStopName = busStopIdx + 1 < routeStops.length ? routeStops[busStopIdx + 1].stopName : "School (KIT Campus)";
            previousStopName = busStopIdx - 1 >= 0 ? routeStops[busStopIdx - 1].stopName : "Start (Ukkadam)";
        } else {
            currentStopName = busLocation.status === "Stopped" ? "Parked" : "On Route";
            nextStopName = routeStops[0]?.stopName || "None";
        }
    }

    // Resolve attendance counts
    const presentCount = attendance.filter(x =>
        x.boardingStatus.toLowerCase() === "present" ||
        x.boardingStatus.toLowerCase() === "success"
    ).length;
    const percentage = attendance.length === 0 ? 0 : Math.round((presentCount / attendance.length) * 100);

    // Resolve latest notification details
    const latestNotif = notifications.length > 0 ? notifications[0] : null;

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
            
            {/* Embedded custom styling for parent dashboard */}
            <style>{`
                .parent-card-custom {
                    background: #131A2E;
                    backdrop-filter: var(--glass-blur);
                    border-radius: 18px;
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    padding: 26px;
                    position: relative;
                    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
                    box-shadow: var(--shadow-sm);
                }
                .parent-card-custom:hover {
                    transform: translateY(-4px);
                    border-color: rgba(124, 58, 237, 0.3);
                    box-shadow: var(--shadow-lg), 0 0 20px rgba(124, 58, 237, 0.15);
                }
                .gradient-outline-avatar {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    position: relative;
                    transition: all 0.3s ease;
                    filter: drop-shadow(0 0 4px rgba(236, 72, 153, 0.2)) drop-shadow(0 0 10px rgba(255, 255, 255, 0.1));
                    flex-shrink: 0;
                }
                .parent-card-custom:hover .gradient-outline-avatar {
                    filter: drop-shadow(0 0 10px rgba(139, 92, 246, 0.7)) drop-shadow(0 0 18px rgba(59, 130, 246, 0.5));
                    transform: scale(1.05);
                }
                .parent-detail-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 10px 0;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.03);
                }
                .parent-detail-row:last-child {
                    border-bottom: none;
                }
                .parent-detail-label {
                    color: #CBD5E1;
                    font-size: 14px;
                    font-weight: 500;
                    width: 140px;
                }
                .parent-detail-value {
                    color: #FFFFFF;
                    font-size: 14px;
                    font-weight: 600;
                }
                .timeline-parent {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .timeline-parent-item {
                    display: flex;
                    gap: 14px;
                    position: relative;
                    padding-bottom: 8px;
                }
                .timeline-parent-item::after {
                    content: '';
                    position: absolute;
                    left: 9px;
                    top: 22px;
                    bottom: 0;
                    width: 2px;
                    background: rgba(255,255,255,0.06);
                    z-index: 1;
                }
                .timeline-parent-item:last-child::after {
                    display: none;
                }
                .timeline-dot {
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: rgba(27, 34, 59, 0.8);
                    border: 4px solid var(--primary);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 2;
                    margin-top: 3px;
                }
                .timeline-content {
                    font-size: 14px;
                    color: #FFFFFF;
                }
            `}</style>

            {/* Breadcrumbs and Page Title Header */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Parent Portal</span> / <span className="breadcrumb-item-active">Dashboard</span>
                    </div>
                    <h2 className="fw-bold" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif', margin: 0 }}>
                        👨‍👩‍👦 Parent Dashboard
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Monitor your child's school bus information in real time.
                    </p>
                </div>
                <button className="btn-custom btn-custom-danger" onClick={logout}>
                    Logout Portal
                </button>
            </div>

            {/* SMART NOTIFICATION BANNER */}
            {showNotificationAlert && latestNotif && (
                <div className="card-custom animate-fade-in" style={{
                    background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.15), rgba(59, 130, 246, 0.15))',
                    borderColor: 'rgba(59, 130, 246, 0.4)',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxShadow: '0 0 15px rgba(59, 130, 246, 0.2)'
                }}>
                    <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <span style={{ fontSize: '20px' }}>🔔</span>
                            <h4 className="fw-bold" style={{ color: '#FFFFFF', margin: 0, fontSize: '15px' }}>🚌 School Bus Alert - {latestNotif.title}</h4>
                        </div>
                        <button className="btn-custom btn-custom-secondary" style={{ padding: '4px 10px', fontSize: '11px', margin: 0 }} onClick={() => setShowNotificationAlert(false)}>
                            Dismiss
                        </button>
                    </div>
                    <div style={{ color: '#FFFFFF', fontSize: '14px', lineHeight: '1.6' }}>
                        "{latestNotif.message}"
                    </div>
                    <div className="row g-2 mt-1 text-muted" style={{ fontSize: '12px' }}>
                        <div className="col-md-3">⏱️ Status: <strong className="text-success">Live</strong></div>
                        <div className="col-md-3">📍 Current Stop: <strong className="text-white">{currentStopName}</strong></div>
                        <div className="col-md-3">🚍 Bus Number: <strong className="text-white">Bus {dashboard.busNumber}</strong></div>
                        <div className="col-md-3">👤 Driver: <strong className="text-white">{dashboard.driverName} ({dashboard.driverPhone})</strong></div>
                    </div>
                </div>
            )}

            {/* Top Stat Cards Grid */}
            <div className="row g-4">
                <div className="col-md-3">
                    <div className="parent-card-custom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Student</span>
                            <div style={{ color: '#FFFFFF', fontSize: '18px', fontWeight: '700', marginTop: '4px' }}>
                                {dashboard.studentName}
                            </div>
                        </div>
                        <div className="stat-icon stat-icon-navy" style={{ margin: 0 }}>👨‍🎓</div>
                    </div>
                </div>

                <div className="col-md-3">
                    <div className="parent-card-custom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Assigned Bus</span>
                            <div style={{ color: '#FFFFFF', fontSize: '18px', fontWeight: '700', marginTop: '4px' }}>
                                Bus {dashboard.busNumber}
                            </div>
                        </div>
                        <div className="stat-icon stat-icon-blue" style={{ margin: 0 }}>🚌</div>
                    </div>
                </div>

                <div className="col-md-3">
                    <div className="parent-card-custom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Current Status</span>
                            <div style={{ color: '#22C55E', fontSize: '18px', fontWeight: '700', marginTop: '4px' }}>
                                {busLocation?.status || "On Route"}
                            </div>
                        </div>
                        <div className="stat-icon stat-icon-green" style={{ margin: 0 }}>📍</div>
                    </div>
                </div>

                <div className="col-md-3">
                    <div className="parent-card-custom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Estimated Arrival</span>
                            <div style={{ color: '#F59E0B', fontSize: '18px', fontWeight: '700', marginTop: '4px' }}>
                                {etaString}
                            </div>
                        </div>
                        <div className="stat-icon stat-icon-orange" style={{ margin: 0 }}>⏰</div>
                    </div>
                </div>
            </div>

            {/* Sections Content Area */}
            <div className="row g-4">
                
                {/* SECTION 1: Student Details */}
                <div className="col-lg-6">
                    <div className="parent-card-custom h-100">
                        <div className="card-header-custom">
                            <h3 className="card-title-custom">👨‍🎓 Student Details</h3>
                        </div>
                        
                        <div className="d-flex align-items-center gap-4 mt-3 flex-column flex-sm-row">
                            <div className="gradient-outline-avatar" style={{ width: '120px', height: '120px' }}>
                                <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <defs>
                                        <linearGradient id="studGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#8B5CF6" />
                                            <stop offset="50%" stopColor="#EC4899" />
                                            <stop offset="100%" stopColor="#3B82F6" />
                                        </linearGradient>
                                    </defs>
                                    <circle cx="50" cy="50" r="46" stroke="url(#studGrad)" strokeWidth="4" />
                                    <path d="M40 38C40 32.4772 44.4772 28 50 28C55.5228 28 60 32.4772 60 38C60 43.5228 55.5228 48 50 48C44.4772 48 40 43.5228 40 38Z" stroke="url(#studGrad)" strokeWidth="4" />
                                    <path d="M22 80C22 66.7452 32.7452 56 46 56H54C67.2548 56 78 66.7452 78 80" stroke="url(#studGrad)" strokeWidth="4" strokeLinecap="round" />
                                </svg>
                            </div>

                            <div style={{ flexGrow: 1, width: '100%' }}>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Student Name:</span>
                                    <span className="parent-detail-value">{dashboard.studentName}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Student ID:</span>
                                    <span className="parent-detail-value">#{dashboard.studentId}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Class:</span>
                                    <span className="parent-detail-value">{dashboard.class}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Parent Contact:</span>
                                    <span className="parent-detail-value">{dashboard.parentPhone}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Boarding Stop:</span>
                                    <span className="parent-detail-value" style={{ color: '#3B82F6' }}>📍 {boardingStop}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Drop Stop:</span>
                                    <span className="parent-detail-value" style={{ color: '#A855F7' }}>🏫 {dropStop}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">🌅 Morning Pickup:</span>
                                    <span className="parent-detail-value" style={{ color: '#F59E0B' }}>
                                        {dashboard.morningPickupTime || "Not Scheduled"}
                                    </span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">🌆 Evening Drop:</span>
                                    <span className="parent-detail-value" style={{ color: '#10B981' }}>
                                        {dashboard.eveningDropTime || "Not Scheduled"}
                                    </span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">🔔 Latest Alert:</span>
                                    <span className="parent-detail-value" style={{ color: '#8B5CF6' }}>
                                        {latestNotif ? `${latestNotif.title} (${latestNotif.time || new Date(latestNotif.createdDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})})` : "No Activity"}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* SECTION 2: Bus Details */}
                <div className="col-lg-6">
                    <div className="parent-card-custom h-100 d-flex flex-column justify-content-between">
                        <div>
                            <div className="card-header-custom">
                                <h3 className="card-title-custom">🚌 Bus Details</h3>
                            </div>
                            
                            <div className="d-flex align-items-center gap-4 mt-3 flex-column flex-sm-row">
                                <div style={{ width: '110px', height: '110px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '14px', flexShrink: 0 }}>
                                    <svg width="64" height="64" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <rect x="15" y="30" width="70" height="35" rx="10" fill="#7C3AED" />
                                        <path d="M15 45H85V62C85 64.7614 82.7614 67 80 67H20C17.2386 67 15 64.7614 15 62V45Z" fill="#3B82F6" />
                                        <rect x="22" y="35" width="10" height="10" rx="2" fill="#0B1020" />
                                        <rect x="37" y="35" width="10" height="10" rx="2" fill="#0B1020" />
                                        <rect x="52" y="35" width="10" height="10" rx="2" fill="#0B1020" />
                                        <rect x="67" y="35" width="11" height="10" rx="2" fill="#0B1020" />
                                        <circle cx="30" cy="70" r="10" fill="#0B1020" stroke="#7C3AED" strokeWidth="2" />
                                        <circle cx="70" cy="70" r="10" fill="#0B1020" stroke="#3B82F6" strokeWidth="2" />
                                    </svg>
                                </div>

                                <div style={{ flexGrow: 1, width: '100%' }}>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Bus Number:</span>
                                        <span className="parent-detail-value" style={{ color: '#FFFFFF' }}>Bus {dashboard.busNumber}</span>
                                    </div>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Bus Route:</span>
                                        <span className="parent-detail-value" style={{ color: '#3B82F6' }}>{dashboard.routeName}</span>
                                    </div>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Current Location:</span>
                                        <span className="parent-detail-value" style={{ color: '#F59E0B' }}>
                                            {busLocation ? `📍 ${busLocation.latitude.toFixed(4)}, ${busLocation.longitude.toFixed(4)}` : "N/A"}
                                        </span>
                                    </div>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Current Stop:</span>
                                        <span className="parent-detail-value" style={{ color: '#10B981' }}>{currentStopName}</span>
                                    </div>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Next Stop:</span>
                                        <span className="parent-detail-value" style={{ color: '#3B82F6' }}>{nextStopName}</span>
                                    </div>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Driver Name:</span>
                                        <span className="parent-detail-value">{dashboard.driverName}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button 
                            className="btn-custom btn-custom-primary w-100 mt-4" 
                            style={{ height: '48px', fontSize: '15px' }}
                            onClick={() => navigate("/parent-bus-tracking")}
                        >
                            🚍 Track My Bus
                        </button>
                    </div>
                </div>

            </div>

            <div className="row g-4">
                
                {/* SECTION 3: Driver Details */}
                <div className="col-lg-5">
                    <div className="parent-card-custom h-100 d-flex flex-column justify-content-between">
                        <div>
                            <div className="card-header-custom">
                                <h3 className="card-title-custom">👨‍✈️ Driver Details</h3>
                            </div>
                            
                            <div className="d-flex align-items-center gap-4 mt-3 flex-column flex-sm-row">
                                <div className="gradient-outline-avatar" style={{ width: '90px', height: '90px' }}>
                                    <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <defs>
                                            <linearGradient id="drvGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                                <stop offset="0%" stopColor="#8B5CF6" />
                                                <stop offset="50%" stopColor="#EC4899" />
                                                <stop offset="100%" stopColor="#3B82F6" />
                                            </linearGradient>
                                        </defs>
                                        <circle cx="50" cy="50" r="46" stroke="url(#drvGrad)" strokeWidth="4" />
                                        <circle cx="50" cy="40" r="16" stroke="url(#drvGrad)" strokeWidth="4" />
                                        <path d="M22 80C22 66.7452 32.7452 56 46 56H54C67.2548 56 78 66.7452 78 80" stroke="url(#drvGrad)" strokeWidth="4" strokeLinecap="round" />
                                    </svg>
                                </div>

                                <div style={{ flexGrow: 1, width: '100%' }}>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Driver Name:</span>
                                        <span className="parent-detail-value">{dashboard.driverName}</span>
                                    </div>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Phone Number:</span>
                                        <span className="parent-detail-value">{dashboard.driverPhone}</span>
                                    </div>
                                    <div className="parent-detail-row">
                                        <span className="parent-detail-label">Status:</span>
                                        <span className="parent-detail-value" style={{ color: '#22C55E' }}>🟢 Active</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <a 
                            href={`tel:${dashboard.driverPhone}`} 
                            className="btn-custom btn-custom-secondary w-100 mt-4 text-center text-white" 
                            style={{ height: '48px', display: 'flex', alignItems: 'center', justifycontent: 'center', textDecoration: 'none' }}
                        >
                            📞 Contact Driver
                        </a>
                    </div>
                </div>

                {/* SECTION 4: Today's Bus Status */}
                <div className="col-lg-4">
                    <div className="parent-card-custom h-100 d-flex flex-column justify-content-between" style={{ position: 'relative' }}>
                        <div>
                            <div className="card-header-custom">
                                <h3 className="card-title-custom">⚡ Today's Bus Status</h3>
                            </div>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '16px' }}>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Current Stop:</span>
                                    <span className="parent-detail-value" style={{ color: '#F59E0B' }}>{currentStopName}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Next Stop:</span>
                                    <span className="parent-detail-value" style={{ color: '#3B82F6' }}>{nextStopName}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Previous Stop:</span>
                                    <span className="parent-detail-value" style={{ color: '#94A3B8' }}>{previousStopName}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Expected Arrival:</span>
                                    <span className="parent-detail-value" style={{ color: '#22C55E' }}>
                                        {etaString}
                                    </span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">GPS Sensor Status:</span>
                                    <span className="parent-detail-value" style={{ color: '#22C55E' }}>🟢 Active (ESP32 Live)</span>
                                </div>
                            </div>
                        </div>

                        {/* Animated bus emoji vector graphic */}
                        <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
                            <div style={{ fontSize: '42px', animation: 'busWobble 1.5s infinite' }}>🚌</div>
                        </div>
                    </div>
                </div>

                {/* SECTION 5: Recent Notifications Timeline */}
                <div className="col-lg-3">
                    <div className="parent-card-custom h-100" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                        <div className="card-header-custom">
                            <h3 className="card-title-custom">🔔 Recent Activity</h3>
                        </div>

                        <div className="timeline-parent mt-3">
                            {notifications.length === 0 ? (
                                <div className="text-muted small py-3">No recent alerts.</div>
                            ) : (
                                notifications.slice(0, 3).map((notif, idx) => (
                                    <div className="timeline-parent-item" key={notif.notificationId}>
                                        <div className="timeline-dot" style={{ borderColor: idx === 0 ? '#10B981' : '#3B82F6' }}></div>
                                        <div className="timeline-content">
                                            <div className="fw-semibold" style={{ fontSize: '13px' }}>{notif.title}</div>
                                            <div style={{ fontSize: '11px', color: '#CBD5E1', marginTop: '2px', lineHeight: '1.4' }}>{notif.message}</div>
                                            <span className="small text-muted" style={{ fontSize: '9px', display: 'block', marginTop: '4px' }}>
                                                {new Date(notif.createdDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

            </div>

            {/* BOTTOM ACTION BUTTONS */}
            <div className="card-custom" style={{ padding: '20px' }}>
                <div className="d-flex justify-content-between gap-3 flex-wrap flex-md-nowrap">
                    <button 
                        className="btn-custom btn-custom-primary flex-grow-1" 
                        style={{ height: '48px', fontSize: '15px' }}
                        onClick={() => navigate("/parent-bus-tracking")}
                    >
                        🚍 Track My Bus
                    </button>
                    
                    <a 
                        href={`tel:${dashboard.driverPhone}`} 
                        className="btn-custom btn-custom-secondary flex-grow-1 text-center text-white" 
                        style={{ height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                    >
                        📞 Contact Driver
                    </a>

                    <button 
                        className="btn-custom btn-custom-secondary flex-grow-1" 
                        style={{ height: '48px', fontSize: '15px' }}
                        onClick={() => setShowAttendanceModal(true)}
                    >
                        📄 View Attendance
                    </button>
                </div>
            </div>

            {/* Modal: View Attendance Summary Details */}
            {showAttendanceModal && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom" style={{ maxWidth: '520px' }}>
                        <div className="modal-header-custom" style={{ background: 'rgba(124, 58, 237, 0.08)' }}>
                            <h4 className="fw-bold" style={{ color: '#FFFFFF', margin: 0 }}>
                                📋 Attendance History
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowAttendanceModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            
                            {/* Today's Attendance Details */}
                            {(() => {
                                const todayStr = new Date().toISOString().substring(0, 10);
                                const todayRecord = attendance.find(att => att.date.substring(0, 10) === todayStr);
                                return (
                                    <div className="p-3 mb-4 rounded-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                        <h5 className="fw-bold text-white mb-3" style={{ fontSize: '14px' }}>📅 Today's Boarding Status</h5>
                                        {todayRecord ? (
                                            <div className="row g-2 text-start" style={{ fontSize: '13px' }}>
                                                <div className="col-6">
                                                    <span className="text-muted">Status:</span>
                                                    <div className="fw-bold text-success">
                                                        {todayRecord.boardingStatus === "Boarded" || todayRecord.boardingStatus === "Present" ? "✅ Boarded" : todayRecord.boardingStatus}
                                                    </div>
                                                </div>
                                                <div className="col-6">
                                                    <span className="text-muted">Boarding Time:</span>
                                                    <div className="fw-bold text-white">{todayRecord.boardingTime || new Date(todayRecord.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                                                </div>
                                                <div className="col-6">
                                                    <span className="text-muted">Bus Number:</span>
                                                    <div className="fw-bold text-warning">{dashboard.busNumber || "N/A"}</div>
                                                </div>
                                                <div className="col-6">
                                                    <span className="text-muted">Driver Name:</span>
                                                    <div className="fw-bold text-white">{dashboard.driverName || "N/A"}</div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="text-muted small text-center py-2">
                                                No boarding record registered for today yet.
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}

                            <div className="row text-center mb-4 g-2">
                                <div className="col-4">
                                    <div style={{ background: 'rgba(34, 197, 94, 0.12)', padding: '12px', borderRadius: '12px' }}>
                                        <div className="small text-success fw-bold">Present</div>
                                        <div className="fs-3 fw-bold mt-1 text-white">{presentCount}</div>
                                    </div>
                                </div>
                                <div className="col-4">
                                    <div style={{ background: 'rgba(239, 68, 68, 0.12)', padding: '12px', borderRadius: '12px' }}>
                                        <div className="small text-danger fw-bold">Absent</div>
                                        <div className="fs-3 fw-bold mt-1 text-white">{attendance.length - presentCount}</div>
                                    </div>
                                </div>
                                <div className="col-4">
                                    <div style={{ background: 'rgba(59, 130, 246, 0.12)', padding: '12px', borderRadius: '12px' }}>
                                        <div className="small text-primary fw-bold">Percentage</div>
                                        <div className="fs-3 fw-bold mt-1 text-white">{percentage}%</div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="table-responsive-custom" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                                <table className="table-custom">
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Boarding Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {attendance.length === 0 ? (
                                            <tr>
                                                <td colSpan="2" className="text-center py-3 text-muted">No attendance logs available</td>
                                            </tr>
                                        ) : (
                                            attendance.map(item => (
                                                <tr key={item.attendanceId}>
                                                    <td>{item.date.substring(0, 10)}</td>
                                                    <td>
                                                        <span className={`badge-custom ${
                                                            item.boardingStatus.toLowerCase() === "present" || item.boardingStatus.toLowerCase() === "success" 
                                                                ? "badge-success" 
                                                                : "badge-danger"
                                                        }`}>
                                                            {item.boardingStatus}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowAttendanceModal(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ParentDashboard;
