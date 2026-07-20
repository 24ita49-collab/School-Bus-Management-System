import { useEffect, useState } from "react";
import api from "../services/api";

function Buses() {
    const [buses, setBuses] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [students, setStudents] = useState([]);
    
    // Modal, Details, and Toast states
    const [showModal, setShowModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedBusDetails, setSelectedBusDetails] = useState(null);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");
    const [duplicateBusError, setDuplicateBusError] = useState(false);

    const [bus, setBus] = useState({
        busId: 0,
        busNumber: "",
        capacity: "",
        driverId: "",
        routeId: "",
        status: "Parked"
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
            const [busRes, driverRes, routeRes, studentRes] = await Promise.all([
                api.get("/Buses"),
                api.get("/Drivers").catch(() => ({ data: [] })),
                api.get("/Routes").catch(() => ({ data: [] })),
                api.get("/Students").catch(() => ({ data: [] }))
            ]);
            setBuses(busRes.data);
            setDrivers(driverRes.data);
            setRoutes(routeRes.data);
            setStudents(studentRes.data);
        } catch (error) {
            console.error("Error loading buses data:", error);
            showToast("Failed to load records", "danger");
        }
    };

    const handleChange = (e) => {
        if (e.target.name === "busNumber") {
            setDuplicateBusError(false);
        }
        setBus({
            ...bus,
            [e.target.name]: e.target.value
        });
    };

    const openAddModal = () => {
        setDuplicateBusError(false);
        setBus({
            busId: 0,
            busNumber: "",
            capacity: "",
            driverId: drivers.length > 0 ? drivers[0].driverId.toString() : "",
            routeId: routes.length > 0 ? routes[0].routeId.toString() : "",
            status: "Parked"
        });
        setShowModal(true);
    };

    const editBus = (item) => {
        setDuplicateBusError(false);
        setBus({
            busId: item.busId,
            busNumber: item.busNumber,
            capacity: item.capacity.toString(),
            driverId: item.driverId ? item.driverId.toString() : "",
            routeId: item.routeId ? item.routeId.toString() : "",
            status: item.status || "Parked"
        });
        setShowModal(true);
    };

    const viewDetails = (item) => {
        const assignedStudents = students.filter(s => s.busId === item.busId);
        const driver = drivers.find(d => d.driverId === item.driverId);
        const route = routes.find(r => r.routeId === item.routeId);
        
        setSelectedBusDetails({
            ...item,
            driverName: driver ? driver.name : "N/A",
            driverPhone: driver ? driver.phone : "N/A",
            routeName: route ? route.routeName : "N/A",
            routeStops: route ? `${route.startPoint} ➔ ${route.endPoint}` : "N/A",
            routeDistance: route ? `${route.distance} km` : "N/A",
            students: assignedStudents
        });
        setShowDetailsModal(true);
    };

    const addBus = async () => {
        if (!bus.busNumber || !bus.capacity || !bus.driverId || !bus.routeId) {
            showToast("Please fill in all fields", "warning");
            return;
        }

        const isDuplicate = buses.some(b => b.busNumber.trim().toLowerCase() === bus.busNumber.trim().toLowerCase());
        if (isDuplicate) {
            setDuplicateBusError(true);
            showToast("A bus with this Bus Number already exists.", "danger");
            return;
        }

        try {
            const payload = {
                busNumber: bus.busNumber,
                capacity: parseInt(bus.capacity),
                driverId: parseInt(bus.driverId),
                routeId: parseInt(bus.routeId),
                status: bus.status
            };
            await api.post("/Buses", payload);
            showToast("Bus added successfully.");
            setShowModal(false);
            loadData();
        } catch (error) {
            console.error(error);
            if (error.response && error.response.status === 409) {
                setDuplicateBusError(true);
                showToast("A bus with this Bus Number already exists.", "danger");
            } else {
                showToast("Failed to register bus", "danger");
            }
        }
    };

    const updateBus = async () => {
        if (!bus.busNumber || !bus.capacity || !bus.driverId || !bus.routeId) {
            showToast("Please fill in all fields", "warning");
            return;
        }

        const isDuplicate = buses.some(b => b.busId !== bus.busId && b.busNumber.trim().toLowerCase() === bus.busNumber.trim().toLowerCase());
        if (isDuplicate) {
            setDuplicateBusError(true);
            showToast("A bus with this Bus Number already exists.", "danger");
            return;
        }

        try {
            const payload = {
                busId: parseInt(bus.busId),
                busNumber: bus.busNumber,
                capacity: parseInt(bus.capacity),
                driverId: parseInt(bus.driverId),
                routeId: parseInt(bus.routeId),
                status: bus.status
            };
            await api.put(`/Buses/${bus.busId}`, payload);
            showToast("Bus configurations saved");
            setShowModal(false);
            loadData();
        } catch (error) {
            console.error(error);
            if (error.response && error.response.status === 409) {
                setDuplicateBusError(true);
                showToast("A bus with this Bus Number already exists.", "danger");
            } else {
                showToast("Failed to update bus details", "danger");
            }
        }
    };

    const deleteBus = async (id) => {
        const confirmDelete = window.confirm("Are you sure you want to delete this bus?");
        if (!confirmDelete) return;

        try {
            await api.delete(`/Buses/${id}`);
            showToast("Bus deleted successfully", "warning");
            loadData();
        } catch (error) {
            console.error(error);
            showToast("Unable to delete bus", "danger");
        }
    };

    const getDriverName = (driverId) => {
        const d = drivers.find(drv => drv.driverId === driverId);
        return d ? d.name : `N/A`;
    };

    const getRouteName = (routeId) => {
        const r = routes.find(rt => rt.routeId === routeId);
        return r ? r.routeName : `N/A`;
    };

    const getAvailableSeats = (busId, capacity) => {
        const count = students.filter(s => s.busId === busId).length;
        const available = capacity - count;
        return {
            available: available >= 0 ? available : 0,
            assigned: count
        };
    };

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Toast alerts */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : toastType === "warning" ? "⚠️" : "❌"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Embedded styles for bus card hover glow effects */}
            <style>{`
                .bus-card-custom {
                    background: #131A2E;
                    backdrop-filter: var(--glass-blur);
                    border-radius: 18px;
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    padding: 28px;
                    position: relative;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
                    box-shadow: var(--shadow-sm);
                }
                .bus-card-custom:hover {
                    transform: translateY(-5px);
                    border-color: rgba(124, 58, 237, 0.35);
                    box-shadow: var(--shadow-lg), 0 0 20px rgba(124, 58, 237, 0.15), 0 0 20px rgba(59, 130, 246, 0.10);
                }
                .bus-card-icon {
                    font-size: 36px;
                    transition: all 0.3s ease;
                    display: inline-block;
                }
                .bus-card-custom:hover .bus-card-icon {
                    filter: drop-shadow(0 0 8px rgba(124, 58, 237, 0.6)) drop-shadow(0 0 14px rgba(59, 130, 246, 0.4));
                    transform: scale(1.1) rotate(-5deg);
                }
                .bus-detail-row {
                    display: flex;
                    justify-content: space-between;
                    font-size: 14px;
                    font-family: 'Poppins', sans-serif;
                }
                .bus-detail-label {
                    color: #CBD5E1;
                    font-weight: 500;
                }
                .bus-detail-value {
                    color: #FFFFFF;
                    font-weight: 700;
                }
            `}</style>

            {/* Floating Action Button (FAB) */}
            <button className="fab-btn" onClick={openAddModal} title="Register Vehicle">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
            </button>

            {/* Breadcrumbs and Title */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin</span> / <span className="breadcrumb-item-active">Buses</span>
                    </div>
                    <h2 className="fw-bold" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif' }}>
                        🚌 Bus Fleet Management
                    </h2>
                </div>
                <button className="btn-custom btn-custom-primary" onClick={openAddModal}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Add Bus
                </button>
            </div>

            {/* Bus Cards Grid */}
            {buses.length === 0 ? (
                <div className="card-custom text-center py-5 text-muted">
                    <div className="empty-state-container">
                        <div className="empty-state-icon">🚌</div>
                        <div className="empty-state-title">No Buses Registered</div>
                        <div className="empty-state-desc">Start adding vehicles to your transportation network fleet.</div>
                    </div>
                </div>
            ) : (
                <div className="card-list-grid">
                    {buses.map((item) => {
                        const seats = getAvailableSeats(item.busId, item.capacity);
                        const seatPercentage = Math.round((seats.assigned / item.capacity) * 100);
                        const mockLocation = item.status === "Running" ? "Near Hope College" : "Bus Depot";
                        
                        return (
                            <div className="bus-card-custom" key={item.busId}>
                                <div className="d-flex justify-content-between align-items-start mb-3">
                                    <div className="bus-card-icon">🚌</div>
                                    <span className="badge-custom" style={{ 
                                        background: item.status === "Running" ? "rgba(34, 197, 94, 0.15)" : "rgba(239, 68, 68, 0.15)",
                                        color: item.status === "Running" ? "#22C55E" : "#EF4444",
                                        fontWeight: '600'
                                    }}>
                                        {item.status === "Running" ? "Running" : "Parked"}
                                    </span>
                                </div>
                                
                                <div>
                                    <h3 className="fw-bold mb-1 text-main" style={{ fontSize: '20px', fontFamily: 'Poppins, sans-serif', color: '#FFFFFF' }}>
                                        Bus {item.busNumber}
                                    </h3>
                                    <div className="small mb-3" style={{ color: '#94A3B8' }}>
                                        Bus ID: #{String(item.busId).padStart(3, '0')}
                                    </div>
                                    
                                    <hr style={{ border: 0, borderTop: '1px solid rgba(255, 255, 255, 0.05)', margin: '14px 0' }} />
                                    
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        <div className="bus-detail-row">
                                            <span className="bus-detail-label">Driver Name:</span>
                                            <span className="bus-detail-value">👤 {getDriverName(item.driverId)}</span>
                                        </div>
                                        <div className="bus-detail-row">
                                            <span className="bus-detail-label">Route:</span>
                                            <span className="bus-detail-value" style={{ color: '#3B82F6' }}>🛣️ {getRouteName(item.routeId)}</span>
                                        </div>
                                        <div className="bus-detail-row">
                                            <span className="bus-detail-label">Capacity:</span>
                                            <span className="bus-detail-value">{item.capacity} seats</span>
                                        </div>
                                        <div className="bus-detail-row">
                                            <span className="bus-detail-label">Available Seats:</span>
                                            <span className="bus-detail-value" style={{ color: seats.available > 3 ? '#22C55E' : '#EF4444' }}>
                                                {seats.available} left
                                            </span>
                                        </div>
                                        <div className="bus-detail-row">
                                            <span className="bus-detail-label">Current Location:</span>
                                            <span className="bus-detail-value" style={{ color: item.status === "Running" ? '#F59E0B' : '#94A3B8' }}>
                                                📍 {mockLocation}
                                            </span>
                                        </div>
                                    </div>
                                    
                                    {/* Occupancy bar */}
                                    <div className="mt-4" style={{ height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                                        <div style={{ width: `${seatPercentage}%`, height: '100%', background: 'linear-gradient(90deg, #7C3AED, #3B82F6)' }}></div>
                                    </div>
                                    <div className="d-flex justify-content-between small mt-1" style={{ fontSize: '11px', color: '#94A3B8' }}>
                                        <span>Occupancy</span>
                                        <span className="fw-semibold" style={{ color: '#FFFFFF' }}>{seatPercentage}% ({seats.assigned}/{item.capacity})</span>
                                    </div>
                                </div>
                                
                                <div className="d-flex justify-content-between gap-2 mt-4">
                                    <button 
                                        className="btn-custom btn-custom-secondary flex-grow-1" 
                                        style={{ padding: '8px', fontSize: '13px' }}
                                        onClick={() => viewDetails(item)}
                                    >
                                        Details
                                    </button>
                                    <button 
                                        className="btn-custom btn-custom-warning" 
                                        style={{ padding: '8px 12px' }}
                                        onClick={() => editBus(item)}
                                    >
                                        ✏️
                                    </button>
                                    <button 
                                        className="btn-custom btn-custom-danger" 
                                        style={{ padding: '8px 12px' }}
                                        onClick={() => deleteBus(item.busId)}
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal: Add/Edit Bus */}
            {showModal && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom">
                        <div className="modal-header-custom">
                            <h4 className="fw-bold" style={{ color: '#FFFFFF' }}>
                                {bus.busId === 0 ? "🚌 Register Vehicle" : "✏️ Adjust Vehicle Configurations"}
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            <div className="form-group">
                                <label className="form-label-custom">Bus Fleet Number</label>
                                <input 
                                    type="text" 
                                    name="busNumber" 
                                    className="form-control-custom"
                                    placeholder="e.g. BUS-402"
                                    value={bus.busNumber}
                                    onChange={handleChange}
                                    style={{ borderColor: duplicateBusError ? '#EF4444' : '' }}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Maximum Seating Capacity</label>
                                <input 
                                    type="number" 
                                    name="capacity" 
                                    className="form-control-custom"
                                    placeholder="Enter total seats count"
                                    value={bus.capacity}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Designated Driver</label>
                                <select 
                                    name="driverId" 
                                    className="form-control-custom"
                                    value={bus.driverId}
                                    onChange={handleChange}
                                >
                                    <option value="">Select a Driver</option>
                                    {drivers.map(d => (
                                        <option key={d.driverId} value={d.driverId.toString()}>{d.name} (License: {d.licenseNo})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Route Alignment</label>
                                <select 
                                    name="routeId" 
                                    className="form-control-custom"
                                    value={bus.routeId}
                                    onChange={handleChange}
                                >
                                    <option value="">Select a Route</option>
                                    {routes.map(r => (
                                        <option key={r.routeId} value={r.routeId.toString()}>{r.routeName} ({r.startPoint} ➔ {r.endPoint})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Operational Status</label>
                                <select 
                                    name="status" 
                                    className="form-control-custom"
                                    value={bus.status}
                                    onChange={handleChange}
                                >
                                    <option value="Parked">Parked 🔴</option>
                                    <option value="Running">Running 🟢</option>
                                </select>
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            {bus.busId === 0 ? (
                                <button className="btn-custom btn-custom-primary" onClick={addBus}>Register Bus</button>
                            ) : (
                                <button className="btn-custom btn-custom-warning" onClick={updateBus}>Save Changes</button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: View Details */}
            {showDetailsModal && selectedBusDetails && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom" style={{ maxWidth: '650px' }}>
                        <div className="modal-header-custom" style={{ background: 'rgba(124, 58, 237, 0.1)' }}>
                            <h4 className="fw-bold" style={{ color: '#A855F7', margin: 0 }}>
                                🚌 Fleet Details: Bus {selectedBusDetails.busNumber}
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowDetailsModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            <div className="row mb-4">
                                <div className="col-md-6">
                                    <div className="small text-muted">DRIVER CONTACT INFO</div>
                                    <div className="fw-bold fs-5 mt-1" style={{ color: '#FFFFFF' }}>{selectedBusDetails.driverName}</div>
                                    <div className="text-muted mt-1">📞 {selectedBusDetails.driverPhone}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">ROUTE INFO</div>
                                    <div className="fw-bold fs-5 mt-1" style={{ color: '#3B82F6' }}>{selectedBusDetails.routeName}</div>
                                    <div className="text-muted mt-1">🛣️ {selectedBusDetails.routeStops} ({selectedBusDetails.routeDistance})</div>
                                </div>
                            </div>
                            
                            <hr style={{ border: 0, borderTop: '1px solid rgba(255, 255, 255, 0.04)' }} />
                            
                            <div className="mt-3">
                                <div className="fw-bold mb-2" style={{ fontSize: '15px', color: '#FFFFFF' }}>
                                    👨‍🎓 Assigned Boarding Students ({selectedBusDetails.students.length})
                                </div>
                                <div className="table-responsive-custom" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                    <table className="table-custom" style={{ fontSize: '13px' }}>
                                        <thead>
                                            <tr>
                                                <th>Student ID</th>
                                                <th>Student Name</th>
                                                <th>Class</th>
                                                <th>Parent Phone</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedBusDetails.students.length === 0 ? (
                                                <tr>
                                                    <td colSpan="4" className="text-center text-muted py-3">No students assigned to this vehicle</td>
                                                </tr>
                                            ) : (
                                                selectedBusDetails.students.map(s => (
                                                    <tr key={s.studentId}>
                                                        <td>#{s.studentId}</td>
                                                        <td className="fw-semibold">{s.name}</td>
                                                        <td>{s.class}</td>
                                                        <td>{s.parentPhone}</td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowDetailsModal(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Buses;