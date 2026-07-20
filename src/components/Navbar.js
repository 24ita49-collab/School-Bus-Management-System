import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";

function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const [count, setCount] = useState(0);

    useEffect(() => {
        loadNotificationCount();
    }, [location.pathname]);

    const loadNotificationCount = async () => {
        try {
            const parentStudentId = localStorage.getItem("parentStudentId");
            if (location.pathname.startsWith("/parent-") && parentStudentId) {
                const response = await api.get(`/Parent/notifications/${parentStudentId}`);
                const unread = response.data.filter(n => !n.isRead).length;
                setCount(unread);
            } else {
                const response = await api.get("/Notification").catch(() => ({ data: [] }));
                const unread = response.data.filter(n => !n.isRead).length;
                setCount(unread);
            }
        } catch (error) {
            console.log(error);
        }
    };

    if (
        location.pathname === "/" ||
        location.pathname === "/login" ||
        location.pathname === "/parent-login" ||
        location.pathname === "/driver-login"
    ) {
        return null;
    }

    const isParentRoute = location.pathname.startsWith("/parent-");

    return (
        <nav className="navbar-custom">
            <div className="nav-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input type="text" placeholder={isParentRoute ? "Search bus tracking..." : "Search students, buses, routes..."} />
            </div>

            <div className="nav-actions">
                {/* Messages Indicator */}
                <button className="nav-icon-btn" onClick={() => navigate(isParentRoute ? "/parent-notifications" : "/notifications")}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    <span className="badge-pulse" style={{ background: '#3B82F6' }}>{count}</span>
                </button>

                {/* Notification Bell */}
                <Link to={isParentRoute ? "/parent-notifications" : "/notifications"} className="nav-icon-btn">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                    {count > 0 && <span className="badge-pulse">{count}</span>}
                </Link>

                {/* Settings Shortlink */}
                <Link to={isParentRoute ? "/parent-dashboard" : "/settings"} className="nav-icon-btn">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06" />
                    </svg>
                </Link>

                {/* User Profile */}
                {isParentRoute ? (
                    <div className="user-profile" onClick={() => navigate("/parent-notifications")}>
                        <div className="user-avatar" style={{ background: 'linear-gradient(135deg, #10B981, #3B82F6)' }}>PR</div>
                        <div className="user-info">
                            <div className="user-name">Welcome Parent</div>
                            <div className="user-role">Student ID: #{localStorage.getItem("parentStudentId")}</div>
                        </div>
                    </div>
                ) : (
                    <div className="user-profile" onClick={() => navigate("/settings")}>
                        <div className="user-avatar">AD</div>
                        <div className="user-info">
                            <div className="user-name">Welcome Admin</div>
                            <div className="user-role">Administrator</div>
                        </div>
                    </div>
                )}
            </div>
        </nav>
    );
}

export default Navbar;