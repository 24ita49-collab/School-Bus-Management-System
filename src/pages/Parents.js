import { useEffect, useState } from "react";
import api from "../services/api";

function Parents() {
    const [students, setStudents] = useState([]);
    const [buses, setBuses] = useState([]);
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(8);
    
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");
    
    // Alert messaging modal state
    const [showMsgModal, setShowMsgModal] = useState(false);
    const [selectedParentPhone, setSelectedParentPhone] = useState("");
    const [msgSubject, setMsgSubject] = useState("");
    const [msgContent, setMsgContent] = useState("");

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
            const [studentRes, busRes] = await Promise.all([
                api.get("/Students"),
                api.get("/Buses").catch(() => ({ data: [] }))
            ]);
            setStudents(studentRes.data);
            setBuses(busRes.data);
        } catch (error) {
            console.error("Error loading parents data:", error);
            showToast("Failed to fetch records", "danger");
        }
    };

    // Extract unique parent contact entries
    const parentList = students.map(s => {
        const bus = buses.find(b => b.busId === s.busId);
        return {
            studentId: s.studentId,
            studentName: s.name,
            studentClass: s.class,
            parentPhone: s.parentPhone,
            busNumber: bus ? bus.busNumber : "None"
        };
    });

    const filteredParents = parentList.filter(p => 
        p.parentPhone.includes(search) || 
        p.studentName.toLowerCase().includes(search.toLowerCase())
    );

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentParents = filteredParents.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredParents.length / itemsPerPage);

    const handleSendAlert = (phone) => {
        setSelectedParentPhone(phone);
        setMsgSubject("School Bus Route Update");
        setMsgContent("Dear parent, your child's school bus is on the way and will arrive shortly at your designated stop. Please be ready.");
        setShowMsgModal(true);
    };

    const submitAlert = async () => {
        if (!msgSubject || !msgContent) {
            showToast("Please fill in all alert fields", "warning");
            return;
        }

        try {
            // Find student matching selected parent
            const matchingStudent = students.find(s => s.parentPhone === selectedParentPhone);
            if (matchingStudent) {
                const notificationPayload = {
                    studentId: matchingStudent.studentId,
                    title: msgSubject,
                    message: msgContent,
                    isRead: false,
                    createdDate: new Date()
                };
                await api.post("/Notification", notificationPayload);
                showToast("Alert notification dispatched successfully");
                setShowMsgModal(false);
            } else {
                showToast("Failed to identify student record", "danger");
            }
        } catch (error) {
            console.error("Error sending alert:", error);
            showToast("Failed to dispatch alert notification", "danger");
        }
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

            {/* Breadcrumb & Header */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin</span> / <span className="breadcrumb-item-active">Parents</span>
                    </div>
                    <h2 className="fw-bold text-navy" style={{ color: '#0F172A', fontFamily: 'Poppins, sans-serif' }}>
                        👨‍👩‍👦 Parent Contact Center
                    </h2>
                </div>
            </div>

            {/* Search bar */}
            <div className="card-custom">
                <div className="row g-3">
                    <div className="col-md-6">
                        <div className="nav-search" style={{ width: '100%' }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input 
                                type="text" 
                                placeholder="Search by parent phone number or student name..." 
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} 
                            />
                        </div>
                    </div>
                    <div className="col-md-6 d-flex align-items-center justify-content-start justify-content-md-end text-muted small">
                        Showing contacts of registered student guardians.
                    </div>
                </div>
            </div>

            {/* Table Card */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    <table className="table-custom">
                        <thead>
                            <tr>
                                <th>Guardian Phone</th>
                                <th>Student Name</th>
                                <th>Class / Grade</th>
                                <th>Assigned Bus Route</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentParents.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-5 text-muted">
                                        <div className="empty-state-container">
                                            <div className="empty-state-icon">📱</div>
                                            <div className="empty-state-title">No Guardian Contacts</div>
                                            <div className="empty-state-desc">Guardians are automatically registered when student profiles are created.</div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                currentParents.map((parent, idx) => (
                                    <tr key={idx}>
                                        <td className="fw-bold text-navy">{parent.parentPhone}</td>
                                        <td className="fw-semibold">{parent.studentName}</td>
                                        <td><span className="chip" style={{ margin: 0, padding: '3px 8px', fontSize: '12px' }}>{parent.studentClass}</span></td>
                                        <td>🚌 Bus {parent.busNumber}</td>
                                        <td style={{ textAlign: 'right' }}>
                                            <button 
                                                className="btn-custom btn-custom-primary" 
                                                style={{ padding: '6px 14px', fontSize: '13px' }}
                                                onClick={() => handleSendAlert(parent.parentPhone)}
                                            >
                                                Send Quick Alert
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="d-flex justify-content-between align-items-center mt-4">
                        <span className="text-muted small">Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredParents.length)} of {filteredParents.length} entries</span>
                        <div className="d-inline-flex gap-1">
                            <button className="btn-custom btn-custom-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} style={{ padding: '6px 12px' }}>Previous</button>
                            {[...Array(totalPages)].map((_, idx) => (
                                <button 
                                    key={idx}
                                    className={`btn-custom ${currentPage === idx + 1 ? 'btn-custom-primary' : 'btn-custom-secondary'}`}
                                    onClick={() => setCurrentPage(idx + 1)}
                                    style={{ padding: '6px 12px', minWidth: '35px' }}
                                >
                                    {idx + 1}
                                </button>
                            ))}
                            <button className="btn-custom btn-custom-secondary" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)} style={{ padding: '6px 12px' }}>Next</button>
                        </div>
                    </div>
                )}
            </div>

            {/* Quick Alert Msg Modal */}
            {showMsgModal && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom">
                        <div className="modal-header-custom">
                            <h4 className="fw-bold" style={{ color: '#0F172A' }}>📣 Send Parent Notification</h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowMsgModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            <div className="form-group">
                                <label className="form-label-custom">Recipient Phone</label>
                                <input type="text" className="form-control-custom" value={selectedParentPhone} disabled />
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Alert Title / Subject</label>
                                <input 
                                    type="text" 
                                    className="form-control-custom"
                                    placeholder="Enter subject title"
                                    value={msgSubject}
                                    onChange={(e) => setMsgSubject(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Message Content</label>
                                <textarea 
                                    className="form-control-custom"
                                    rows="4"
                                    placeholder="Write alert details here..."
                                    value={msgContent}
                                    onChange={(e) => setMsgContent(e.target.value)}
                                    style={{ resize: 'vertical' }}
                                />
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowMsgModal(false)}>Cancel</button>
                            <button className="btn-custom btn-custom-primary" onClick={submitAlert}>Dispatch Alert</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Parents;
