import { useEffect, useState } from "react";
import api from "../services/api";

function Maintenance() {
    const [buses, setBuses] = useState([]);
    const [records, setRecords] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(6);
    const [sortField, setSortField] = useState("id");
    const [sortAsc, setSortAsc] = useState(false);

    // Modal & Toast states
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    const [form, setForm] = useState({
        id: 0,
        busNumber: "",
        maintenanceDate: "",
        problemType: "General Service",
        description: "",
        mechanicName: "",
        estimatedCost: "",
        status: "Pending",
        remarks: "",
        completionDate: ""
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
            // Load buses from backend API
            const busRes = await api.get("/Buses").catch(() => ({ data: [] }));
            setBuses(busRes.data);

            // Load records from local storage
            const stored = localStorage.getItem("bus_maintenance_records");
            if (stored) {
                setRecords(JSON.parse(stored));
            } else {
                // Preload mock records
                const initial = [
                    { id: 1, busNumber: "101", maintenanceDate: "2026-07-10", problemType: "Brake Issue", description: "Brake pads replacement and system bleeding.", mechanicName: "Murugan Swamy", estimatedCost: "₹2,500", status: "In Progress", remarks: "Waiting for replacement parts arrival.", completionDate: "" },
                    { id: 2, busNumber: "202", maintenanceDate: "2026-07-12", problemType: "Oil Change", description: "Engine oil filter replacement and lube refill.", mechanicName: "Selvam Raju", estimatedCost: "₹1,800", status: "Completed", remarks: "Routine service successfully completed.", completionDate: "2026-07-12" },
                    { id: 3, busNumber: "305", maintenanceDate: "2026-07-14", problemType: "Tyre Damage", description: "Front-right tyre replacement and wheel balancing.", mechanicName: "Murugan Swamy", estimatedCost: "₹4,200", status: "Pending", remarks: "Scheduled for early morning service.", completionDate: "" }
                ];
                localStorage.setItem("bus_maintenance_records", JSON.stringify(initial));
                setRecords(initial);
            }
        } catch (error) {
            console.error("Error loading maintenance data:", error);
            showToast("Failed to fetch logs", "danger");
        }
    };

    const saveRecordsToStorage = (updated) => {
        localStorage.setItem("bus_maintenance_records", JSON.stringify(updated));
        setRecords(updated);
    };

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const openAddModal = () => {
        setForm({
            id: 0,
            busNumber: buses.length > 0 ? buses[0].busNumber : "",
            maintenanceDate: new Date().toISOString().substring(0, 10),
            problemType: "General Service",
            description: "",
            mechanicName: "",
            estimatedCost: "",
            status: "Pending",
            remarks: "",
            completionDate: ""
        });
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setForm({ ...item });
        setShowModal(true);
    };

    const openViewModal = (item) => {
        setSelectedRecord(item);
        setShowViewModal(true);
    };

    const handleSave = (e) => {
        e.preventDefault();
        if (!form.busNumber || !form.maintenanceDate || !form.mechanicName || !form.estimatedCost) {
            showToast("Please fill in all required fields", "warning");
            return;
        }

        let updated = [];
        if (form.id === 0) {
            // Add new record
            const newRecord = {
                ...form,
                id: records.length > 0 ? Math.max(...records.map(r => r.id)) + 1 : 1,
                completionDate: form.status === "Completed" ? form.maintenanceDate : ""
            };
            updated = [...records, newRecord];
            showToast("Maintenance record logged successfully");
        } else {
            // Edit existing
            updated = records.map(r => r.id === form.id ? {
                ...form,
                completionDate: form.status === "Completed" && !form.completionDate ? form.maintenanceDate : form.completionDate
            } : r);
            showToast("Maintenance log updated");
        }

        saveRecordsToStorage(updated);
        setShowModal(false);
    };

    const handleDelete = (id) => {
        const confirmDelete = window.confirm("Are you sure you want to delete this maintenance record?");
        if (!confirmDelete) return;

        const updated = records.filter(r => r.id !== id);
        saveRecordsToStorage(updated);
        showToast("Maintenance record deleted", "warning");
    };

    // Client-side export PDF/Excel
    const handleDownloadReport = (item, format) => {
        if (format === "pdf") {
            window.print();
            showToast("Printing maintenance file sheet...");
        } else {
            const csvContent = "data:text/csv;charset=utf-8,ID,Bus Number,Problem,Mechanic,Cost,Status,Date\n"
                + `"${item.id}","${item.busNumber}","${item.problemType}","${item.mechanicName}","${item.estimatedCost}","${item.status}","${item.maintenanceDate}"`;
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `Maintenance_Record_${item.busNumber}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            showToast("Record spreadsheet downloaded");
        }
    };

    // Sort trigger
    const handleSort = (field) => {
        if (sortField === field) {
            setSortAsc(!sortAsc);
        } else {
            setSortField(field);
            setSortAsc(true);
        }
    };

    // Filter and search logic
    const filteredRecords = records.filter(r => {
        const matchesSearch = r.busNumber.toLowerCase().includes(search.toLowerCase()) ||
                              r.problemType.toLowerCase().includes(search.toLowerCase()) ||
                              r.mechanicName.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === "" || r.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const sortedRecords = [...filteredRecords].sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];
        if (typeof valA === "string") {
            return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        } else {
            return sortAsc ? valA - valB : valB - valA;
        }
    });

    const indexOfLastRow = currentPage * itemsPerPage;
    const indexOfFirstRow = indexOfLastRow - itemsPerPage;
    const currentRows = sortedRecords.slice(indexOfFirstRow, indexOfLastRow);
    const totalPages = Math.ceil(sortedRecords.length / itemsPerPage);

    // Sum details
    const totalBuses = buses.length || 6;
    const pendingCount = records.filter(r => r.status === "Pending").length;
    const progressCount = records.filter(r => r.status === "In Progress").length;
    const completedCount = records.filter(r => r.status === "Completed").length;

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

            {/* Embedded styles for tables, badges */}
            <style>{`
                .maint-badge-pending { background: rgba(245, 158, 11, 0.15); color: #F59E0B; }
                .maint-badge-progress { background: rgba(59, 130, 246, 0.15); color: #3B82F6; }
                .maint-badge-completed { background: rgba(34, 197, 94, 0.15); color: #22C55E; }
            `}</style>

            {/* Breadcrumbs and Page Title Header */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin</span> / <span className="breadcrumb-item-active">Maintenance</span>
                    </div>
                    <h2 className="fw-bold" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif', margin: 0 }}>
                        🔧 Bus Maintenance Management
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Monitor, schedule and manage maintenance for all school buses.
                    </p>
                </div>
                <button className="btn-custom btn-custom-primary" onClick={openAddModal}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Add Record
                </button>
            </div>

            {/* Four Summary Cards */}
            <div className="row g-4">
                <div className="col-md-3 col-6">
                    <div className="card-custom" style={{ background: '#131A2E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Total Buses</span>
                            <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>{totalBuses}</div>
                        </div>
                        <div className="stat-icon stat-icon-blue" style={{ margin: 0 }}>🚌</div>
                    </div>
                </div>

                <div className="col-md-3 col-6">
                    <div className="card-custom" style={{ background: '#131A2E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Maintenance Pending</span>
                            <div style={{ color: '#F59E0B', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>{pendingCount}</div>
                        </div>
                        <div className="stat-icon stat-icon-orange" style={{ margin: 0 }}>🔧</div>
                    </div>
                </div>

                <div className="col-md-3 col-6">
                    <div className="card-custom" style={{ background: '#131A2E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>In Progress</span>
                            <div style={{ color: '#3B82F6', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>{progressCount}</div>
                        </div>
                        <div className="stat-icon stat-icon-blue" style={{ margin: 0 }}>🟡</div>
                    </div>
                </div>

                <div className="col-md-3 col-6">
                    <div className="card-custom" style={{ background: '#131A2E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Completed</span>
                            <div style={{ color: '#22C55E', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>{completedCount}</div>
                        </div>
                        <div className="stat-icon stat-icon-green" style={{ margin: 0 }}>✅</div>
                    </div>
                </div>
            </div>

            {/* Filter Section */}
            <div className="card-custom">
                <div className="row g-3">
                    <div className="col-md-6 col-sm-8">
                        <div className="nav-search" style={{ width: '100%' }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input 
                                type="text" 
                                placeholder="Search by bus number, problem, or mechanic..." 
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} 
                            />
                        </div>
                    </div>
                    <div className="col-md-3 col-sm-4">
                        <select 
                            className="form-control-custom"
                            value={statusFilter}
                            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                        >
                            <option value="">All Statuses</option>
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                        </select>
                    </div>
                    <div className="col-md-3 d-flex justify-content-end align-items-center">
                        <span className="text-muted small">Total: <strong>{filteredRecords.length}</strong> matching entries</span>
                    </div>
                </div>
            </div>

            {/* Maintenance Records Data Table */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    <table className="table-custom table-custom-reports">
                        <thead>
                            <tr>
                                <th onClick={() => handleSort("id")} style={{ cursor: 'pointer' }}>Maint ID {sortField === "id" ? (sortAsc ? "▲" : "▼") : ""}</th>
                                <th onClick={() => handleSort("busNumber")} style={{ cursor: 'pointer' }}>Bus Number {sortField === "busNumber" ? (sortAsc ? "▲" : "▼") : ""}</th>
                                <th>Problem Type</th>
                                <th>Description</th>
                                <th>Maintenance Date</th>
                                <th>Mechanic</th>
                                <th>Cost</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentRows.length === 0 ? (
                                <tr>
                                    <td colSpan="9" className="text-center py-4 text-muted">No maintenance records logged</td>
                                </tr>
                            ) : (
                                currentRows.map((item) => (
                                    <tr key={item.id}>
                                        <td>#M{String(item.id).padStart(3, '0')}</td>
                                        <td className="fw-semibold" style={{ color: '#FFFFFF' }}>Bus {item.busNumber}</td>
                                        <td><span className="chip" style={{ margin: 0, padding: '3px 8px', fontSize: '12px' }}>{item.problemType}</span></td>
                                        <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description}</td>
                                        <td>{item.maintenanceDate}</td>
                                        <td>{item.mechanicName}</td>
                                        <td className="fw-bold" style={{ color: '#FFFFFF' }}>{item.estimatedCost}</td>
                                        <td>
                                            <span className={`badge-custom ${
                                                item.status === "Pending" ? "maint-badge-pending" :
                                                item.status === "In Progress" ? "maint-badge-progress" : "maint-badge-completed"
                                            }`}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <div className="d-inline-flex gap-2">
                                                <button className="btn-custom btn-custom-secondary" style={{ padding: '4px 8px', fontSize: '12px' }} onClick={() => openViewModal(item)}>👁️ View</button>
                                                <button className="btn-custom btn-custom-warning" style={{ padding: '4px 8px', fontSize: '12px' }} onClick={() => openEditModal(item)}>✏️ Edit</button>
                                                <button className="btn-custom btn-custom-danger" style={{ padding: '4px 8px', fontSize: '12px' }} onClick={() => handleDelete(item.id)}>🗑️</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Footer */}
                {totalPages > 1 && (
                    <div className="d-flex justify-content-between align-items-center mt-3">
                        <span className="text-muted small">Showing {indexOfFirstRow + 1} to {Math.min(indexOfLastRow, sortedRecords.length)} of {sortedRecords.length} entries</span>
                        <div className="d-inline-flex gap-1">
                            <button className="btn-custom btn-custom-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} style={{ padding: '6px 12px' }}>Prev</button>
                            {[...Array(totalPages)].map((_, i) => (
                                <button key={i} className={`btn-custom ${currentPage === i + 1 ? 'btn-custom-primary' : 'btn-custom-secondary'}`} onClick={() => setCurrentPage(i + 1)} style={{ padding: '6px 12px', minWidth: '35px' }}>{i + 1}</button>
                            ))}
                            <button className="btn-custom btn-custom-secondary" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)} style={{ padding: '6px 12px' }}>Next</button>
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL: Add / Edit Maintenance Record */}
            {showModal && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom">
                        <div className="modal-header-custom">
                            <h4 className="fw-bold" style={{ color: '#FFFFFF' }}>
                                {form.id === 0 ? "➕ Log Maintenance Record" : "✏️ Adjust Maintenance Settings"}
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <form onSubmit={handleSave}>
                            <div className="modal-body-custom">
                                <div className="form-group">
                                    <label className="form-label-custom">Select Bus Number *</label>
                                    <select name="busNumber" className="form-control-custom" value={form.busNumber} onChange={handleChange}>
                                        <option value="">Select a Bus</option>
                                        {buses.map(b => (
                                            <option key={b.busId} value={b.busNumber}>Bus {b.busNumber}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-row-custom">
                                    <div className="form-group">
                                        <label className="form-label-custom">Maintenance Date *</label>
                                        <input type="date" name="maintenanceDate" className="form-control-custom" value={form.maintenanceDate} onChange={handleChange} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label-custom">Problem Type *</label>
                                        <select name="problemType" className="form-control-custom" value={form.problemType} onChange={handleChange}>
                                            <option value="Tyre Damage">Tyre Damage</option>
                                            <option value="Engine Issue">Engine Issue</option>
                                            <option value="Brake Issue">Brake Issue</option>
                                            <option value="Battery Issue">Battery Issue</option>
                                            <option value="Oil Change">Oil Change</option>
                                            <option value="Electrical Problem">Electrical Problem</option>
                                            <option value="Air Conditioning">Air Conditioning</option>
                                            <option value="General Service">General Service</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="form-label-custom">Problem Description</label>
                                    <textarea name="description" className="form-control-custom" rows="3" placeholder="Enter problem details..." value={form.description} onChange={handleChange} style={{ resize: 'none' }} />
                                </div>

                                <div className="form-row-custom">
                                    <div className="form-group">
                                        <label className="form-label-custom">Mechanic Name *</label>
                                        <input type="text" name="mechanicName" className="form-control-custom" placeholder="e.g. Murugan Swamy" value={form.mechanicName} onChange={handleChange} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label-custom">Estimated Cost *</label>
                                        <input type="text" name="estimatedCost" className="form-control-custom" placeholder="e.g. ₹2,500" value={form.estimatedCost} onChange={handleChange} />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="form-label-custom">Maintenance Status</label>
                                    <select name="status" className="form-control-custom" value={form.status} onChange={handleChange}>
                                        <option value="Pending">Pending 🟡</option>
                                        <option value="In Progress">In Progress 🔵</option>
                                        <option value="Completed">Completed 🟢</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label-custom">Remarks / Maintenance Notes</label>
                                    <input type="text" name="remarks" className="form-control-custom" placeholder="Optional notes" value={form.remarks} onChange={handleChange} />
                                </div>
                            </div>
                            <div className="modal-footer-custom">
                                <button type="button" className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn-custom btn-custom-primary">Save Log</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: View Details Profile Page Card */}
            {showViewModal && selectedRecord && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom" style={{ maxWidth: '580px' }}>
                        <div className="modal-header-custom" style={{ background: 'rgba(124, 58, 237, 0.08)' }}>
                            <h4 className="fw-bold" style={{ color: '#FFFFFF', margin: 0 }}>
                                🔧 Maintenance Sheet: Bus {selectedRecord.busNumber}
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowViewModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '14px' }}>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Bus Number:</span>
                                    <span className="parent-detail-value" style={{ color: '#FFFFFF' }}>Bus {selectedRecord.busNumber}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Problem Type:</span>
                                    <span className="parent-detail-value" style={{ color: '#A855F7' }}>{selectedRecord.problemType}</span>
                                </div>
                                <div className="parent-detail-row" style={{ alignItems: 'flex-start' }}>
                                    <span className="parent-detail-label">Description:</span>
                                    <span className="parent-detail-value" style={{ fontWeight: '400', maxWidth: '340px' }}>{selectedRecord.description || "N/A"}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Maintenance Date:</span>
                                    <span className="parent-detail-value">{selectedRecord.maintenanceDate}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Mechanic Name:</span>
                                    <span className="parent-detail-value">{selectedRecord.mechanicName}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Estimated Cost:</span>
                                    <span className="parent-detail-value" style={{ color: '#3B82F6' }}>{selectedRecord.estimatedCost}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Completion Date:</span>
                                    <span className="parent-detail-value">{selectedRecord.completionDate || "Not Completed"}</span>
                                </div>
                                <div className="parent-detail-row">
                                    <span className="parent-detail-label">Status:</span>
                                    <span className={`badge-custom ${
                                        selectedRecord.status === "Pending" ? "maint-badge-pending" :
                                        selectedRecord.status === "In Progress" ? "maint-badge-progress" : "maint-badge-completed"
                                    }`} style={{ margin: 0 }}>
                                        {selectedRecord.status}
                                    </span>
                                </div>
                                <div className="parent-detail-row" style={{ alignItems: 'flex-start' }}>
                                    <span className="parent-detail-label">Remarks:</span>
                                    <span className="parent-detail-value" style={{ fontWeight: '400', maxWidth: '340px' }}>{selectedRecord.remarks || "No remarks entered."}</span>
                                </div>
                            </div>

                            <hr style={{ border: 0, borderTop: '1px solid rgba(255, 255, 255, 0.05)', margin: '20px 0 14px 0' }} />

                            <div className="d-flex justify-content-end gap-2">
                                <button className="btn-custom btn-custom-secondary" onClick={() => handleDownloadReport(selectedRecord, "pdf")}>
                                    🖨️ Print Record
                                </button>
                                <button className="btn-custom btn-custom-secondary" onClick={() => handleDownloadReport(selectedRecord, "xlsx")}>
                                    📊 Export CSV
                                </button>
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowViewModal(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Maintenance;
