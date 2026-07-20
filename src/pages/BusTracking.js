import { useEffect, useState, useRef } from "react";
import api from "../services/api";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function BusTracking() {
    const [buses, setBuses] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [students, setStudents] = useState([]);
    const [locations, setLocations] = useState([]);
    const [lastRefresh, setLastRefresh] = useState("");

    // Admin Filters states
    const [search, setSearch] = useState("");
    const [routeFilter, setRouteFilter] = useState("");
    const [driverFilter, setDriverFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    // Map instances
    const mapRef = useRef(null);
    const markersRef = useRef({});
    const pathRef = useRef(null);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Default Coimbatore Coordinates for Center
    const coimbatoreCenter = [11.0168, 76.9558];

    // Coimbatore Trichy Road Route Waypoints (Ukkadam to KIT Campus)
    const activeRoutePath = [
        [10.9870, 76.9620], // Ukkadam
        [10.9940, 76.9610], // Town Hall
        [10.9995, 76.9590], // Oppanakara Street
        [11.0180, 76.9680], // Gandhipuram
        [11.0105, 76.9850], // Lakshmi Mills
        [11.0020, 77.0250], // Singanallur
        [11.0235, 77.0280], // Hope College
        [11.0490, 77.0620], // Chinniyampalayam
        [11.0770, 77.1020], // Arasur
        [11.0790, 77.1350]  // KIT Campus (Karpagam)
    ];

    // Custom DivIcons for Map Markers
    const greenBusIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="font-size: 32px; filter: drop-shadow(0 0 10px #22C55E); animation: busWobble 1.5s infinite;">🚌</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
    });

    const yellowBusIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="font-size: 32px; filter: drop-shadow(0 0 10px #F59E0B); animation: busWobble 1.5s infinite;">🚌</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
    });

    const blueBusIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="font-size: 32px; filter: drop-shadow(0 0 10px #3B82F6); animation: busWobble 1.5s infinite;">🚌</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
    });

    const redBusIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="font-size: 32px; filter: drop-shadow(0 0 10px #EF4444); animation: busWobble 1.5s infinite;">🚌</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
    });

    const stopIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="background: #3B82F6; width: 10px; height: 10px; border-radius: 50%; border: 2px solid #FFFFFF; box-shadow: 0 0 6px #3B82F6;"></div>`,
        iconSize: [10, 10],
        iconAnchor: [5, 5]
    });

    useEffect(() => {
        // Load CSS stylesheet for leaflet maps
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);

        // Initialize Map
        if (mapRef.current) {
            mapRef.current.remove();
            mapRef.current = null;
        }

        mapRef.current = L.map("admin-live-map", {
            center: coimbatoreCenter,
            zoom: 12,
            zoomControl: true
        });

        // CartoDB Dark Matter tile layer for premium neon look
        L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
            attribution: "&copy; <a href='https://carto.com/'>CARTO</a>"
        }).addTo(mapRef.current);

        // Draw default Route Polyline
        pathRef.current = L.polyline(activeRoutePath, {
            color: "#3B82F6",
            weight: 5,
            opacity: 0.6,
            dashArray: "4, 8"
        }).addTo(mapRef.current);

        // Draw route stops
        activeRoutePath.forEach((stop, index) => {
            L.marker(stop, { icon: stopIcon })
                .bindPopup(`<div style="color:#0B1020;font-family:Poppins;"><b>Waypoint #${index + 1}</b></div>`)
                .addTo(mapRef.current);
        });

        loadData();

        // Dynamic Refresh Interval
        const refreshInterval = setInterval(() => {
            loadLocations();
        }, 5000);

        return () => {
            clearInterval(refreshInterval);
            link.remove();
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, []);

    // Re-draw Markers when locations or filters update
    useEffect(() => {
        if (!mapRef.current || locations.length === 0) return;

        // Clear existing markers
        Object.keys(markersRef.current).forEach(key => {
            mapRef.current.removeLayer(markersRef.current[key]);
        });
        markersRef.current = {};

        // Apply filters
        const filteredList = resolvedBusesList.filter(item => {
            const matchesSearch = item.busNumber.toLowerCase().includes(search.toLowerCase()) ||
                                  item.driverName.toLowerCase().includes(search.toLowerCase());
            const matchesRoute = routeFilter === "" || item.routeName === routeFilter;
            const matchesDriver = driverFilter === "" || item.driverName === driverFilter;
            const matchesStatus = statusFilter === "All" || item.status === statusFilter;
            return matchesSearch && matchesRoute && matchesDriver && matchesStatus;
        });

        // Add markers for filtered list
        filteredList.forEach(bus => {
            let icon = greenBusIcon;
            if (bus.status === "Delayed") icon = yellowBusIcon;
            if (bus.status === "Boarding") icon = blueBusIcon;
            if (bus.status === "Emergency") icon = redBusIcon;

            const marker = L.marker([bus.latitude, bus.longitude], { icon })
                .bindPopup(`
                    <div style="color:#0B1020; font-family:'Poppins', sans-serif; width: 220px; font-size: 13px;">
                        <h4 style="margin: 0 0 8px 0; font-weight:700; color:#1E293B;">🚌 Bus ${bus.busNumber}</h4>
                        <div style="display:flex; flex-direction:column; gap:4px;">
                            <span>Driver: <b>${bus.driverName}</b></span>
                            <span>Phone: <b>${bus.driverPhone}</b></span>
                            <span>Route: <b style="color:#2563EB;">${bus.routeName}</b></span>
                            <span>Speed: <b>${bus.speed} km/h</b></span>
                            <span>Students Count: <b>${bus.studentsCount} Pupils</b></span>
                            <span>ETA: <b style="color:#16A34A;">${bus.eta}</b></span>
                            <span>GPS Location: <b>${bus.latitude.toFixed(4)}, ${bus.longitude.toFixed(4)}</b></span>
                            <span>Status: <b style="color:${
                                bus.status === "On Route" ? "#16A34A" :
                                bus.status === "Delayed" ? "#D97706" :
                                bus.status === "Boarding" ? "#2563EB" : "#DC2626"
                            }">${bus.status}</b></span>
                        </div>
                    </div>
                `)
                .addTo(mapRef.current);

            markersRef.current[bus.busId] = marker;
        });
    }, [locations, search, routeFilter, driverFilter, statusFilter]);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadData = async () => {
        try {
            const [busRes, driverRes, routeRes, studentRes] = await Promise.all([
                api.get("/Buses").catch(() => ({ data: [] })),
                api.get("/Drivers").catch(() => ({ data: [] })),
                api.get("/Routes").catch(() => ({ data: [] })),
                api.get("/Students").catch(() => ({ data: [] }))
            ]);

            setBuses(busRes.data);
            setDrivers(driverRes.data);
            setRoutes(routeRes.data);
            setStudents(studentRes.data);

            await loadLocations();
        } catch (error) {
            console.error("Error loading admin tracking datasets:", error);
            showToast("Failed to fetch coordinates", "danger");
        }
    };

    const loadLocations = async () => {
        try {
            const res = await api.get("/BusLocation").catch(() => ({ data: [] }));
            setLocations(res.data);
            setLastRefresh(new Date().toLocaleTimeString());
        } catch (error) {
            console.error(error);
        }
    };

    // Construct unified Admin tracking metadata
    const resolvedBusesList = buses.map((bus, idx) => {
        const loc = locations.find(l => l.busId === bus.busId);
        const driver = drivers.find(d => d.driverId === bus.driverId);
        const route = routes.find(r => r.routeId === bus.routeId);
        const assignedStudents = students.filter(s => s.busId === bus.busId);

        // Simulated waypoints offset if location is missing from C# DB
        const defaultLat = activeRoutePath[idx % activeRoutePath.length][0];
        const defaultLng = activeRoutePath[idx % activeRoutePath.length][1];

        // Status mapping to match target colors (On Route, Delayed, Boarding, Emergency)
        const getMappedStatus = (raw) => {
            if (raw === "Moving" || raw === "Running" || !raw) return "On Route";
            if (raw === "Delayed" || raw === "Emergency" || raw === "Boarding") return raw;
            return "On Route";
        };

        return {
            busId: bus.busId,
            busNumber: bus.busNumber,
            driverName: driver ? driver.name : "Unassigned",
            driverPhone: driver ? driver.phone : "N/A",
            routeName: route ? route.routeName : "None Assigned",
            studentsCount: assignedStudents.length,
            latitude: loc ? loc.latitude : defaultLat,
            longitude: loc ? loc.longitude : defaultLng,
            speed: loc ? loc.speed : 40,
            status: getMappedStatus(loc?.status || bus.status),
            eta: loc ? loc.eta : "10 Mins"
        };
    });

    const handleLocateBus = (bus) => {
        if (mapRef.current && markersRef.current[bus.busId]) {
            mapRef.current.setView([bus.latitude, bus.longitude], 14);
            markersRef.current[bus.busId].openPopup();
            showToast(`Locating Bus ${bus.busNumber}`);
        }
    };

    const handleShowAllBuses = () => {
        if (mapRef.current && Object.keys(markersRef.current).length > 0) {
            const markers = Object.values(markersRef.current);
            const group = L.featureGroup(markers);
            mapRef.current.fitBounds(group.getBounds().pad(0.1));
            showToast("Fitting map boundaries to show all registered fleet markers");
        }
    };

    const toggleFullscreen = () => {
        setIsFullscreen(!isFullscreen);
        setTimeout(() => {
            if (mapRef.current) mapRef.current.invalidateSize();
        }, 300);
    };

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            
            {/* Embedded styles for bus wobble animation */}
            <style>{`
                @keyframes busWobble {
                    0% { transform: scale(1) translateY(0); }
                    50% { transform: scale(1.08) translateY(-3px); }
                    100% { transform: scale(1) translateY(0); }
                }
                .leaflet-popup-content-wrapper {
                    background: #FFFFFF;
                    border-radius: 12px;
                    box-shadow: 0 4px 20px rgba(0,0,0,0.15);
                }
                .leaflet-popup-tip {
                    background: #FFFFFF;
                }
                .tracking-fullscreen {
                    position: fixed !important;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    z-index: 9999;
                    background: #0B1020;
                    padding: 20px;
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

            {/* Page Header */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin</span> / <span className="breadcrumb-item-active">Fleet Tracking</span>
                    </div>
                    <h2 className="fw-bold" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif', margin: 0 }}>
                        🛡️ Live Bus Tracking Control Room
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Track every bus in the school simultaneously on one live map.
                    </p>
                </div>
                <div className="d-flex gap-2">
                    <button className="btn-custom btn-custom-secondary" onClick={loadLocations}>
                        🔄 Refresh GPS Data
                    </button>
                    <button className="btn-custom btn-custom-primary" onClick={handleShowAllBuses}>
                        🚍 Show All Buses
                    </button>
                </div>
            </div>

            {/* Admin filters card */}
            <div className="card-custom">
                <div className="row g-3">
                    <div className="col-md-3">
                        <label className="form-label-custom" style={{ fontSize: '12px', color: '#CBD5E1' }}>Search Bus / Driver</label>
                        <input 
                            type="text" 
                            className="form-control-custom" 
                            placeholder="Enter keyword..." 
                            value={search} 
                            onChange={(e) => setSearch(e.target.value)} 
                        />
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom" style={{ fontSize: '12px', color: '#CBD5E1' }}>Filter by Route</label>
                        <select className="form-control-custom" value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)}>
                            <option value="">All Routes</option>
                            {routes.map(r => (
                                <option key={r.routeId} value={r.routeName}>{r.routeName}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom" style={{ fontSize: '12px', color: '#CBD5E1' }}>Filter by Driver</label>
                        <select className="form-control-custom" value={driverFilter} onChange={(e) => setDriverFilter(e.target.value)}>
                            <option value="">All Drivers</option>
                            {drivers.map(d => (
                                <option key={d.driverId} value={d.name}>{d.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom" style={{ fontSize: '12px', color: '#CBD5E1' }}>Filter by Status</label>
                        <select className="form-control-custom" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            <option value="All">All Statuses</option>
                            <option value="On Route">On Route 🟢</option>
                            <option value="Delayed">Delayed 🟡</option>
                            <option value="Boarding">Boarding 🔵</option>
                            <option value="Emergency">Emergency 🔴</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Layout Grid */}
            <div className={`row g-4 ${isFullscreen ? 'tracking-fullscreen' : ''}`}>
                
                {/* Left side list of active buses */}
                <div className="col-lg-4 col-md-5">
                    <div className="card-custom h-100 d-flex flex-column justify-content-between" style={{ maxHeight: isFullscreen ? 'calc(100vh - 80px)' : '550px', overflowY: 'auto' }}>
                        <div>
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h4 className="fw-bold" style={{ fontSize: '16px', color: '#FFFFFF', margin: 0 }}>
                                    🚍 Active Bus Fleet ({resolvedBusesList.length})
                                </h4>
                                <span className="small text-muted" style={{ fontSize: '11px' }}>Updated: {lastRefresh}</span>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {resolvedBusesList.map(bus => (
                                    <div 
                                        key={bus.busId}
                                        onClick={() => handleLocateBus(bus)}
                                        style={{ 
                                            background: 'rgba(255,255,255,0.015)',
                                            border: '1px solid rgba(255,255,255,0.04)',
                                            borderRadius: '12px',
                                            padding: '14px',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease'
                                        }}
                                        className="table-row-hover"
                                    >
                                        <div className="d-flex justify-content-between align-items-center mb-2">
                                            <div className="fw-bold text-white fs-6">Bus {bus.busNumber}</div>
                                            <span className={`badge-custom ${
                                                bus.status === "On Route" ? "badge-success" :
                                                bus.status === "Delayed" ? "badge-warning" :
                                                bus.status === "Boarding" ? "badge-info" : "badge-danger"
                                            }`} style={{ margin: 0, padding: '2px 8px', fontSize: '9px' }}>
                                                {bus.status}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#CBD5E1', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            <span>Driver: <b>{bus.driverName}</b> (📞 {bus.driverPhone})</span>
                                            <span>Route: <b>{bus.routeName}</b></span>
                                            <div className="d-flex justify-content-between mt-1">
                                                <span>Speed: <strong className="text-info">{bus.speed} km/h</strong></span>
                                                <span>ETA: <strong className="text-success">{bus.eta}</strong></span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="mt-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                            <button className="btn-custom btn-custom-secondary w-100" onClick={toggleFullscreen}>
                                🖥️ {isFullscreen ? "Exit Full Screen" : "Full Screen Control"}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Right side: Map Canvas */}
                <div className="col-lg-8 col-md-7">
                    <div className="card-custom h-100 p-2" style={{ position: 'relative', minHeight: '550px' }}>
                        
                        {/* Map controls overlay card inside map view */}
                        <div style={{
                            position: 'absolute',
                            top: '20px',
                            right: '20px',
                            background: 'rgba(19, 26, 46, 0.85)',
                            backdropFilter: 'blur(10px)',
                            padding: '10px 14px',
                            borderRadius: '12px',
                            border: '1px solid rgba(255,255,255,0.08)',
                            zIndex: 1000,
                            display: 'flex',
                            gap: '8px'
                        }}>
                            <button className="btn-custom btn-custom-secondary" style={{ padding: '6px 12px', fontSize: '11px', margin: 0 }} onClick={handleShowAllBuses}>Locate All</button>
                            <button className="btn-custom btn-custom-secondary" style={{ padding: '6px 12px', fontSize: '11px', margin: 0 }} onClick={toggleFullscreen}>{isFullscreen ? "Exit Screen" : "Full Screen"}</button>
                        </div>

                        <div id="admin-live-map" style={{ 
                            height: isFullscreen ? 'calc(100vh - 120px)' : '536px', 
                            width: "100%", 
                            borderRadius: '14px',
                            boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5)'
                        }}></div>
                    </div>
                </div>

            </div>

        </div>
    );
}

export default BusTracking;