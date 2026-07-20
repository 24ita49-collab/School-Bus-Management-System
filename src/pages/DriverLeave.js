import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function DriverLeave() {
    const navigate = useNavigate();
    const driverId = localStorage.getItem("driverId");

    // Core data states
    const [driverInfo, setDriverInfo] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [detailsError, setDetailsError] = useState(false);

    // Search and filter states
    const [searchLeaveType, setSearchLeaveType] = useState("");
    const [searchStatus, setSearchStatus] = useState("");
    const [searchAppliedDate, setSearchAppliedDate] = useState("");

    // Form state
    const [leave, setLeave] = useState({
        driverId: driverId ? parseInt(driverId) : 0,
        fromDate: "",
        toDate: "",
        leaveType: "Casual Leave",
        reason: "",
        attachment: ""
    });

    // Alert toast states
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    useEffect(() => {
        if (!driverId) {
            navigate("/driver-login");
            return;
        }
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3500);
    };

    const loadData = async () => {
        try {
            // Load driver details for auto-fill info card
            const profileRes = await api.get(`/Drivers/dashboard/${driverId}`).catch(() => null);
            if (profileRes && profileRes.data && profileRes.data.name) {
                setDriverInfo(profileRes.data);
                setDetailsError(false);
            } else {
                setDetailsError(true);
                showToast("Driver details not found.", "danger");
            }

            // Load driver leave history
            const histRes = await api.get(`/DriverLeave/driver/${driverId}`).catch(() => ({ data: [] }));
            setHistory(histRes.data);
        } catch (error) {
            console.error("Error loading leave data:", error);
            setDetailsError(true);
            showToast("Failed to connect driver database", "danger");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setLeave({
            ...leave,
            [e.target.name]: e.target.value
        });
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            setLeave({
                ...leave,
                attachment: e.target.files[0].name
            });
            showToast(`Attachment upload: ${e.target.files[0].name} attached`);
        }
    };

    const handleReset = () => {
        setLeave({
            driverId: driverId ? parseInt(driverId) : 0,
            fromDate: "",
            toDate: "",
            leaveType: "Casual Leave",
            reason: "",
            attachment: ""
        });
        showToast("Leave form reset successfully", "success");
    };

    const handleApplyLeave = async (e) => {
        e.preventDefault();

        // Validate Driver Details
        if (!driverId || detailsError || !driverInfo || !driverInfo.name || driverInfo.name.trim() === "") {
            showToast("Driver details not found.", "danger");
            return;
        }

        // 1. Mandatory Validations
        if (!leave.leaveType) {
            showToast("Leave Type is mandatory", "danger");
            return;
        }

        if (!leave.fromDate || !leave.toDate) {
            showToast("From Date and To Date are mandatory", "danger");
            return;
        }

        const start = new Date(leave.fromDate);
        const end = new Date(leave.toDate);

        // From Date cannot be greater than To Date
        if (start > end) {
            showToast("From Date cannot be greater than To Date", "danger");
            return;
        }

        // Reason is mandatory
        if (!leave.reason || leave.reason.trim() === "") {
            showToast("Reason is mandatory", "danger");
            return;
        }

        // 2. Duplicate Check: cannot submit duplicate request for same date range
        const isDuplicate = history.some(item => {
            const itemStart = new Date(item.fromDate).toISOString().substring(0, 10);
            const itemEnd = new Date(item.toDate).toISOString().substring(0, 10);
            return itemStart === leave.fromDate && itemEnd === leave.toDate;
        });

        if (isDuplicate) {
            showToast("Do not allow duplicate leave requests for the same date range.", "danger");
            return;
        }

        try {
            await api.post("/DriverLeave", leave);
            showToast("Your leave request has been submitted successfully.", "success");
            
            // Reset Form and reload history
            setLeave({
                driverId: driverId ? parseInt(driverId) : 0,
                fromDate: "",
                toDate: "",
                leaveType: "Casual Leave",
                reason: "",
                attachment: ""
            });

            loadData();
        } catch (error) {
            console.error("Error submitting leave request:", error);
            showToast("Failed to submit leave application", "danger");
        }
    };

    // Filter History List
    const getFilteredHistory = () => {
        return history.filter(item => {
            const matchesType = searchLeaveType === "" || item.leaveType === searchLeaveType;
            const matchesStatus = searchStatus === "" || item.status === searchStatus;
            const matchesDate = searchAppliedDate === "" || new Date(item.appliedDate).toISOString().substring(0, 10) === searchAppliedDate;
            return matchesType && matchesStatus && matchesDate;
        });
    };

    const filteredHistory = getFilteredHistory();

    if (loading) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Driver Portal</span> / <span className="breadcrumb-item-active">Leave Management</span>
                </div>
                <div className="skeleton-box" style={{ height: '350px', borderRadius: '18px' }}></div>
            </div>
        );
    }

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            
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
                        <span>Driver Portal</span> / <span className="breadcrumb-item-active">Leave Application</span>
                    </div>
                    <h2 className="fw-bold animate-fade-in" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif', margin: 0 }}>
                        📝 Driver Leave Application
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Apply for leave and track your leave request status.
                    </p>
                </div>
                <button className="btn-custom btn-custom-secondary" onClick={() => navigate("/driver-dashboard")}>
                    Back to Dashboard
                </button>
            </div>

            {/* AUTO-FILLED PROFILE DETAILS (Read-only) */}
            <div className="card-custom">
                <h4 className="fw-bold text-white mb-3" style={{ fontSize: '15px' }}>👨‍✈️ Driver Leave Profile Details</h4>
                <div className="row g-4">
                    <div className="col-md-3 border-end-custom">
                        <div className="small text-muted">DRIVER ID</div>
                        <div className="fw-bold text-white mt-1" style={{ fontSize: '16px' }}>
                            {detailsError ? "N/A" : `#${String(driverId).padStart(4, '0')}`}
                        </div>
                    </div>
                    <div className="col-md-3 border-end-custom">
                        <div className="small text-muted">DRIVER NAME</div>
                        <div className="fw-bold text-white mt-1" style={{ fontSize: '16px' }}>
                            {detailsError ? "Driver details not found." : (driverInfo?.name || "Driver")}
                        </div>
                    </div>
                    <div className="col-md-3 border-end-custom">
                        <div className="small text-muted">ASSIGNED BUS NUMBER</div>
                        <div className="fw-bold text-warning mt-1" style={{ fontSize: '16px' }}>
                            {detailsError ? "N/A" : `Bus ${driverInfo?.busNumber || "N/A"}`}
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="small text-muted">ASSIGNED ROUTE</div>
                        <div className="fw-bold text-white mt-1" style={{ fontSize: '16px', color: '#A855F7' }}>
                            {detailsError ? "N/A" : (driverInfo?.routeName || "N/A")}
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-4">
                
                {/* Left Column: Glassmorphism Leave Application Form */}
                <div className="col-lg-5">
                    <div className="card-custom h-100">
                        <h3 className="fw-bold text-white mb-4" style={{ fontSize: '18px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px' }}>
                            ✏️ Leave Application Form
                        </h3>
                        <form onSubmit={handleApplyLeave}>
                            
                            {detailsError && (
                                <div className="alert-danger-custom mb-3" style={{ padding: '12px 18px', borderRadius: '10px', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                                    <span>⚠️</span>
                                    <strong>Driver details not found.</strong>
                                </div>
                            )}

                            <div className="mb-3">
                                <label className="form-label-custom">Driver ID (Read-only)</label>
                                <input type="text" className="form-control-custom text-muted" value={detailsError ? "" : `#${String(driverId).padStart(4, '0')}`} disabled />
                            </div>

                            <div className="mb-3">
                                <label className="form-label-custom">Driver Name (Read-only)</label>
                                <input type="text" className="form-control-custom text-muted" value={detailsError ? "Driver details not found." : (driverInfo?.name || "")} disabled />
                            </div>

                            <div className="mb-3">
                                <label className="form-label-custom">Assigned Bus (Read-only)</label>
                                <input type="text" className="form-control-custom text-muted" value={detailsError ? "" : (driverInfo?.busNumber ? `Bus ${driverInfo.busNumber}` : "N/A")} disabled />
                            </div>

                            <div className="mb-3">
                                <label className="form-label-custom">Assigned Route (Read-only)</label>
                                <input type="text" className="form-control-custom text-muted" value={detailsError ? "" : (driverInfo?.routeName || "N/A")} disabled />
                            </div>

                            <div className="mb-3">
                                <label className="form-label-custom">Leave Type *</label>
                                <select name="leaveType" className="form-control-custom" value={leave.leaveType} onChange={handleChange} disabled={detailsError}>
                                    <option value="Casual Leave">Casual Leave</option>
                                    <option value="Sick Leave">Sick Leave</option>
                                    <option value="Emergency Leave">Emergency Leave</option>
                                    <option value="Personal Leave">Personal Leave</option>
                                    <option value="Medical Leave">Medical Leave</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div className="row g-3 mb-3">
                                <div className="col-6">
                                    <label className="form-label-custom">From Date *</label>
                                    <input type="date" name="fromDate" className="form-control-custom" value={leave.fromDate} onChange={handleChange} disabled={detailsError} style={{ colorScheme: 'dark' }} />
                                </div>
                                <div className="col-6">
                                    <label className="form-label-custom">To Date *</label>
                                    <input type="date" name="toDate" className="form-control-custom" value={leave.toDate} onChange={handleChange} disabled={detailsError} style={{ colorScheme: 'dark' }} />
                                </div>
                            </div>

                            <div className="mb-3">
                                <label className="form-label-custom">Reason for Leave *</label>
                                <textarea name="reason" className="form-control-custom" rows="3" placeholder="Please state clear reason for leave request..." value={leave.reason} onChange={handleChange} disabled={detailsError} style={{ resize: 'none' }} />
                            </div>

                            <div className="mb-4">
                                <label className="form-label-custom">Attachment (Optional Document / Medical Certificate)</label>
                                <div style={{ position: 'relative' }}>
                                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="form-control-custom" onChange={handleFileChange} disabled={detailsError} style={{ opacity: 0, position: 'absolute', width: '100%', height: '100%', cursor: detailsError ? 'not-allowed' : 'pointer', zIndex: 5 }} />
                                    <div className="form-control-custom text-muted d-flex align-items-center justify-content-between" style={{ cursor: detailsError ? 'not-allowed' : 'pointer' }}>
                                        <span>📁 {leave.attachment || "Click to upload certificate..."}</span>
                                        <span className="badge-custom badge-secondary">Browse</span>
                                    </div>
                                </div>
                            </div>

                            <div className="d-flex gap-3">
                                <button type="submit" className="btn-custom btn-custom-primary flex-grow-1" disabled={detailsError} style={{ height: '44px' }}>
                                    ✅ Submit Leave
                                </button>
                                <button type="button" className="btn-custom btn-custom-secondary" style={{ height: '44px' }} onClick={handleReset} disabled={detailsError}>
                                    🔄 Reset
                                </button>
                                <button type="button" className="btn-custom btn-custom-secondary" style={{ height: '44px' }} onClick={() => navigate("/driver-dashboard")}>
                                    ❌ Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Right Column: Driver Leave History Table with search & filters */}
                <div className="col-lg-7">
                    <div className="card-custom h-100 d-flex flex-column gap-3">
                        <h3 className="fw-bold text-white mb-0" style={{ fontSize: '18px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px' }}>
                            📋 Leave Application History
                        </h3>

                        {/* Search & Filters */}
                        <div className="row g-2">
                            <div className="col-sm-4">
                                <select className="form-control-custom" value={searchLeaveType} onChange={(e) => setSearchLeaveType(e.target.value)} style={{ padding: '8px' }}>
                                    <option value="">All Leave Types</option>
                                    <option value="Casual Leave">Casual Leave</option>
                                    <option value="Sick Leave">Sick Leave</option>
                                    <option value="Emergency Leave">Emergency Leave</option>
                                    <option value="Personal Leave">Personal Leave</option>
                                    <option value="Medical Leave">Medical Leave</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div className="col-sm-4">
                                <select className="form-control-custom" value={searchStatus} onChange={(e) => setSearchStatus(e.target.value)} style={{ padding: '8px' }}>
                                    <option value="">All Statuses</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Approved">Approved</option>
                                    <option value="Rejected">Rejected</option>
                                </select>
                            </div>
                            <div className="col-sm-4">
                                <input type="date" className="form-control-custom" value={searchAppliedDate} onChange={(e) => setSearchAppliedDate(e.target.value)} style={{ padding: '8px', colorScheme: 'dark' }} />
                            </div>
                        </div>

                        <div className="table-responsive-custom" style={{ flexGrow: 1 }}>
                            <table className="table-custom">
                                <thead>
                                    <tr>
                                        <th>Leave ID</th>
                                        <th>Leave Type</th>
                                        <th>From Date</th>
                                        <th>To Date</th>
                                        <th>Reason</th>
                                        <th>Applied Date</th>
                                        <th>Status</th>
                                        <th>Admin Remarks</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredHistory.length === 0 ? (
                                        <tr>
                                            <td colSpan="8" className="text-center py-4 text-muted">No leave requests match the filters.</td>
                                        </tr>
                                    ) : (
                                        filteredHistory.map((item) => (
                                            <tr key={item.leaveId}>
                                                <td>#L{String(item.leaveId).padStart(4, '0')}</td>
                                                <td><span className="chip" style={{ margin: 0, padding: '3px 8px', fontSize: '11px' }}>{item.leaveType}</span></td>
                                                <td>{new Date(item.fromDate).toLocaleDateString()}</td>
                                                <td>{new Date(item.toDate).toLocaleDateString()}</td>
                                                <td style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.reason}>{item.reason}</td>
                                                <td>{new Date(item.appliedDate).toLocaleDateString()}</td>
                                                <td>
                                                    <span className={`badge-custom ${
                                                        item.status === "Approved" ? "maint-badge-completed" :
                                                        item.status === "Rejected" ? "maint-badge-danger" : "maint-badge-pending"
                                                    }`} style={{ margin: 0 }}>
                                                        {item.status === "Approved" ? "Approved 🟢" : item.status === "Rejected" ? "Rejected 🔴" : "Pending 🟡"}
                                                    </span>
                                                </td>
                                                <td style={{ color: item.status === "Rejected" ? '#EF4444' : '#CBD5E1', fontSize: '12px' }}>
                                                    {item.rejectionReason || <span className="text-muted italic">-</span>}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

            </div>

        </div>
    );
}

export default DriverLeave;