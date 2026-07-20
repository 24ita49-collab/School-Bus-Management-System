import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

function Sidebar() {
    const location = useLocation();
    const navigate = useNavigate();



    // Hide sidebar on landing / login pages
    if (
        location.pathname === "/" ||
        location.pathname === "/login" ||
        location.pathname === "/parent-login" ||
        location.pathname === "/driver-login"
    ) {
        return null;
    }

    const isActive = (path) => {
        return location.pathname === path ? "active" : "";
    };

    const handleLogout = () => {
        const confirmLogout = window.confirm("Are you sure you want to log out?");
        if (confirmLogout) {
            localStorage.removeItem("isLoggedIn");
            localStorage.removeItem("parentStudentId");
            localStorage.removeItem("driverId");
            navigate("/login");
        }
    };

    // DRIVER SIDEBAR VIEW
    if (location.pathname.startsWith("/driver-") || location.pathname.startsWith("/driver/")) {
        return (
            <div className="sidebar">
                <div className="sidebar-logo">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#3B82F6' }}>
                        <path d="M4 18V8.5C4 6.01472 6.01472 4 8.5 4H15.5C17.9853 4 20 6.01472 20 8.5V18C20 19.6569 18.6569 21 17 21H7C5.34315 21 4 19.6569 4 18Z" stroke="currentColor" strokeWidth="2"/>
                        <circle cx="8" cy="18" r="2" fill="currentColor"/>
                        <circle cx="16" cy="18" r="2" fill="currentColor"/>
                    </svg>
                    <span>DriverPortal</span>
                </div>

                <ul>
                    <li>
                        <Link to="/driver/dashboard" className={isActive("/driver/dashboard") || isActive("/driver-dashboard") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>🏠</span> Dashboard
                        </Link>
                    </li>
                    <li>
                        <Link to="/driver/assigned-bus" className={isActive("/driver/assigned-bus") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>🚌</span> Assigned Bus
                        </Link>
                    </li>
                    <li>
                        <Link to="/driver/assigned-students" className={isActive("/driver/assigned-students") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>👨‍🎓</span> Assigned Students
                        </Link>
                    </li>
                    <li>
                        <Link to="/driver/attendance" className={isActive("/driver/attendance") || isActive("/driver-attendance") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>📅</span> Attendance
                        </Link>
                    </li>
                    <li>
                        <Link to="/driver/emergency-alert" className={isActive("/driver/emergency-alert") || isActive("/driver-emergency") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>🚨</span> Emergency Alert
                        </Link>
                    </li>
                    <li>
                        <Link to="/driver/qr-attendance" className={isActive("/driver/qr-attendance") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>📷</span> QR Attendance
                        </Link>
                    </li>
                    <li>
                        <Link to="/driver-leave" className={isActive("/driver-leave") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>📝</span> Leave Application
                        </Link>
                    </li>
                </ul>

                <div className="sidebar-footer">
                    <a href="#logout" onClick={(e) => { e.preventDefault(); handleLogout(); }} style={{ color: '#EF4444', display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
                        <span style={{ fontSize: '18px' }}>🚪</span> Logout
                    </a>
                </div>
            </div>
        );
    }

    // PARENT SIDEBAR VIEW
    if (location.pathname.startsWith("/parent-") || location.pathname.startsWith("/parent/")) {
        return (
            <div className="sidebar">
                <div className="sidebar-logo">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#10B981' }}>
                        <path d="M4 18V8.5C4 6.01472 6.01472 4 8.5 4H15.5C17.9853 4 20 6.01472 20 8.5V18C20 19.6569 18.6569 21 17 21H7C5.34315 21 4 19.6569 4 18Z" stroke="currentColor" strokeWidth="2"/>
                        <circle cx="8" cy="18" r="2" fill="currentColor"/>
                        <circle cx="16" cy="18" r="2" fill="currentColor"/>
                    </svg>
                    <span style={{ background: 'linear-gradient(135deg, #10B981, #3B82F6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 'bold' }}>ParentPortal</span>
                </div>

                <ul>
                    <li>
                        <Link to="/parent-dashboard" className={isActive("/parent-dashboard") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>🏠</span> Dashboard
                        </Link>
                    </li>
                    <li>
                        <Link to="/parent-bus-tracking" className={isActive("/parent-bus-tracking") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>🛰️</span> Live Bus Tracking
                        </Link>
                    </li>
                    <li>
                        <Link to="/parent-rate-driver" className={isActive("/parent-rate-driver") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>⭐</span> Review of Everyday
                        </Link>
                    </li>
                    <li>
                        <Link to="/parent-notifications" className={isActive("/parent-notifications") ? "active" : ""}>
                            <span style={{ marginRight: '10px' }}>🔔</span> Notifications
                        </Link>
                    </li>
                </ul>

                <div className="sidebar-footer">
                    <a href="#logout" onClick={(e) => { e.preventDefault(); handleLogout(); }} style={{ color: '#EF4444', display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
                        <span style={{ fontSize: '18px' }}>🚪</span> Logout
                    </a>
                </div>
            </div>
        );
    }

    // DEFAULT ADMIN SIDEBAR VIEW
    return (
        <div className="sidebar">
            <div className="sidebar-logo">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#8B5CF6' }}>
                    <path d="M4 18V8.5C4 6.01472 6.01472 4 8.5 4H15.5C17.9853 4 20 6.01472 20 8.5V18C20 19.6569 18.6569 21 17 21H7C5.34315 21 4 19.6569 4 18Z" stroke="currentColor" strokeWidth="2"/>
                    <path d="M6 14H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    <circle cx="8" cy="18" r="2" fill="currentColor"/>
                    <circle cx="16" cy="18" r="2" fill="currentColor"/>
                </svg>
                <span style={{ background: 'linear-gradient(135deg, #8B5CF6, #3B82F6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 'bold' }}>SchoolBus</span>
            </div>

            <ul>
                <li>
                    <Link to="/dashboard" className={isActive("/dashboard")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <rect x="3" y="3" width="7" height="9" />
                            <rect x="14" y="3" width="7" height="5" />
                            <rect x="14" y="12" width="7" height="9" />
                            <rect x="3" y="16" width="7" height="5" />
                        </svg>
                        Dashboard
                    </Link>
                </li>
                <li>
                    <Link to="/students" className={isActive("/students")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                        </svg>
                        Students
                    </Link>
                </li>
                <li>
                    <Link to="/buses" className={isActive("/buses")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <rect x="1" y="3" width="22" height="13" rx="2" ry="2" />
                            <circle cx="7" cy="16" r="2" />
                            <circle cx="17" cy="16" r="2" />
                        </svg>
                        Buses
                    </Link>
                </li>
                <li>
                    <Link to="/routes" className={isActive("/routes")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                            <polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                        Routes
                    </Link>
                </li>
                <li>
                    <Link to="/stops" className={isActive("/stops")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
                            <circle cx="12" cy="10" r="3" fill="none" />
                        </svg>
                        Bus Stops
                    </Link>
                </li>
                <li>
                    <Link to="/drivers" className={isActive("/drivers")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                        </svg>
                        Drivers
                    </Link>
                </li>
                <li>
                    <Link to="/maintenance" className={isActive("/maintenance")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                        </svg>
                        Maintenance
                    </Link>
                </li>
                <li>
                    <Link to="/tracking" className={isActive("/tracking")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <circle cx="12" cy="10" r="3" />
                            <path d="M12 21c3.5-3.6 6-6.7 6-10.4C18 6.4 14.8 4 12 4S6 6.4 6 10.6C6 14.3 8.5 17.4 12 21z" />
                        </svg>
                        Live Bus Tracking
                    </Link>
                </li>
                <li>
                    <Link to="/driver-leave-management" className={isActive("/driver-leave-management")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                            <polyline points="10 9 9 9 8 9" />
                        </svg>
                        Driver Leave Approval
                    </Link>
                </li>
                <li>
                    <Link to="/reports" className={isActive("/reports")}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px' }}>
                            <line x1="18" y1="20" x2="18" y2="10" />
                            <line x1="12" y1="20" x2="12" y2="4" />
                            <line x1="6" y1="20" x2="6" y2="14" />
                        </svg>
                        Reports
                    </Link>
                </li>
                <li>
                    <Link to="/admin-reviews" className={isActive("/admin-reviews")}>
                        <span style={{ marginRight: '10px' }}>⭐</span> Reviews
                    </Link>
                </li>
            </ul>

            <div className="sidebar-footer">
                <a href="#logout" onClick={(e) => { e.preventDefault(); handleLogout(); }} style={{ color: '#EF4444', display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    Logout
                </a>
            </div>
        </div>
    );
}

export default Sidebar;