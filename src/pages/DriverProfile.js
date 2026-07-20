import { useEffect, useState } from "react";
import api from "../services/api";

function DriverProfile() {
    const [driver, setDriver] = useState({
        driverId: 0,
        name: "",
        phone: "",
        licenseNo: "",
        experience: 0,
        address: "",
        status: "Active"
    });

    const [dashboardData, setDashboardData] = useState(null);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadDriverData();
    }, []);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadDriverData = async () => {
        try {
            const driverId = localStorage.getItem("driverId");
            // Load base profile
            const response = await api.get(`/Drivers/${driverId}`);
            setDriver(response.data);

            // Load dashboard for bus/route details
            const dashRes = await api.get(`/Drivers/dashboard/${driverId}`).catch(() => null);
            if (dashRes) {
                setDashboardData(dashRes.data);
            }
        } catch (error) {
            console.error("Error loading driver profile details:", error);
            showToast("Failed to fetch profile info", "danger");
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        if (!driver.name || !driver.phone) {
            showToast("Name and phone number are required", "warning");
            return;
        }

        setLoading(true);
        try {
            await api.put(`/Drivers/profile/${driver.driverId}`, driver);
            showToast("Driver profile updated successfully");
            loadDriverData();
        } catch (error) {
            console.error("Error updating profile:", error);
            showToast("Failed to save changes", "danger");
        } finally {
            setLoading(false);
        }
    };

    // Calculate avatar letter
    const firstLetter = driver.name ? driver.name.trim().charAt(0).toUpperCase() : "D";

    // Resolve bus and route parameters
    const busNumber = dashboardData ? dashboardData.busNumber : "Not Assigned";
    const routeName = dashboardData ? dashboardData.routeName : "Not Configured";
    const experienceValue = driver.experience ? `${driver.experience} Years` : "Not Specified";

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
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
            <div>
                <div className="breadcrumb-custom">
                    <span>Driver Dashboard</span> / <span className="breadcrumb-item-active">Profile</span>
                </div>
                <h2 className="fw-bold" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif' }}>
                    👤 Driver Profile
                </h2>
            </div>

            {/* Embed local style for Driver Profile Card */}
            <style>{`
                .driver-profile-card {
                    display: flex;
                    align-items: center;
                    gap: 35px;
                    background: rgba(27, 34, 59, 0.6);
                    backdrop-filter: var(--glass-blur);
                    border-radius: 18px;
                    padding: 30px;
                    border: 1px solid rgba(124, 58, 237, 0.25);
                    box-shadow: var(--shadow-md), 0 0 20px rgba(124, 58, 237, 0.15);
                    transition: transform var(--transition-normal), box-shadow var(--transition-normal);
                    max-width: 720px;
                    width: 100%;
                }
                .driver-profile-card:hover {
                    transform: translateY(-4px);
                    box-shadow: var(--shadow-lg), 0 0 25px rgba(124, 58, 237, 0.3);
                }
                .letter-avatar {
                    width: 70px;
                    height: 70px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, var(--primary), var(--secondary));
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 32px;
                    font-weight: 800;
                    color: #FFFFFF;
                    border: 2px solid rgba(255, 255, 255, 0.8);
                    box-shadow: 0 0 15px rgba(124, 58, 237, 0.6);
                    flex-shrink: 0;
                }
                .driver-info-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 12px 28px;
                    width: 100%;
                }
                @media (max-width: 576px) {
                    .driver-profile-card {
                        flex-direction: column;
                        text-align: center;
                        gap: 20px;
                    }
                    .driver-info-grid {
                        grid-template-columns: 1fr;
                        text-align: left;
                    }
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

            {/* Profile Detail Card */}
            <div className="driver-profile-card">
                
                {/* Left: Perfect Circular Badge Avatar */}
                <div className="letter-avatar">
                    {firstLetter}
                </div>

                {/* Right: Driver Information Grid */}
                <div className="driver-info-grid">
                    <div className="driver-detail-row">
                        <span className="driver-detail-label">Driver Name:</span>
                        <span className="driver-detail-value">{driver.name || "N/A"}</span>
                    </div>
                    <div className="driver-detail-row">
                        <span className="driver-detail-label">Driver ID:</span>
                        <span className="driver-detail-value">DR{driver.driverId ? String(driver.driverId).padStart(3, '0') : "000"}</span>
                    </div>
                    <div className="driver-detail-row">
                        <span className="driver-detail-label">License No:</span>
                        <span className="driver-detail-value">{driver.licenseNo || "N/A"}</span>
                    </div>
                    <div className="driver-detail-row">
                        <span className="driver-detail-label">Phone:</span>
                        <span className="driver-detail-value">{driver.phone || "N/A"}</span>
                    </div>
                    <div className="driver-detail-row">
                        <span className="driver-detail-label">Bus:</span>
                        <span className="driver-detail-value" style={{ color: '#3B82F6' }}>{busNumber}</span>
                    </div>
                    <div className="driver-detail-row">
                        <span className="driver-detail-label">Route:</span>
                        <span className="driver-detail-value" style={{ color: '#A855F7' }}>{routeName}</span>
                    </div>
                    <div className="driver-detail-row">
                        <span className="driver-detail-label">Experience:</span>
                        <span className="driver-detail-value">{experienceValue}</span>
                    </div>
                    <div className="driver-detail-row">
                        <span className="driver-detail-label">Status:</span>
                        <span className="driver-detail-value">
                            <span className="badge-custom badge-success" style={{ padding: '2px 10px', margin: 0, fontSize: '11px' }}>
                                🟢 Active
                            </span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Profile Settings Edit Form Card */}
            <div className="card-custom" style={{ maxWidth: '720px' }}>
                <div className="card-header-custom">
                    <h3 className="card-title-custom">✏️ Edit Personal Information</h3>
                </div>

                <form onSubmit={handleUpdate}>
                    <div className="form-group">
                        <label className="form-label-custom">Full Name</label>
                        <input
                            type="text"
                            className="form-control-custom"
                            value={driver.name || ""}
                            onChange={(e) => setDriver({ ...driver, name: e.target.value })}
                            placeholder="Enter full name"
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label-custom">Mobile Phone Number</label>
                        <input
                            type="text"
                            className="form-control-custom"
                            value={driver.phone || ""}
                            onChange={(e) => setDriver({ ...driver, phone: e.target.value })}
                            placeholder="Enter mobile phone number"
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label-custom">Home Physical Address</label>
                        <textarea
                            className="form-control-custom"
                            rows="3"
                            value={driver.address || ""}
                            onChange={(e) => setDriver({ ...driver, address: e.target.value })}
                            placeholder="Enter physical residential address"
                            style={{ resize: 'none' }}
                        />
                    </div>

                    <div className="d-flex justify-content-end mt-2">
                        <button
                            type="submit"
                            className="btn-custom btn-custom-primary"
                            disabled={loading}
                            style={{ minWidth: '150px' }}
                        >
                            {loading ? "Saving Changes..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default DriverProfile;