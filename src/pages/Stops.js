import { useEffect, useState } from "react";
import api from "../services/api";

function Stops() {
    const [stopsList, setStopsList] = useState([]);
    const [buses, setBuses] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [loading, setLoading] = useState(true);

    // Search query state
    const [searchQuery, setSearchQuery] = useState("");

    // Modal forms states
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [viewingConfig, setViewingConfig] = useState(null);

    // Form inputs state
    const [config, setConfig] = useState({
        id: "",
        busId: "",
        busNumber: "",
        routeId: "",
        routeName: "",
        source: "",
        stop1: "",
        stop2: "",
        stop3: "",
        stop4: "",
        destination: ""
    });

    // Alert toast states
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    useEffect(() => {
        loadData();
    }, []);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadData = async () => {
        setLoading(true);
        try {
            const [busesRes, routesRes] = await Promise.all([
                api.get("/Buses").catch(() => ({ data: [] })),
                api.get("/Routes").catch(() => ({ data: [] }))
            ]);

            setBuses(busesRes.data);
            setRoutes(routesRes.data);

            // Fetch stop configurations from localStorage
            const stored = localStorage.getItem("bus_stops_configurations");
            if (stored) {
                setStopsList(JSON.parse(stored));
            } else {
                // Seed default configurations matching the database active buses
                const defaults = [
                    {
                        id: "config_5",
                        busId: "5",
                        busNumber: "TN29BA1257",
                        routeId: "1",
                        routeName: "pollachi",
                        source: "karpagam",
                        stop1: "Othakkalmandapam",
                        stop2: "Eachanari",
                        stop3: "SIDCO",
                        stop4: "Sundarapuram",
                        destination: "malumichampatti"
                    },
                    {
                        id: "config_18",
                        busId: "18",
                        busNumber: "TN29BA1234",
                        routeId: "1",
                        routeName: "pollachi",
                        source: "karpagam",
                        stop1: "Othakkalmandapam",
                        stop2: "SIDCO",
                        stop3: "Sundarapuram",
                        stop4: "Eachanari",
                        destination: "malumichampatti"
                    },
                    {
                        id: "config_19",
                        busId: "19",
                        busNumber: "TN29BA2345",
                        routeId: "3",
                        routeName: "tiruppur",
                        source: "tirupur",
                        stop1: "Avinashi",
                        stop2: "Karumathampatti",
                        stop3: "Kaniyur",
                        stop4: "Neelambur",
                        destination: "karpagam institute of technology,coimbatore"
                    },
                    {
                        id: "config_20",
                        busId: "20",
                        busNumber: "TN29BA3456",
                        routeId: "4",
                        routeName: "mettupalayam",
                        source: "mettupalayam",
                        stop1: "Karamadai",
                        stop2: "Thoppampatti",
                        stop3: "Tudiyalur",
                        stop4: "Saibaba Colony",
                        destination: "karpagam institute of technology,coimbatore"
                    },
                    {
                        id: "config_21",
                        busId: "21",
                        busNumber: "TN29BA4567",
                        routeId: "5",
                        routeName: "singanallur",
                        source: "singanallur",
                        stop1: "Hope College",
                        stop2: "Peelamedu",
                        stop3: "Lakshmi Mills",
                        stop4: "Gandhipuram",
                        destination: "karpagam institute of technology,coimbatore"
                    },
                    {
                        id: "config_23",
                        busId: "23",
                        busNumber: "TN29BA5678",
                        routeId: "6",
                        routeName: "gandhipuram",
                        source: "gandhipuram",
                        stop1: "Town Hall",
                        stop2: "Ukkadam",
                        stop3: "Podanur",
                        stop4: "Kurichi",
                        destination: "karpagam institute of technology,coimbatore"
                    },
                    {
                        id: "config_25",
                        busId: "25",
                        busNumber: "TN29BA6789",
                        routeId: "7",
                        routeName: "madukkarai",
                        source: "madukkarai",
                        stop1: "L&T Bypass",
                        stop2: "Chettipalayam",
                        stop3: "Echanari",
                        stop4: "Sundarapuram",
                        destination: "karpagam institute of technology,coimbatore"
                    },
                    {
                        id: "config_26",
                        busId: "26",
                        busNumber: "TN29BA7890",
                        routeId: "2",
                        routeName: "pollachi",
                        source: "karpagam",
                        stop1: "Othakkalmandapam",
                        stop2: "SIDCO",
                        stop3: "Sundarapuram",
                        stop4: "Kurichi",
                        destination: "okkadam"
                    }
                ];
                localStorage.setItem("bus_stops_configurations", JSON.stringify(defaults));
                setStopsList(defaults);
            }
        } catch (error) {
            console.error("Error loading initial lists:", error);
            showToast("Failed to connect database registries", "danger");
        } finally {
            setLoading(false);
        }
    };

    // Auto-fill route properties based on select bus dropdown choice
    const handleBusChange = (e) => {
        const selectedBusId = e.target.value;
        if (!selectedBusId) {
            setConfig({
                ...config,
                busId: "",
                busNumber: "",
                routeId: "",
                routeName: "",
                source: "",
                destination: ""
            });
            return;
        }

        const selectedBus = buses.find(b => b.busId.toString() === selectedBusId);
        if (selectedBus) {
            const resolvedRoute = routes.find(r => r.routeId === selectedBus.routeId);
            setConfig({
                ...config,
                busId: selectedBusId,
                busNumber: selectedBus.busNumber,
                routeId: selectedBus.routeId.toString(),
                routeName: resolvedRoute ? resolvedRoute.routeName : "N/A",
                source: resolvedRoute ? resolvedRoute.startPoint : "N/A",
                destination: resolvedRoute ? resolvedRoute.endPoint : "N/A"
            });
        }
    };

    const handleTextChange = (e) => {
        setConfig({
            ...config,
            [e.target.name]: e.target.value
        });
    };

    const handleOpenAdd = () => {
        setConfig({
            id: "",
            busId: "",
            busNumber: "",
            routeId: "",
            routeName: "",
            source: "",
            stop1: "",
            stop2: "",
            stop3: "",
            stop4: "",
            destination: ""
        });
        setShowModal(true);
    };

    const handleEditClick = (item) => {
        setConfig({ ...item });
        setShowModal(true);
    };

    const handleReset = () => {
        if (config.id) {
            // Restore original values
            const original = stopsList.find(c => c.id === config.id);
            if (original) setConfig({ ...original });
        } else {
            setConfig({
                id: "",
                busId: "",
                busNumber: "",
                routeId: "",
                routeName: "",
                source: "",
                stop1: "",
                stop2: "",
                stop3: "",
                stop4: "",
                destination: ""
            });
        }
        showToast("Form fields reset", "info");
    };

    const handleDelete = (id, busNum) => {
        const confirmDelete = window.confirm(`Delete stops configuration for Bus ${busNum}?`);
        if (!confirmDelete) return;

        const updated = stopsList.filter(item => item.id !== id);
        localStorage.setItem("bus_stops_configurations", JSON.stringify(updated));
        setStopsList(updated);
        showToast("Stops configuration deleted", "warning");
    };

    const handleSave = () => {
        // 1. Check all four stops are filled
        if (!config.busId || !config.stop1.trim() || !config.stop2.trim() || !config.stop3.trim() || !config.stop4.trim()) {
            showToast("Save only if all four stop fields are filled.", "danger");
            return;
        }

        const stopsArray = [
            config.stop1.trim().toLowerCase(),
            config.stop2.trim().toLowerCase(),
            config.stop3.trim().toLowerCase(),
            config.stop4.trim().toLowerCase()
        ];

        // 2. Prevent duplicate intermediate stops
        const uniqueStops = new Set(stopsArray);
        if (uniqueStops.size !== 4) {
            showToast("A bus cannot have duplicate stop names.", "danger");
            return;
        }

        // 3. Source and Destination cannot be used again as intermediate stops
        const src = config.source.trim().toLowerCase();
        const dest = config.destination.trim().toLowerCase();
        if (stopsArray.includes(src) || stopsArray.includes(dest)) {
            showToast("Source and Destination cannot be used as intermediate stops.", "danger");
            return;
        }

        // 4. Prevent duplicate stop configurations for the same bus (only on create)
        if (!config.id) {
            const hasDuplicateBus = stopsList.some(item => item.busId.toString() === config.busId.toString());
            if (hasDuplicateBus) {
                showToast("Stop configurations already exist for this bus.", "danger");
                return;
            }
        }

        let updatedList = [];
        if (config.id) {
            // Update mode
            updatedList = stopsList.map(item => item.id === config.id ? { ...config } : item);
            showToast("Stops configuration updated successfully");
        } else {
            // Create mode
            const newConfig = {
                ...config,
                id: `config_${Date.now()}`
            };
            updatedList = [newConfig, ...stopsList];
            showToast("Stops configuration saved successfully");
        }

        localStorage.setItem("bus_stops_configurations", JSON.stringify(updatedList));
        setStopsList(updatedList);
        setShowModal(false);
    };

    // Filter table list
    const filteredConfigs = stopsList.filter(item => {
        const query = searchQuery.toLowerCase();
        return (
            item.busNumber.toLowerCase().includes(query) ||
            item.routeName.toLowerCase().includes(query) ||
            item.source.toLowerCase().includes(query) ||
            item.destination.toLowerCase().includes(query)
        );
    });

    if (loading) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Admin</span> / <span className="breadcrumb-item-active">Bus Stops</span>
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
                        <span>Admin Portal</span> / <span className="breadcrumb-item-active">Bus Stops Management</span>
                    </div>
                    <h2 className="fw-bold text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        📍 Bus Stops Management
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Configure the exactly 4 intermediate passenger pickup stops assigned to each route bus.
                    </p>
                </div>
                <button className="btn-custom btn-custom-primary" onClick={handleOpenAdd}>
                    ➕ Configure Stops
                </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="card-custom">
                <div className="row g-3 align-items-center">
                    <div className="col-md-8">
                        <label className="form-label-custom">Search Stops Registry</label>
                        <input 
                            type="text" 
                            className="form-control-custom" 
                            placeholder="Search by Bus Number, Route Name, Source or Destination..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="col-md-4 text-end mt-4">
                        <span className="text-muted small">
                            Total Configurations: <strong>{filteredConfigs.length} Registry Records</strong>
                        </span>
                    </div>
                </div>
            </div>

            {/* STOPS CONFIGURATION TABLE */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    <table className="table-custom">
                        <thead>
                            <tr>
                                <th>Bus Number</th>
                                <th>Route Name</th>
                                <th>Source (Start)</th>
                                <th>Stop 1</th>
                                <th>Stop 2</th>
                                <th>Stop 3</th>
                                <th>Stop 4</th>
                                <th>Destination (End)</th>
                                <th style={{ textAlign: 'center' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredConfigs.length === 0 ? (
                                <tr>
                                    <td colSpan="9" className="text-center py-5 text-muted">
                                        No bus stop configuration registries found matching query.
                                    </td>
                                </tr>
                            ) : (
                                filteredConfigs.map(item => (
                                    <tr key={item.id}>
                                        <td className="fw-bold text-white">{item.busNumber}</td>
                                        <td><span className="chip" style={{ fontSize: '12px', margin: 0 }}>{item.routeName}</span></td>
                                        <td style={{ color: '#A855F7', fontSize: '13px' }}>{item.source}</td>
                                        <td>{item.stop1}</td>
                                        <td>{item.stop2}</td>
                                        <td>{item.stop3}</td>
                                        <td>{item.stop4}</td>
                                        <td style={{ color: '#10B981', fontSize: '13px' }}>{item.destination}</td>
                                        <td>
                                            <div className="d-flex justify-content-center gap-2">
                                                <button 
                                                    className="action-btn-custom action-btn-info" 
                                                    onClick={() => {
                                                        setViewingConfig(item);
                                                        setShowViewModal(true);
                                                    }}
                                                >
                                                    👁️
                                                </button>
                                                <button 
                                                    className="action-btn-custom action-btn-success"
                                                    onClick={() => handleEditClick(item)}
                                                >
                                                    ✏️
                                                </button>
                                                <button 
                                                    className="action-btn-custom action-btn-danger"
                                                    onClick={() => handleDelete(item.id, item.busNumber)}
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL 1: ADD/EDIT CONFIGURATION MODAL */}
            {showModal && (
                <div className="modal-backdrop-custom">
                    <div className="modal-content-custom animate-zoom-in" style={{ maxWidth: '650px' }}>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h3 className="fw-bold text-white mb-0" style={{ fontSize: '19px' }}>
                                {config.id ? "✏️ Edit Bus Stop Configurations" : "📍 Configure Bus Intermediate Stops"}
                            </h3>
                            <button className="btn-close-custom" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label-custom">Bus Number *</label>
                                <select 
                                    className="form-control-custom"
                                    value={config.busId}
                                    onChange={handleBusChange}
                                    disabled={!!config.id} // Disable Bus selector on Edit
                                >
                                    <option value="">Select Bus...</option>
                                    {buses.map(b => (
                                        <option key={b.busId} value={b.busId.toString()}>{b.busNumber}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-md-6">
                                <label className="form-label-custom">Route Name (Auto-filled)</label>
                                <input type="text" className="form-control-custom text-muted" value={config.routeName} disabled />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label-custom">Source (Auto-filled)</label>
                                <input type="text" className="form-control-custom text-muted" value={config.source} disabled />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label-custom">Destination (Auto-filled)</label>
                                <input type="text" className="form-control-custom text-muted" value={config.destination} disabled />
                            </div>

                            <div className="col-12 mt-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                                <span className="fw-bold text-warning small">📍 INTERMEDIATE WAYPOINTS (ALL 4 REQUIRED)</span>
                            </div>

                            <div className="col-md-6">
                                <label className="form-label-custom">Stop 1 *</label>
                                <input type="text" name="stop1" className="form-control-custom" placeholder="First boarding stop name" value={config.stop1} onChange={handleTextChange} />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label-custom">Stop 2 *</label>
                                <input type="text" name="stop2" className="form-control-custom" placeholder="Second boarding stop name" value={config.stop2} onChange={handleTextChange} />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label-custom">Stop 3 *</label>
                                <input type="text" name="stop3" className="form-control-custom" placeholder="Third boarding stop name" value={config.stop3} onChange={handleTextChange} />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label-custom">Stop 4 *</label>
                                <input type="text" name="stop4" className="form-control-custom" placeholder="Fourth boarding stop name" value={config.stop4} onChange={handleTextChange} />
                            </div>
                        </div>

                        <div className="d-flex justify-content-end gap-2 mt-4">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn-custom btn-custom-secondary" onClick={handleReset}>Reset</button>
                            <button className="btn-custom btn-custom-primary" onClick={handleSave}>
                                {config.id ? "Update Stops" : "Save Stops"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: VIEW DETAILS MODAL */}
            {showViewModal && viewingConfig && (
                <div className="modal-backdrop-custom">
                    <div className="modal-content-custom animate-zoom-in" style={{ maxWidth: '550px' }}>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h3 className="fw-bold text-white mb-0" style={{ fontSize: '19px' }}>👁️ Bus Stops Configuration</h3>
                            <button className="btn-close-custom" onClick={() => setShowViewModal(false)}>✕</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <div className="small text-muted">BUS NUMBER</div>
                                    <div className="fw-bold text-white mt-1" style={{ fontSize: '16px' }}>{viewingConfig.busNumber}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">ROUTE NAME</div>
                                    <span className="chip mt-1" style={{ display: 'inline-block', margin: 0 }}>{viewingConfig.routeName}</span>
                                </div>

                                <div className="col-md-6">
                                    <div className="small text-muted">📍 SOURCE (START POINT)</div>
                                    <div className="fw-semibold mt-1" style={{ color: '#A855F7' }}>{viewingConfig.source}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">🏫 DESTINATION (END POINT)</div>
                                    <div className="fw-semibold mt-1" style={{ color: '#10B981' }}>{viewingConfig.destination}</div>
                                </div>

                                <div className="col-12 mt-2">
                                    <div className="small text-muted mb-2">INTERMEDIATE STOPS SEQUENCES</div>
                                    <div className="card-custom text-white" style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div>1️⃣ {viewingConfig.stop1}</div>
                                        <div>2️⃣ {viewingConfig.stop2}</div>
                                        <div>3️⃣ {viewingConfig.stop3}</div>
                                        <div>4️⃣ {viewingConfig.stop4}</div>
                                    </div>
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

export default Stops;
