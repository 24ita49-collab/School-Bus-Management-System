import { useEffect, useState } from "react";
import api from "../services/api";

function Drivers() {
    const [drivers, setDrivers] = useState([]);
    const [buses, setBuses] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [search, setSearch] = useState("");

    // Modal & Toast states
    const [showModal, setShowModal] = useState(false);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");
    const [duplicateLicenseError, setDuplicateLicenseError] = useState(false);

    const [driver, setDriver] = useState({
        driverId: 0,
        name: "",
        phone: "",
        licenseNo: "",
        experience: "",
        address: "",
        joinDate: "",
        status: "Active"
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
            const [driverRes, busRes, routeRes] = await Promise.all([
                api.get("/Drivers"),
                api.get("/Buses").catch(() => ({ data: [] })),
                api.get("/Routes").catch(() => ({ data: [] }))
            ]);
            setDrivers(driverRes.data);
            setBuses(busRes.data);
            setRoutes(routeRes.data);
        } catch (error) {
            console.error("Error fetching drivers data:", error);
            showToast("Failed to fetch driver logs", "danger");
        }
    };

    const handleChange = (e) => {
        if (e.target.name === "licenseNo") {
            setDuplicateLicenseError(false);
        }
        setDriver({
            ...driver,
            [e.target.name]: e.target.value
        });
    };

    const openAddModal = () => {
        setDuplicateLicenseError(false);
        setDriver({
            driverId: 0,
            name: "",
            phone: "",
            licenseNo: "",
            experience: "",
            address: "",
            joinDate: new Date().toISOString().substring(0, 10),
            status: "Active"
        });
        setShowModal(true);
    };

    const editDriver = (item) => {
        setDuplicateLicenseError(false);
        setDriver({
            driverId: item.driverId,
            name: item.name,
            phone: item.phone,
            licenseNo: item.licenseNo,
            experience: item.experience,
            address: item.address,
            joinDate: item.joinDate ? item.joinDate.substring(0, 10) : "",
            status: item.status
        });
        setShowModal(true);
    };

    const searchDriver = async () => {
        if (!search) {
            loadData();
            return;
        }

        try {
            const response = await api.get(`/Drivers/search?name=${search}`);
            setDrivers(response.data);
        } catch (error) {
            console.error(error);
            showToast("No drivers found matching search terms", "warning");
        }
    };

    const addDriver = async () => {
        if (!driver.name || !driver.phone || !driver.licenseNo || !driver.experience) {
            showToast("Please fill in all fields", "warning");
            return;
        }

        const isDuplicate = drivers.some(d => d.licenseNo.trim().toLowerCase() === driver.licenseNo.trim().toLowerCase());
        if (isDuplicate) {
            setDuplicateLicenseError(true);
            showToast("A driver with this License Number already exists.", "danger");
            return;
        }

        try {
            const payload = {
                name: driver.name,
                phone: driver.phone,
                licenseNo: driver.licenseNo,
                experience: parseInt(driver.experience),
                address: driver.address || "",
                joinDate: driver.joinDate ? new Date(driver.joinDate) : new Date(),
                status: driver.status
            };
            await api.post("/Drivers", payload);
            showToast("Driver added successfully");
            setShowModal(false);
            loadData();
        } catch (error) {
            console.error(error);
            if (error.response && error.response.status === 409) {
                setDuplicateLicenseError(true);
                showToast("A driver with this License Number already exists.", "danger");
            } else {
                showToast("Failed to add driver profile", "danger");
            }
        }
    };

    const updateDriver = async () => {
        if (!driver.name || !driver.phone || !driver.licenseNo || !driver.experience) {
            showToast("Please fill in all fields", "warning");
            return;
        }

        const isDuplicate = drivers.some(d => d.driverId !== driver.driverId && d.licenseNo.trim().toLowerCase() === driver.licenseNo.trim().toLowerCase());
        if (isDuplicate) {
            setDuplicateLicenseError(true);
            showToast("A driver with this License Number already exists.", "danger");
            return;
        }

        try {
            const payload = {
                driverId: parseInt(driver.driverId),
                name: driver.name,
                phone: driver.phone,
                licenseNo: driver.licenseNo,
                experience: parseInt(driver.experience),
                address: driver.address || "",
                joinDate: driver.joinDate ? new Date(driver.joinDate) : new Date(),
                status: driver.status
            };
            await api.put(`/Drivers/${driver.driverId}`, payload);
            showToast("Driver profile updated");
            setShowModal(false);
            loadData();
        } catch (error) {
            console.error(error);
            if (error.response && error.response.status === 409) {
                setDuplicateLicenseError(true);
                showToast("A driver with this License Number already exists.", "danger");
            } else {
                showToast("Failed to update driver details", "danger");
            }
        }
    };

    const deleteDriver = async (id) => {
        const confirmDelete = window.confirm("Are you sure you want to delete this driver?");
        if (!confirmDelete) return;

        try {
            await api.delete(`/Drivers/${id}`);
            showToast("Driver deleted successfully", "warning");
            loadData();
        } catch (error) {
            console.error(error);
            showToast("Unable to delete driver record", "danger");
        }
    };

    const getAssignedBusNumber = (driverId) => {
        const bus = buses.find(b => b.driverId === driverId);
        return bus ? `Bus ${bus.busNumber}` : "None Assigned";
    };

    const getAssignedRouteName = (driverId) => {
        const bus = buses.find(b => b.driverId === driverId);
        if (bus) {
            const route = routes.find(r => r.routeId === bus.routeId);
            return route ? route.routeName : "None Assigned";
        }
        return "None Assigned";
    };

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Toast notifications */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : toastType === "warning" ? "⚠️" : "❌"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Embedded styles for driver card hover glow effects */}
            <style>{`
                .driver-card-custom {
                    background: #131A2E;
                    backdrop-filter: var(--glass-blur);
                    border-radius: 18px;
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    padding: 28px;
                    text-align: center;
                    position: relative;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
                    box-shadow: var(--shadow-sm);
                }
                .driver-card-custom:hover {
                    transform: translateY(-5px);
                    border-color: rgba(124, 58, 237, 0.35);
                    box-shadow: var(--shadow-lg), 0 0 20px rgba(124, 58, 237, 0.15), 0 0 20px rgba(59, 130, 246, 0.10);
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
                .driver-card-custom:hover .gradient-outline-avatar {
                    filter: drop-shadow(0 0 10px rgba(139, 92, 246, 0.7)) drop-shadow(0 0 18px rgba(59, 130, 246, 0.5));
                    transform: scale(1.08) rotate(-3deg);
                }
                .driver-detail-row {
                    display: flex;
                    justify-content: space-between;
                    font-size: 14px;
                    font-family: 'Poppins', sans-serif;
                }
                .driver-detail-label {
                    color: #CBD5E1;
                    font-weight: 500;
                }
                .driver-detail-value {
                    color: #FFFFFF;
                    font-weight: 700;
                }
            `}</style>

            {/* Breadcrumbs and Header */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin</span> / <span className="breadcrumb-item-active">Drivers</span>
                    </div>
                    <h2 className="fw-bold" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif' }}>
                        👨‍✈️ Driver Registry
                    </h2>
                </div>
                <button className="btn-custom btn-custom-primary" onClick={openAddModal}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Add Driver
                </button>
            </div>

            {/* Search filter card */}
            <div className="card-custom">
                <div className="row g-3">
                    <div className="col-md-6 col-sm-8">
                        <div className="nav-search" style={{ width: '100%' }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input 
                                type="text" 
                                placeholder="Search driver by name..." 
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && searchDriver()}
                            />
                        </div>
                    </div>
                    <div className="col-md-3 col-sm-4 d-flex gap-2">
                        <button className="btn-custom btn-custom-primary flex-grow-1" onClick={searchDriver}>Search</button>
                        <button className="btn-custom btn-custom-secondary" onClick={() => { setSearch(""); loadData(); }}>Reset</button>
                    </div>
                </div>
            </div>

            {/* Driver Cards Grid */}
            {drivers.length === 0 ? (
                <div className="card-custom text-center py-5 text-muted">
                    <div className="empty-state-container">
                        <div className="empty-state-icon">👨‍✈️</div>
                        <div className="empty-state-title">No Drivers Found</div>
                        <div className="empty-state-desc">Try search terms or add a new driver to register.</div>
                    </div>
                </div>
            ) : (
                <div className="card-list-grid">
                    {drivers.map((item) => (
                        <div className="driver-card-custom" key={item.driverId}>
                            
                            {/* Minimal outline avatar icon */}
                            <div className="gradient-outline-avatar" style={{ width: '80px', height: '80px', marginBottom: '20px' }}>
                                <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <defs>
                                        <linearGradient id={`avatarGrad-${item.driverId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#8B5CF6" />
                                            <stop offset="50%" stopColor="#EC4899" />
                                            <stop offset="100%" stopColor="#3B82F6" />
                                        </linearGradient>
                                    </defs>
                                    <circle cx="50" cy="50" r="46" stroke={`url(#avatarGrad-${item.driverId})`} strokeWidth="4" />
                                    <circle cx="50" cy="40" r="16" stroke={`url(#avatarGrad-${item.driverId})`} strokeWidth="4" />
                                    <path d="M22 80C22 66.7452 32.7452 56 46 56H54C67.2548 56 78 66.7452 78 80" stroke={`url(#avatarGrad-${item.driverId})`} strokeWidth="4" strokeLinecap="round" />
                                </svg>
                            </div>

                            <h4 className="fw-bold mb-1" style={{ fontFamily: 'Poppins, sans-serif', color: '#FFFFFF', fontSize: '18px' }}>{item.name}</h4>
                            <span style={{ color: '#94A3B8', fontSize: '12px', marginBottom: '14px', display: 'block' }}>
                                Driver ID: DR{String(item.driverId).padStart(3, '0')}
                            </span>
                            
                            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '16px' }} className="mb-4">
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">License Number:</span>
                                    <span className="driver-detail-value">🪪 {item.licenseNo}</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Phone Number:</span>
                                    <span className="driver-detail-value">📞 {item.phone}</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Assigned Bus:</span>
                                    <span className="driver-detail-value" style={{ color: '#3B82F6' }}>🚌 {getAssignedBusNumber(item.driverId)}</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Assigned Route:</span>
                                    <span className="driver-detail-value" style={{ color: '#A855F7' }}>🛣️ {getAssignedRouteName(item.driverId)}</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Experience:</span>
                                    <span className="driver-detail-value">{item.experience} Years</span>
                                </div>
                                <div className="driver-detail-row">
                                    <span className="driver-detail-label">Status:</span>
                                    <span className="driver-detail-value" style={{ color: item.status === "Active" ? '#22C55E' : '#EF4444' }}>
                                        {item.status === "Active" ? "Active" : "Inactive"}
                                    </span>
                                </div>
                            </div>

                            <div className="d-flex w-100 gap-2 mt-auto">
                                <button className="btn-custom btn-custom-secondary flex-grow-1" onClick={() => editDriver(item)}>
                                    Edit Profile
                                </button>
                                <button className="btn-custom btn-custom-danger" onClick={() => deleteDriver(item.driverId)}>
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal Dialog */}
            {showModal && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom">
                        <div className="modal-header-custom">
                            <h4 className="fw-bold" style={{ color: '#FFFFFF' }}>
                                {driver.driverId === 0 ? "➕ Register Driver" : "✏️ Modify Driver Details"}
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            <div className="form-group">
                                <label className="form-label-custom">Driver Full Name</label>
                                <input 
                                    type="text" 
                                    name="name" 
                                    className="form-control-custom"
                                    placeholder="Enter full name"
                                    value={driver.name}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Phone Number</label>
                                <input 
                                    type="text" 
                                    name="phone" 
                                    className="form-control-custom"
                                    placeholder="Enter mobile phone number"
                                    value={driver.phone}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Commercial Driving License No</label>
                                <input 
                                    type="text" 
                                    name="licenseNo" 
                                    className="form-control-custom"
                                    placeholder="e.g. DL-4029410"
                                    value={driver.licenseNo}
                                    onChange={handleChange}
                                    style={{ borderColor: duplicateLicenseError ? '#EF4444' : '' }}
                                />
                            </div>
                            <div className="form-row-custom">
                                <div className="form-group">
                                    <label className="form-label-custom">Experience (Years)</label>
                                    <input 
                                        type="number" 
                                        name="experience" 
                                        className="form-control-custom"
                                        placeholder="Experience count"
                                        value={driver.experience}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label-custom">Join Date</label>
                                    <input 
                                        type="date" 
                                        name="joinDate" 
                                        className="form-control-custom"
                                        value={driver.joinDate}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Physical Address</label>
                                <input 
                                    type="text" 
                                    name="address" 
                                    className="form-control-custom"
                                    placeholder="Enter home address"
                                    value={driver.address}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Driver Status</label>
                                <select 
                                    name="status" 
                                    className="form-control-custom"
                                    value={driver.status}
                                    onChange={handleChange}
                                >
                                    <option value="Active">Active ✅</option>
                                    <option value="Inactive">Inactive ❌</option>
                                </select>
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            {driver.driverId === 0 ? (
                                <button className="btn-custom btn-custom-primary" onClick={addDriver}>Register Driver</button>
                            ) : (
                                <button className="btn-custom btn-custom-warning" onClick={updateDriver}>Save Changes</button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Drivers;
