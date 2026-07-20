import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import api from "../services/api";

function ParentBusTracking() {
    const navigate = useNavigate();
    
    // Core data states
    const [dashboard, setDashboard] = useState(null);
    const [stops, setStops] = useState([]);
    const [busLoc, setBusLoc] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lastRefresh, setLastRefresh] = useState("");
    
    // UI states
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    // Client-side simulation fallback index if live GPS coordinates are missing/unpopulated
    const [simulatedIndex, setSimulatedIndex] = useState(0);

    // Coimbatore Coordinates for fallback stops if stops API returns empty
    const fallbackStops = [
        { stopId: 1, stopName: "Ukkadam Bus Stand", stopOrder: 1, latitude: 10.9870, longitude: 76.9620, eta: "07:30 AM", routeId: 1 },
        { stopId: 2, stopName: "Town Hall", stopOrder: 2, latitude: 10.9940, longitude: 76.9610, eta: "07:35 AM", routeId: 1 },
        { stopId: 3, stopName: "Oppanakara Street", stopOrder: 3, latitude: 10.9995, longitude: 76.9590, eta: "07:40 AM", routeId: 1 },
        { stopId: 4, stopName: "Gandhipuram", stopOrder: 4, latitude: 11.0180, longitude: 76.9680, eta: "07:50 AM", routeId: 1 },
        { stopId: 5, stopName: "Lakshmi Mills", stopOrder: 5, latitude: 11.0105, longitude: 76.9850, eta: "08:00 AM", routeId: 1 },
        { stopId: 6, stopName: "Singanallur", stopOrder: 6, latitude: 11.0020, longitude: 77.0250, eta: "08:12 AM", routeId: 1 },
        { stopId: 7, stopName: "Hope College", stopOrder: 7, latitude: 11.0235, longitude: 77.0280, eta: "08:20 AM", routeId: 1 },
        { stopId: 8, stopName: "Chinniyampalayam", stopOrder: 8, latitude: 11.0490, longitude: 77.0620, eta: "08:28 AM", routeId: 1 },
        { stopId: 9, stopName: "Arasur", stopOrder: 9, latitude: 11.0770, longitude: 77.1020, eta: "08:35 AM", routeId: 1 },
        { stopId: 10, stopName: "Karpagam Institute of Technology", stopOrder: 10, latitude: 11.0790, longitude: 77.1350, eta: "08:45 AM", routeId: 1 }
    ];

    // Leaflet refs
    const mapRef = useRef(null);
    const busMarkerRef = useRef(null);
    const stopMarkersRef = useRef([]);

    // Custom Leaflet DivIcons matching the theme
    const greenStopIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="background: #22C55E; width: 14px; height: 14px; border-radius: 50%; border: 3px solid #0B1020; box-shadow: 0 0 8px rgba(34, 197, 94, 0.6);"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
    });

    const blueStopIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="background: #3B82F6; width: 18px; height: 18px; border-radius: 50%; border: 3px solid #FFFFFF; box-shadow: 0 0 15px rgba(59, 130, 246, 0.8), 0 0 25px rgba(59, 130, 246, 0.5); animation: pulseCurrent 1.5s infinite;"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9]
    });

    const upcomingStopIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="background: #64748B; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #CBD5E1; box-shadow: 0 0 4px rgba(255,255,255,0.3);"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6]
    });

    const schoolDestinationIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="font-size: 26px; filter: drop-shadow(0 0 8px #A855F7);">🏫</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });

    const liveBusMarkerIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="font-size: 34px; filter: drop-shadow(0 0 12px #7C3AED); animation: busWobble 1.5s infinite;">🚌</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
    });

    useEffect(() => {
        loadData();
    }, []);

    // Auto-refresh: Poll for bus location and notification updates every 3 seconds
    useEffect(() => {
        const interval = setInterval(async () => {
            const studentId = localStorage.getItem("parentStudentId");
            if (studentId) {
                const [locRes, notifRes] = await Promise.all([
                    api.get(`/Parent/buslocation/${studentId}`).catch(() => null),
                    api.get(`/Parent/notifications/${studentId}`).catch(() => ({ data: [] }))
                ]);
                if (locRes && locRes.data && locRes.data.latitude !== 0) {
                    setBusLoc(locRes.data);
                }
                setNotifications(notifRes.data);
                setLastRefresh(new Date().toLocaleTimeString());
            }
        }, 3000);

        return () => clearInterval(interval);
    }, []);

    // Fallback simulation timer: advances bus marker if live GPS coordinates are missing/unpopulated
    useEffect(() => {
        if (busLoc) return; // Disable simulation if real GPS is connected
        if (stops.length === 0) return;

        const simTimer = setInterval(() => {
            setSimulatedIndex(prev => {
                const next = prev + 1 >= stops.length ? 0 : prev + 1;
                return next;
            });
        }, 5000);

        return () => clearInterval(simTimer);
    }, [busLoc, stops]);

    const loadData = async () => {
        try {
            const studentId = localStorage.getItem("parentStudentId");
            if (!studentId) {
                navigate("/parent-login");
                return;
            }

            const dashRes = await api.get(`/Parent/dashboard/${studentId}`).catch(() => null);
            if (dashRes && dashRes.data) {
                setDashboard(dashRes.data);
                
                const [stopsRes, locRes, notifRes] = await Promise.all([
                    api.get(`/Stops/route/${dashRes.data.busId || 1}`).catch(() => ({ data: [] })),
                    api.get(`/Parent/buslocation/${studentId}`).catch(() => null),
                    api.get(`/Parent/notifications/${studentId}`).catch(() => ({ data: [] }))
                ]);

                if (stopsRes && stopsRes.data && stopsRes.data.length > 0) {
                    setStops(stopsRes.data);
                } else {
                    setStops(fallbackStops);
                }

                if (locRes && locRes.data && locRes.data.latitude !== 0) {
                    setBusLoc(locRes.data);
                }
                setNotifications(notifRes.data);
            }
        } catch (error) {
            console.error("Error loading tracking data:", error);
            showToast("Failed to connect tracking feeds", "danger");
            // Set stops fallback in case of connection failure
            setStops(fallbackStops);
        } finally {
            setLoading(false);
        }
    };

    // Resolve active coordinate to display (live GPS or simulated stop)
    const getActiveLatLng = () => {
        if (busLoc && busLoc.latitude !== 0) {
            return [busLoc.latitude, busLoc.longitude];
        }
        if (stops.length > 0 && stops[simulatedIndex]) {
            return [stops[simulatedIndex].latitude, stops[simulatedIndex].longitude];
        }
        return [10.9870, 76.9620]; // Coimbatore default center
    };

    // 1. Initialize Map once stops are loaded
    useEffect(() => {
        if (stops.length === 0) return;

        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);

        const routePath = stops.map(stop => [stop.latitude, stop.longitude]);
        const initialLatLng = getActiveLatLng();

        // Safe Leaflet cleanup to avoid container reinitialization crashes
        if (mapRef.current) {
            mapRef.current.remove();
            mapRef.current = null;
        }

        const map = L.map("parent-live-map", {
            center: initialLatLng,
            zoom: 13
        });
        mapRef.current = map;

        L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
            attribution: "&copy; <a href='https://carto.com/'>CARTO</a>"
        }).addTo(map);

        L.polyline(routePath, {
            color: "#3B82F6",
            weight: 6,
            opacity: 0.8,
            dashArray: "3, 9"
        }).addTo(map);

        // Draw Stop markers and keep refs
        stopMarkersRef.current = stops.map((stop, index) => {
            let icon = upcomingStopIcon;
            const status = getStopStatus(stop, index);
            if (status === "Passed") icon = greenStopIcon;
            else if (status === "Current Stop") icon = blueStopIcon;
            if (index === stops.length - 1) icon = schoolDestinationIcon;

            return L.marker([stop.latitude, stop.longitude], { icon })
                .bindPopup(`<div style="color:#0B1020; font-family:Poppins;"><b>Stop #${stop.stopOrder}: ${stop.stopName}</b><br/>ETA: ${stop.eta}</div>`)
                .addTo(map);
        });

        // Add Active Live Bus marker
        busMarkerRef.current = L.marker(initialLatLng, { icon: liveBusMarkerIcon })
            .bindPopup(`<div style="color:#0B1020; font-family:Poppins;"><b>Live Bus Position</b></div>`)
            .addTo(map);

        setLastRefresh(new Date().toLocaleTimeString());

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
            link.remove();
        };
    }, [stops]);

    // 2. Reposition marker and fly map smoothly when busLoc or simulatedIndex changes
    useEffect(() => {
        if (!mapRef.current || !busMarkerRef.current || stops.length === 0) return;

        const nextLatLng = getActiveLatLng();
        
        mapRef.current.flyTo(nextLatLng, mapRef.current.getZoom(), {
            animate: true,
            duration: 1.2
        });

        busMarkerRef.current.setLatLng(nextLatLng);

        // Redraw stop marker states dynamically
        stopMarkersRef.current.forEach((marker, index) => {
            const stop = stops[index];
            let icon = upcomingStopIcon;
            const status = getStopStatus(stop, index);
            if (status === "Passed") icon = greenStopIcon;
            else if (status === "Current Stop") icon = blueStopIcon;
            if (index === stops.length - 1) icon = schoolDestinationIcon;
            marker.setIcon(icon);
        });
    }, [busLoc, simulatedIndex, stops]);

    // Map resizing triggers on fullscreen toggle
    useEffect(() => {
        setTimeout(() => {
            if (mapRef.current) {
                mapRef.current.invalidateSize();
            }
        }, 200);
    }, [isFullscreen]);

    const getStopStatus = (stop, index) => {
        if (busLoc) {
            const busStopIdx = stops.findIndex(s => Math.abs(s.latitude - busLoc.latitude) < 0.001 && Math.abs(s.longitude - busLoc.longitude) < 0.001);
            if (busStopIdx !== -1) {
                if (index < busStopIdx) return "Passed";
                if (index === busStopIdx) return "Current Stop";
                return "Upcoming";
            }
        }
        // Fallback to client-side simulated index
        if (index < simulatedIndex) return "Passed";
        if (index === simulatedIndex) return "Current Stop";
        return "Upcoming";
    };

    const handleCenterMap = () => {
        if (mapRef.current) {
            const centerLatLng = getActiveLatLng();
            mapRef.current.setView(centerLatLng, 14);
            showToast("Centered map onto live bus location");
        }
    };

    const toggleFullscreen = () => {
        setIsFullscreen(!isFullscreen);
        showToast(isFullscreen ? "Exited fullscreen mode" : "Entered fullscreen mode");
    };

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    if (loading || !dashboard) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Parent Portal</span> / <span className="breadcrumb-item-active">Track Bus</span>
                </div>
                <div className="skeleton-box" style={{ height: '350px', borderRadius: '18px' }}></div>
            </div>
        );
    }

    // Resolve timeline stop list details
    const resolvedStops = stops.map((stop, idx) => {
        const status = getStopStatus(stop, idx);
        let statusText = "⚪ Upcoming Stop";
        let badgeClass = "badge-secondary";
        
        if (status === "Passed") {
            statusText = "🟢 Passed Stop";
            badgeClass = "badge-success";
        } else if (status === "Current Stop") {
            statusText = "🔵 Current Stop";
            badgeClass = "badge-primary";
        }

        return {
            ...stop,
            status,
            statusText,
            badgeClass
        };
    });

    const activeStopIndex = stops.findIndex(s => getStopStatus(s, stops.indexOf(s)) === "Current Stop");
    const activeIndex = activeStopIndex !== -1 ? activeStopIndex : 0;
    
    // Telemetry information
    const currentStopName = stops[activeIndex]?.stopName || "On Route";
    const nextStopName = activeIndex + 1 < stops.length ? stops[activeIndex + 1].stopName : "School (KIT Campus)";
    const speedVal = busLoc ? busLoc.speed : 42;
    const etaVal = busLoc ? busLoc.eta : (stops[activeIndex]?.eta || "08:30 AM");
    const distanceRemaining = Math.max(0, (stops.length - 1 - activeIndex) * 2.2).toFixed(1);

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            
            <style>{`
                @keyframes pulseCurrent {
                    0% { transform: scale(1); box-shadow: 0 0 10px rgba(59, 130, 246, 0.6); }
                    50% { transform: scale(1.15); box-shadow: 0 0 25px rgba(59, 130, 246, 0.8), 0 0 35px rgba(59, 130, 246, 0.4); }
                    100% { transform: scale(1); box-shadow: 0 0 10px rgba(59, 130, 246, 0.6); }
                }
                @keyframes busWobble {
                    0% { transform: scale(1) translateY(0); }
                    50% { transform: scale(1.08) translateY(-4px); }
                    100% { transform: scale(1) translateY(0); }
                }
                .stop-row {
                    display: flex;
                    align-items: flex-start;
                    gap: 14px;
                    padding-bottom: 20px;
                    position: relative;
                }
                .stop-row::after {
                    content: '';
                    position: absolute;
                    left: 21px;
                    top: 24px;
                    bottom: 0;
                    width: 2px;
                    background: rgba(255, 255, 255, 0.08);
                    z-index: 1;
                }
                .stop-row:last-child::after {
                    display: none;
                }
                .stop-circle {
                    width: 16px;
                    height: 16px;
                    border-radius: 50%;
                    background: #1B223B;
                    border: 3px solid #CBD5E1;
                    z-index: 2;
                    margin-top: 5px;
                    transition: all 0.3s ease;
                }
                .stop-circle.passed {
                    background: #22C55E;
                    border-color: #22C55E;
                    box-shadow: 0 0 10px rgba(34, 197, 94, 0.5);
                }
                .stop-circle.current {
                    background: #3B82F6;
                    border-color: #FFFFFF;
                    box-shadow: 0 0 15px rgba(59, 130, 246, 0.8), 0 0 25px rgba(59, 130, 246, 0.4);
                    animation: pulseCurrent 1.5s infinite;
                }
                .stop-circle.upcoming {
                    background: #131A2E;
                    border-color: #64748B;
                }
                .fullscreen-map {
                    position: fixed !important;
                    top: 0 !important;
                    left: 0 !important;
                    width: 100vw !important;
                    height: 100vh !important;
                    z-index: 99999 !important;
                    border-radius: 0 !important;
                }
            `}</style>

            {/* Toast Alerts */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : "⚠️"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Breadcrumbs and Title */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Parent Portal</span> / <span className="breadcrumb-item-active">Live Bus Tracking</span>
                    </div>
                    <h2 className="fw-bold animate-fade-in" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif', margin: 0 }}>
                        🚌 Live Bus Tracking
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Track your child's assigned school bus in real time.
                    </p>
                </div>
                <button className="btn-custom btn-custom-secondary" onClick={() => navigate("/parent-dashboard")}>
                    Back to Dashboard
                </button>
            </div>

            {/* TOP INFORMATION CARD */}
            <div className="card-custom">
                <div className="row g-4">
                    <div className="col-md-3 border-end-custom">
                        <div className="small text-muted">👨‍🎓 STUDENT NAME</div>
                        <div className="fw-bold mt-1 text-white" style={{ fontSize: '16px' }}>{dashboard.studentName}</div>
                        <div className="small text-muted mt-1">Class: {dashboard.class}</div>
                    </div>
                    <div className="col-md-3 border-end-custom">
                        <div className="small text-muted">🚌 ASSIGNED BUS</div>
                        <div className="fw-bold mt-1 text-white" style={{ fontSize: '16px' }}>Bus {dashboard.busNumber}</div>
                        <span className="badge-custom badge-success mt-1 d-inline-block">Status: {busLoc?.status || "Running"}</span>
                    </div>
                    <div className="col-md-3 border-end-custom">
                        <div className="small text-muted">👨‍✈️ ASSIGNED DRIVER</div>
                        <div className="fw-bold mt-1 text-white" style={{ fontSize: '16px' }}>{dashboard.driverName}</div>
                        <a href={`tel:${dashboard.driverPhone}`} className="text-decoration-none small text-success fw-bold d-block mt-1">📞 {dashboard.driverPhone}</a>
                    </div>
                    <div className="col-md-3">
                        <div className="small text-muted">🛣️ ACTIVE BUS ROUTE</div>
                        <div className="fw-bold mt-1 text-white" style={{ fontSize: '15px' }}>{dashboard.routeName || "Route 1"}</div>
                        <div className="small text-muted mt-1" style={{ fontSize: '11px' }}>
                            📍 Ukkadam ➔ Peelandu (KIT)
                        </div>
                    </div>
                </div>
                <hr style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', margin: '18px 0' }} />
                <div className="row g-4 text-center text-md-start">
                    <div className="col-md-3 col-6">
                        <span className="small text-muted">📍 SOURCE LOCATION</span>
                        <div className="fw-semibold mt-1 text-white" style={{ fontSize: '13px' }}>Ukkadam, Coimbatore</div>
                    </div>
                    <div className="col-md-3 col-6">
                        <span className="small text-muted">🏫 DESTINATION CAMPUS</span>
                        <div className="fw-semibold mt-1 text-white" style={{ fontSize: '13px' }}>Karpagam Inst. of Tech.</div>
                    </div>
                    <div className="col-md-3 col-6">
                        <span className="small text-muted">🟢 CURRENT STATUS</span>
                        <div className="fw-bold mt-1 text-success" style={{ fontSize: '13px' }}>
                            {busLoc ? "Live GPS Connected" : "Simulation Fallback Mode"}
                        </div>
                    </div>
                    <div className="col-md-3 col-6">
                        <span className="small text-muted">⏰ ESTIMATED ARRIVAL</span>
                        <div className="fw-bold mt-1 text-warning" style={{ fontSize: '13px' }}>{etaVal}</div>
                    </div>
                </div>
            </div>

            {/* Main Interactive Tracking Grid */}
            <div className="row g-4">
                
                {/* Left Column: Bus Stops Timeline */}
                <div className="col-lg-3 col-md-5">
                    <div className="card-custom h-100" style={{ maxHeight: '550px', overflowY: 'auto' }}>
                        <h4 className="fw-bold mb-3" style={{ fontSize: '16px', color: '#FFFFFF', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px' }}>
                            📋 Stops & Timeline
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            {resolvedStops.map((stop) => (
                                <div className="stop-row" key={stop.stopId}>
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 10 }}>
                                        <div className={`stop-circle ${stop.status === "Passed" ? "passed" : stop.status === "Current Stop" ? "current" : "upcoming"}`}></div>
                                        <span className="small text-muted mt-1 fw-bold" style={{ fontSize: '10px' }}>#{stop.stopOrder}</span>
                                    </div>
                                    <div>
                                        <div className="fw-semibold" style={{ color: stop.status === "Current Stop" ? '#3B82F6' : '#FFFFFF', fontSize: '14px' }}>
                                            {stop.stopName}
                                        </div>
                                        <div className="d-flex gap-2 align-items-center mt-1">
                                            <span className="text-muted small" style={{ fontSize: '11px' }}>⏱️ ETA: {stop.eta}</span>
                                            <span className={`badge-custom ${stop.badgeClass}`} style={{ padding: '2px 8px', fontSize: '9px' }}>
                                                {stop.statusText}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Center Column: Interactive Leaflet Map */}
                <div className="col-lg-6 col-md-7">
                    <div className={`card-custom p-2 d-flex flex-column justify-content-between ${isFullscreen ? 'fullscreen-map' : ''}`} style={{ minHeight: '480px', position: 'relative', height: isFullscreen ? '100vh' : '100%' }}>
                        
                        {/* Floating overlay card at top left inside map */}
                        {!isFullscreen && (
                            <div style={{
                                position: 'absolute',
                                top: '20px',
                                left: '20px',
                                background: 'rgba(19, 26, 46, 0.85)',
                                backdropFilter: 'blur(10px)',
                                padding: '12px 18px',
                                borderRadius: '12px',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                zIndex: 1000,
                                maxWidth: '240px'
                            }}>
                                <div className="fw-bold text-main" style={{ fontSize: '14px', color: '#FFFFFF' }}>GPS Telemetry Info</div>
                                <div style={{ fontSize: '12px', color: '#CBD5E1', display: 'flex', flexDirection: 'column', gap: '3px', marginTop: '6px' }}>
                                    <span>Bus: <b>Bus {dashboard.busNumber}</b></span>
                                    <span>Speed: <b>{speedVal} km/h</b></span>
                                    <span>ETA: <b>{etaVal}</b></span>
                                </div>
                            </div>
                        )}

                        {/* Full Screen overlay */}
                        <div style={{
                            position: 'absolute',
                            top: '20px',
                            right: '20px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            zIndex: 1000
                        }}>
                            <button className="btn-custom btn-custom-secondary" style={{ padding: '6px 12px', minWidth: '40px', height: '40px', borderRadius: '8px', background: 'rgba(19, 26, 46, 0.9)' }} onClick={toggleFullscreen} title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Option"}>
                                🗖
                            </button>
                        </div>

                        {/* Interactive Map Render */}
                        <div id="parent-live-map" style={{ 
                            height: isFullscreen ? '100%' : '440px', 
                            width: "100%", 
                            borderRadius: isFullscreen ? '0' : '14px'
                        }}></div>

                        {/* Action buttons below the map */}
                        <div className="d-flex justify-content-between gap-3 mt-3 px-2 pb-2">
                            {/* Track My Bus glowing button to center onto bus */}
                            <button className="btn-custom btn-custom-primary flex-grow-1" style={{ height: '44px', fontWeight: 'bold', boxShadow: '0 0 15px rgba(124, 58, 237, 0.4)' }} onClick={handleCenterMap}>
                                📍 Track My Bus
                            </button>
                            <a href={`tel:${dashboard.driverPhone}`} className="btn-custom btn-custom-secondary flex-grow-1 text-center text-white" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '44px' }}>
                                📞 Call Driver
                            </a>
                        </div>
                    </div>
                </div>

                {/* Right Column: Live Bus Details & Smart Notifications */}
                <div className="col-lg-3 col-md-12">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', height: '100%' }}>
                        
                        {/* 1. Live Bus Details Telemetry */}
                        <div className="card-custom">
                            <h4 className="fw-bold mb-3" style={{ fontSize: '15px', color: '#FFFFFF', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px' }}>
                                ⚡ Live Bus Details
                            </h4>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">Bus Number</span>
                                    <strong className="text-white">Bus {dashboard.busNumber}</strong>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">Driver Name</span>
                                    <strong className="text-white">{dashboard.driverName}</strong>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">Current Location coordinates</span>
                                    <strong className="text-white">
                                        {getActiveLatLng()[0].toFixed(5)}, {getActiveLatLng()[1].toFixed(5)}
                                    </strong>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">Current Stop</span>
                                    <strong className="text-primary">{currentStopName}</strong>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">Next Stop</span>
                                    <strong className="text-info">{nextStopName}</strong>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">Operational Speed</span>
                                    <strong className="text-success">{speedVal} km/h</strong>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">Distance Remaining</span>
                                    <strong className="text-white">{distanceRemaining} km</strong>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">Estimated Arrival (ETA)</span>
                                    <strong className="text-warning">{etaVal}</strong>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span className="text-muted small d-block">GPS Time</span>
                                    <span className="text-muted">{lastRefresh || "Connecting..."}</span>
                                </div>
                            </div>
                        </div>

                        {/* 2. SMART NOTIFICATION PANEL */}
                        <div className="card-custom flex-grow-1" style={{ maxHeight: '280px', overflowY: 'auto' }}>
                            <h4 className="fw-bold mb-3" style={{ fontSize: '15px', color: '#FFFFFF', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px' }}>
                                🔔 Smart Alerts Panel
                            </h4>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {notifications.length === 0 ? (
                                    <div className="text-muted small text-center py-4">No recent parent alerts.</div>
                                ) : (
                                    notifications.slice(0, 4).map((item) => (
                                        <div key={item.notificationId} style={{ 
                                            padding: '8px 10px', 
                                            borderRadius: '8px', 
                                            background: item.title.includes('Started') || item.title.includes('Arrived') ? 'rgba(34, 197, 94, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                                            border: '1px solid rgba(255, 255, 255, 0.04)'
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span className="fw-semibold text-white" style={{ fontSize: '12px' }}>{item.title}</span>
                                                <span className="text-muted" style={{ fontSize: '9px' }}>
                                                    {new Date(item.createdDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                            <p className="text-muted" style={{ fontSize: '11px', margin: '4px 0 0 0', lineHeight: '1.4' }}>
                                                {item.message}
                                            </p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                    </div>
                </div>

            </div>

        </div>
    );
}

export default ParentBusTracking;
