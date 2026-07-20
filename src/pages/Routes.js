import { useEffect, useState } from "react";
import api from "../services/api";

function Routes() {
    const [routes, setRoutes] = useState([]);
    const [buses, setBuses] = useState([]);
    const [drivers, setDrivers] = useState([]);
    
    // Modal & Toast states
    const [showModal, setShowModal] = useState(false);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    const [route, setRoute] = useState({
        routeId: 0,
        routeName: "",
        startPoint: "",
        endPoint: "",
        distance: ""
    });

    useEffect(() => {
        loadData();
    }, []);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadData = async () => {
        try {
            const [routeRes, busRes, driverRes] = await Promise.all([
                api.get("/Routes"),
                api.get("/Buses").catch(() => ({ data: [] })),
                api.get("/Drivers").catch(() => ({ data: [] }))
            ]);
            setRoutes(routeRes.data);
            setBuses(busRes.data);
            setDrivers(driverRes.data);
        } catch (error) {
            console.error("Error loading route data:", error);
            showToast("Failed to fetch route records", "danger");
        }
    };

    const handleChange = (e) => {
        setRoute({
            ...route,
            [e.target.name]: e.target.value
        });
    };

    const openAddModal = () => {
        setRoute({
            routeId: 0,
            routeName: "",
            startPoint: "",
            endPoint: "",
            distance: ""
        });
        setShowModal(true);
    };

    const editRoute = (item) => {
        setRoute({
            routeId: item.routeId,
            routeName: item.routeName,
            startPoint: item.startPoint,
            endPoint: item.endPoint,
            distance: item.distance.toString()
        });
        setShowModal(true);
    };

    const addRoute = async () => {
        if (!route.routeName || !route.startPoint || !route.endPoint || !route.distance) {
            showToast("Please fill in all fields", "warning");
            return;
        }

        try {
            const payload = {
                routeName: route.routeName,
                startPoint: route.startPoint,
                endPoint: route.endPoint,
                distance: parseFloat(route.distance)
            };
            await api.post("/Routes", payload);
            showToast("Route added successfully");
            setShowModal(false);
            loadData();
        } catch (error) {
            console.error(error);
            showToast("Failed to add route details", "danger");
        }
    };

    const updateRoute = async () => {
        if (!route.routeName || !route.startPoint || !route.endPoint || !route.distance) {
            showToast("Please fill in all fields", "warning");
            return;
        }

        try {
            const payload = {
                routeId: parseInt(route.routeId),
                routeName: route.routeName,
                startPoint: route.startPoint,
                endPoint: route.endPoint,
                distance: parseFloat(route.distance)
            };
            // Fixed PUT endpoint route path mismatch (PUT targets '/Routes' endpoint payload directly in C#)
            await api.put("/Routes", payload);
            showToast("Route updated successfully.");
            setShowModal(false);
            loadData();
        } catch (error) {
            console.error(error);
            showToast("Failed to update route details", "danger");
        }
    };

    const deleteRoute = async (id) => {
        const confirmDelete = window.confirm("Are you sure you want to delete this route?");
        if (!confirmDelete) return;

        try {
            await api.delete(`/Routes/${id}`);
            showToast("Route deleted successfully", "warning");
            loadData();
        } catch (error) {
            console.error(error);
            showToast("Unable to delete route record", "danger");
        }
    };

    // Calculate Estimated Time based on average speed (e.g. 30 km/h)
    const calculateETA = (distance) => {
        const speedKmh = 30; 
        const timeHours = distance / speedKmh;
        const totalMinutes = Math.round(timeHours * 60);
        
        if (totalMinutes < 60) {
            return `${totalMinutes} mins`;
        }
        const hrs = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;
        return mins > 0 ? `${hrs} hr ${mins} mins` : `${hrs} hr`;
    };

    const getAssignedBuses = (routeId) => {
        const assigned = buses.filter(b => b.routeId === routeId);
        return assigned.length > 0 
            ? assigned.map(b => `Bus ${b.busNumber}`).join(", ") 
            : "None Assigned";
    };

    const getAssignedDrivers = (routeId) => {
        const assignedBuses = buses.filter(b => b.routeId === routeId);
        if (assignedBuses.length > 0) {
            const names = assignedBuses.map(b => {
                const driver = drivers.find(d => d.driverId === b.driverId);
                return driver ? driver.name : "Unassigned";
            });
            return names.join(", ");
        }
        return "None Assigned";
    };

    const getRouteStatus = (routeId) => {
        const assignedBuses = buses.filter(b => b.routeId === routeId);
        const isAnyRunning = assignedBuses.some(b => b.status === "Running");
        return isAnyRunning ? "Active" : "Inactive";
    };

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Toast Alerts */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : toastType === "warning" ? "⚠️" : "❌"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Breadcrumbs and Title */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin</span> / <span className="breadcrumb-item-active">Routes</span>
                    </div>
                    <h2 className="fw-bold text-navy" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif' }}>
                        🛣️ Route Management
                    </h2>
                </div>
                <button className="btn-custom btn-custom-primary" onClick={openAddModal}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Add Route
                </button>
            </div>

            {/* Route Cards Layout */}
            {routes.length === 0 ? (
                <div className="card-custom text-center py-5 text-muted">
                    <div className="empty-state-container">
                        <div className="empty-state-icon">🛣️</div>
                        <div className="empty-state-title">No Routes Configured</div>
                        <div className="empty-state-desc">Define transportation pathways and stop schedules.</div>
                        <button className="btn-custom btn-custom-primary mt-3" onClick={openAddModal}>Add First Route</button>
                    </div>
                </div>
            ) : (
                <div className="card-list-grid">
                    {routes.map((item) => (
                        <div className="card-custom d-flex flex-column justify-content-between" key={item.routeId} style={{ background: '#131A2E' }}>
                            <div>
                                <div className="d-flex justify-content-between align-items-start mb-2">
                                    <div>
                                        <h3 className="fw-bold" style={{ fontFamily: 'Poppins, sans-serif', color: '#FFFFFF', margin: 0 }}>
                                            {item.routeName}
                                        </h3>
                                        <span style={{ color: '#94A3B8', fontSize: '11px' }}>Route ID: #{String(item.routeId).padStart(3, '0')}</span>
                                    </div>
                                    <span className="badge-custom" style={{ 
                                        background: getRouteStatus(item.routeId) === "Active" ? "rgba(34, 197, 94, 0.12)" : "rgba(239, 68, 68, 0.12)",
                                        color: getRouteStatus(item.routeId) === "Active" ? "#22C55E" : "#EF4444"
                                    }}>
                                        {getRouteStatus(item.routeId)}
                                    </span>
                                </div>
                                
                                <hr style={{ border: 0, borderTop: '1px solid rgba(255, 255, 255, 0.05)', margin: '12px 0' }} />

                                {/* Visual stops path */}
                                <div className="my-3" style={{ paddingLeft: '8px', borderLeft: '2px dashed var(--primary)', position: 'relative' }}>
                                    <div style={{ position: 'relative', paddingBottom: '12px' }}>
                                        <span style={{ position: 'absolute', left: '-13px', top: '2px', background: 'var(--primary)', width: '8px', height: '8px', borderRadius: '50%' }}></span>
                                        <div className="small text-muted" style={{ fontSize: '11px', textTransform: 'uppercase', color: '#CBD5E1' }}>Source Origin</div>
                                        <div className="fw-semibold" style={{ color: '#FFFFFF' }}>{item.startPoint}</div>
                                    </div>
                                    <div style={{ position: 'relative' }}>
                                        <span style={{ position: 'absolute', left: '-13px', bottom: '6px', background: 'var(--success)', width: '8px', height: '8px', borderRadius: '50%' }}></span>
                                        <div className="small text-muted" style={{ fontSize: '11px', textTransform: 'uppercase', color: '#CBD5E1' }}>Destination Terminus</div>
                                        <div className="fw-semibold" style={{ color: '#FFFFFF' }}>{item.endPoint}</div>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', background: 'rgba(255, 255, 255, 0.02)', padding: '12px', borderRadius: 'var(--radius-md)' }} className="mt-3">
                                    <div className="d-flex justify-content-between">
                                        <span style={{ color: '#CBD5E1' }}>Distance:</span>
                                        <span className="fw-bold" style={{ color: '#FFFFFF' }}>{item.distance} km</span>
                                    </div>
                                    <div className="d-flex justify-content-between">
                                        <span style={{ color: '#CBD5E1' }}>Estimated Time:</span>
                                        <span className="fw-bold" style={{ color: '#FFFFFF' }}>⏱️ {calculateETA(item.distance)}</span>
                                    </div>
                                    <div className="d-flex justify-content-between">
                                        <span style={{ color: '#CBD5E1' }}>Total Stops:</span>
                                        <span className="fw-bold" style={{ color: '#FFFFFF' }}>{Math.max(3, Math.round(item.distance / 4))} Stops</span>
                                    </div>
                                    <div className="d-flex justify-content-between">
                                        <span style={{ color: '#CBD5E1' }}>Bus Number:</span>
                                        <span className="fw-bold" style={{ color: '#3B82F6' }}>🚌 {getAssignedBuses(item.routeId)}</span>
                                    </div>
                                    <div className="d-flex justify-content-between">
                                        <span style={{ color: '#CBD5E1' }}>Driver Name:</span>
                                        <span className="fw-bold" style={{ color: '#A855F7' }}>👤 {getAssignedDrivers(item.routeId)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="d-flex justify-content-between gap-2 mt-4">
                                <button className="btn-custom btn-custom-secondary flex-grow-1" onClick={() => editRoute(item)}>
                                    Configure Route
                                </button>
                                <button className="btn-custom btn-custom-danger" onClick={() => deleteRoute(item.routeId)}>
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal Add/Edit */}
            {showModal && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom">
                        <div className="modal-header-custom">
                            <h4 className="fw-bold" style={{ color: '#FFFFFF' }}>
                                {route.routeId === 0 ? "🛣️ Create Route" : "✏️ Modify Route Configuration"}
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            <div className="form-group">
                                <label className="form-label-custom">Route Display Name</label>
                                <input 
                                    type="text" 
                                    name="routeName" 
                                    className="form-control-custom"
                                    placeholder="e.g. North Side Route, Express A"
                                    value={route.routeName}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-row-custom">
                                <div className="form-group">
                                    <label className="form-label-custom">Start Origin Point</label>
                                    <input 
                                        type="text" 
                                        name="startPoint" 
                                        className="form-control-custom"
                                        placeholder="Origin location"
                                        value={route.startPoint}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label-custom">End Terminal Destination</label>
                                    <input 
                                        type="text" 
                                        name="endPoint" 
                                        className="form-control-custom"
                                        placeholder="Terminal location"
                                        value={route.endPoint}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">One-Way Route Distance (km)</label>
                                <input 
                                    type="number" 
                                    name="distance" 
                                    className="form-control-custom"
                                    placeholder="Enter distance in kilometers"
                                    value={route.distance}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            {route.routeId === 0 ? (
                                <button className="btn-custom btn-custom-primary" onClick={addRoute}>Create Route</button>
                            ) : (
                                <button className="btn-custom btn-custom-warning" onClick={updateRoute}>Save Changes</button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Routes;