import { useEffect, useState } from "react";
import api from "../services/api";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import "jspdf-autotable";

function DriverLeaveManagement() {
    const [leaves, setLeaves] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [buses, setBuses] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters and Search States
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [typeFilter, setTypeFilter] = useState("All");
    const [dateFilter, setDateFilter] = useState("");

    // Details Modal State
    const [selectedLeave, setSelectedLeave] = useState(null);
    const [showDetailsModal, setShowDetailsModal] = useState(false);

    // Rejection Modal State
    const [rejectingLeaveId, setRejectingLeaveId] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");
    const [showRejectModal, setShowRejectModal] = useState(false);

    // Toast States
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
            const [leavesRes, driversRes, busesRes] = await Promise.all([
                api.get("/DriverLeave").catch(() => ({ data: [] })),
                api.get("/Drivers").catch(() => ({ data: [] })),
                api.get("/Buses").catch(() => ({ data: [] }))
            ]);

            setLeaves(leavesRes.data);
            setDrivers(driversRes.data);
            setBuses(busesRes.data);
        } catch (error) {
            console.error("Error loading leave management logs:", error);
            showToast("Failed to retrieve leave logs from server", "danger");
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (item) => {
        const confirmApprove = window.confirm(`Approve this leave request for ${getDriverName(item.driverId)}?`);
        if (!confirmApprove) return;

        try {
            await api.put(`/DriverLeave/approve/${item.leaveId}`);
            showToast("Leave request approved successfully.");

            // Create notification for the driver
            const newNotification = {
                title: "🟢 Leave Approved",
                message: `Your leave request for ${item.leaveType} (${new Date(item.fromDate).toLocaleDateString()} to ${new Date(item.toDate).toLocaleDateString()}) has been Approved.`,
                time: "Just Now",
                read: false,
                type: "leave"
            };
            const currentNotifs = JSON.parse(localStorage.getItem(`driver_notifications_${item.driverId}`) || "[]");
            currentNotifs.unshift(newNotification);
            localStorage.setItem(`driver_notifications_${item.driverId}`, JSON.stringify(currentNotifs));

            loadData();
        } catch (error) {
            console.error("Error approving leave:", error);
            showToast("Failed to approve leave request", "danger");
        }
    };

    const handleRejectClick = (leaveId) => {
        setRejectingLeaveId(leaveId);
        setRejectionReason("");
        setShowRejectModal(true);
    };

    const handleRejectSubmit = async (e) => {
        e.preventDefault();
        if (!rejectionReason.trim()) {
            showToast("Please provide a reason for rejection", "danger");
            return;
        }

        try {
            const targetLeave = leaves.find(l => l.leaveId === rejectingLeaveId);
            await api.put(`/DriverLeave/reject/${rejectingLeaveId}?reason=${encodeURIComponent(rejectionReason)}`);
            showToast("Leave request rejected successfully.");

            // Create notification for the driver
            if (targetLeave) {
                const newNotification = {
                    title: "🔴 Leave Rejected",
                    message: `Your leave request for ${targetLeave.leaveType} has been Rejected. Reason: ${rejectionReason}`,
                    time: "Just Now",
                    read: false,
                    type: "leave"
                };
                const currentNotifs = JSON.parse(localStorage.getItem(`driver_notifications_${targetLeave.driverId}`) || "[]");
                currentNotifs.unshift(newNotification);
                localStorage.setItem(`driver_notifications_${targetLeave.driverId}`, JSON.stringify(currentNotifs));
            }

            setShowRejectModal(false);
            setRejectingLeaveId(null);
            loadData();
        } catch (error) {
            console.error("Error rejecting leave:", error);
            showToast("Failed to reject leave request", "danger");
        }
    };

    // Helper resolvers
    const getDriverName = (driverId) => {
        const d = drivers.find(drv => drv.driverId === driverId);
        return d ? d.name : `Driver #${driverId}`;
    };

    const getBusNumber = (driverId) => {
        const b = buses.find(bus => bus.driverId === driverId);
        return b ? `Bus ${b.busNumber}` : "N/A";
    };

    // Filtering logic
    const filteredLeaves = leaves.filter(item => {
        const driverName = getDriverName(item.driverId).toLowerCase();
        const driverIdStr = String(item.driverId).toLowerCase();
        const busNoStr = getBusNumber(item.driverId).toLowerCase();
        const leaveType = item.leaveType.toLowerCase();
        const status = item.status.toLowerCase();
        const query = searchQuery.toLowerCase();

        // 1. Text Search
        const matchesQuery = 
            driverName.includes(query) ||
            driverIdStr.includes(query) ||
            busNoStr.includes(query) ||
            leaveType.includes(query) ||
            status.includes(query) ||
            item.reason.toLowerCase().includes(query) ||
            String(item.leaveId).includes(query);

        // 2. Dropdown Filters
        const matchesStatus = statusFilter === "All" || item.status === statusFilter;
        const matchesType = typeFilter === "All" || item.leaveType === typeFilter;
        
        // 3. Date Filter
        let matchesDate = true;
        if (dateFilter) {
            const filterDateStr = new Date(dateFilter).toISOString().substring(0, 10);
            const itemFrom = new Date(item.fromDate).toISOString().substring(0, 10);
            const itemTo = new Date(item.toDate).toISOString().substring(0, 10);
            matchesDate = filterDateStr >= itemFrom && filterDateStr <= itemTo;
        }

        return matchesQuery && matchesStatus && matchesType && matchesDate;
    });

    // Exporters
    const handleDownloadExcel = () => {
        const dataToExport = filteredLeaves.map(item => ({
            "Leave ID": `#L${String(item.leaveId).padStart(4, '0')}`,
            "Driver ID": item.driverId,
            "Driver Name": getDriverName(item.driverId),
            "Bus Number": getBusNumber(item.driverId),
            "Leave Type": item.leaveType,
            "From Date": new Date(item.fromDate).toLocaleDateString(),
            "To Date": new Date(item.toDate).toLocaleDateString(),
            "Reason": item.reason,
            "Applied Date": new Date(item.appliedDate).toLocaleDateString(),
            "Status": item.status,
            "Rejection Reason": item.rejectionReason || "N/A"
        }));

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Driver Leaves");
        const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
        const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        saveAs(blob, "Driver_Leave_Report.xlsx");
        showToast("Excel spreadsheet generated successfully");
    };

    const handleDownloadPDF = () => {
        const doc = new jsPDF();
        doc.text("Driver Leave Management Report", 14, 15);
        doc.setFontSize(10);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 22);

        const tableRows = filteredLeaves.map(item => [
            `#L${String(item.leaveId).padStart(4, '0')}`,
            getDriverName(item.driverId),
            getBusNumber(item.driverId),
            item.leaveType,
            new Date(item.fromDate).toLocaleDateString(),
            new Date(item.toDate).toLocaleDateString(),
            item.status
        ]);

        doc.autoTable({
            startY: 28,
            head: [["Leave ID", "Driver Name", "Bus", "Type", "From Date", "To Date", "Status"]],
            body: tableRows,
            theme: "striped"
        });

        doc.save("Driver_Leave_Report.pdf");
        showToast("PDF document downloaded successfully");
    };

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Admin Command</span> / <span className="breadcrumb-item-active">Leave Approval</span>
                </div>
                <div className="skeleton-box" style={{ height: '400px', borderRadius: '18px' }}></div>
            </div>
        );
    }

    return (
        <div className="container-fluid animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            
            {/* Toast Banner */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : "⚠️"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Breadcrumb Header */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin Portal</span> / <span className="breadcrumb-item-active">Driver Leave Approval</span>
                    </div>
                    <h2 className="fw-bold text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        📋 Driver Leave Approval
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Manage driver absences, verify applications, and generate reports.
                    </p>
                </div>
                
                {/* Download and Reports Actions */}
                <div className="d-flex gap-2">
                    <button className="btn-custom btn-custom-secondary" onClick={handleDownloadPDF}>
                        📄 Download PDF
                    </button>
                    <button className="btn-custom btn-custom-secondary" onClick={handleDownloadExcel}>
                        📊 Download Excel
                    </button>
                    <button className="btn-custom btn-custom-primary" onClick={handlePrint}>
                        🖨️ Print Report
                    </button>
                </div>
            </div>

            {/* SEARCH AND FILTERS BAR CARD */}
            <div className="card-custom">
                <div className="row g-3">
                    <div className="col-md-3">
                        <label className="form-label-custom">Global Search</label>
                        <input 
                            type="text" 
                            className="form-control-custom" 
                            placeholder="Search name, ID, bus, type..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom">Filter Status</label>
                        <select 
                            className="form-control-custom" 
                            value={statusFilter} 
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="All">All Statuses</option>
                            <option value="Pending">Pending 🟡</option>
                            <option value="Approved">Approved 🟢</option>
                            <option value="Rejected">Rejected 🔴</option>
                        </select>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom">Filter Leave Type</label>
                        <select 
                            className="form-control-custom" 
                            value={typeFilter} 
                            onChange={(e) => setTypeFilter(e.target.value)}
                        >
                            <option value="All">All Leave Types</option>
                            <option value="Casual Leave">Casual Leave</option>
                            <option value="Sick Leave">Sick Leave</option>
                            <option value="Emergency Leave">Emergency Leave</option>
                            <option value="Personal Leave">Personal Leave</option>
                        </select>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom">Filter Date Range Active</label>
                        <input 
                            type="date" 
                            className="form-control-custom" 
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* ALL LEAVE APPLICATIONS TABLE */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    <table className="table-custom">
                        <thead>
                            <tr>
                                <th>Leave ID</th>
                                <th>Driver ID</th>
                                <th>Driver Name</th>
                                <th>Bus Number</th>
                                <th>Leave Type</th>
                                <th>From</th>
                                <th>To</th>
                                <th>Applied Date</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'center' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLeaves.length === 0 ? (
                                <tr>
                                    <td colSpan="10" className="text-center py-5 text-muted">
                                        No leave requests match your active search filters.
                                    </td>
                                </tr>
                            ) : (
                                filteredLeaves.map((item) => (
                                    <tr key={item.leaveId}>
                                        <td>#L{String(item.leaveId).padStart(4, '0')}</td>
                                        <td>#{String(item.driverId).padStart(4, '0')}</td>
                                        <td className="fw-semibold text-white">{getDriverName(item.driverId)}</td>
                                        <td>
                                            <span className="badge-custom badge-secondary">
                                                {getBusNumber(item.driverId)}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="chip" style={{ fontSize: '12px', margin: 0 }}>
                                                {item.leaveType}
                                            </span>
                                        </td>
                                        <td>{new Date(item.fromDate).toLocaleDateString()}</td>
                                        <td>{new Date(item.toDate).toLocaleDateString()}</td>
                                        <td>{new Date(item.appliedDate).toLocaleDateString()}</td>
                                        <td>
                                            <span className={`badge-custom ${
                                                item.status === "Approved" ? "maint-badge-completed" :
                                                item.status === "Rejected" ? "maint-badge-danger" : "maint-badge-pending"
                                            }`}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="d-flex justify-content-center gap-2">
                                                <button 
                                                    className="action-btn-custom action-btn-info" 
                                                    title="View Details"
                                                    onClick={() => {
                                                        setSelectedLeave(item);
                                                        setShowDetailsModal(true);
                                                    }}
                                                >
                                                    👁️
                                                </button>
                                                {item.status === "Pending" && (
                                                    <>
                                                        <button 
                                                            className="action-btn-custom action-btn-success" 
                                                            title="Approve Leave"
                                                            onClick={() => handleApprove(item)}
                                                        >
                                                            ✅
                                                        </button>
                                                        <button 
                                                            className="action-btn-custom action-btn-danger" 
                                                            title="Reject Leave"
                                                            onClick={() => handleRejectClick(item.leaveId)}
                                                        >
                                                            ❌
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL 1: VIEW DETAILS MODAL */}
            {showDetailsModal && selectedLeave && (
                <div className="modal-backdrop-custom">
                    <div className="modal-content-custom animate-zoom-in" style={{ maxWidth: '600px' }}>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h3 className="fw-bold text-white mb-0" style={{ fontSize: '20px' }}>👁️ Leave Application Details</h3>
                            <button className="btn-close-custom" onClick={() => setShowDetailsModal(false)}>✕</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <div className="small text-muted">LEAVE ID</div>
                                    <div className="fw-bold text-white">#L{String(selectedLeave.leaveId).padStart(4, '0')}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">STATUS</div>
                                    <span className={`badge-custom mt-1 ${
                                        selectedLeave.status === "Approved" ? "maint-badge-completed" :
                                        selectedLeave.status === "Rejected" ? "maint-badge-danger" : "maint-badge-pending"
                                    }`}>
                                        {selectedLeave.status}
                                    </span>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">DRIVER ID</div>
                                    <div className="fw-semibold text-white">#{String(selectedLeave.driverId).padStart(4, '0')}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">DRIVER NAME</div>
                                    <div className="fw-semibold text-white">{getDriverName(selectedLeave.driverId)}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">ASSIGNED BUS</div>
                                    <div className="fw-semibold text-warning">{getBusNumber(selectedLeave.driverId)}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">LEAVE TYPE</div>
                                    <div className="fw-semibold text-white">{selectedLeave.leaveType}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">FROM DATE</div>
                                    <div className="text-white">{new Date(selectedLeave.fromDate).toLocaleDateString()}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="small text-muted">TO DATE</div>
                                    <div className="text-white">{new Date(selectedLeave.toDate).toLocaleDateString()}</div>
                                </div>
                                <div className="col-12">
                                    <div className="small text-muted">APPLIED DATE</div>
                                    <div className="text-white">{new Date(selectedLeave.appliedDate).toLocaleString()}</div>
                                </div>
                                <div className="col-12">
                                    <div className="small text-muted">REASON FOR APPLICATION</div>
                                    <div className="card-custom mt-1 text-white-50" style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', fontSize: '13px' }}>
                                        {selectedLeave.reason}
                                    </div>
                                </div>
                                {selectedLeave.attachment && (
                                    <div className="col-12">
                                        <div className="small text-muted">ATTACHMENT</div>
                                        <div className="text-info mt-1">📁 {selectedLeave.attachment}</div>
                                    </div>
                                )}
                                {selectedLeave.rejectionReason && (
                                    <div className="col-12">
                                        <div className="small text-muted">REJECTION REASON</div>
                                        <div className="card-custom mt-1 text-danger" style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '12px', fontSize: '13px' }}>
                                            {selectedLeave.rejectionReason}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="d-flex justify-content-end mt-4">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowDetailsModal(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: REJECT WITH REASON MODAL */}
            {showRejectModal && (
                <div className="modal-backdrop-custom">
                    <div className="modal-content-custom animate-zoom-in" style={{ maxWidth: '500px' }}>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h3 className="fw-bold text-white mb-0" style={{ fontSize: '18px' }}>❌ Reject Leave Request</h3>
                            <button className="btn-close-custom" onClick={() => setShowRejectModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleRejectSubmit}>
                            <div className="mb-4">
                                <label className="form-label-custom">Reason for Rejection *</label>
                                <textarea 
                                    className="form-control-custom" 
                                    rows="3" 
                                    placeholder="Provide rejection feedback for the driver..." 
                                    value={rejectionReason} 
                                    onChange={(e) => setRejectionReason(e.target.value)}
                                    required
                                    style={{ resize: 'none' }}
                                />
                            </div>
                            <div className="d-flex justify-content-end gap-2">
                                <button type="button" className="btn-custom btn-custom-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
                                <button type="submit" className="btn-custom btn-custom-danger">Reject</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}

export default DriverLeaveManagement;