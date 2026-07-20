import { useEffect, useState } from "react";
import api from "../services/api";

function Students() {
    const [students, setStudents] = useState([]);
    const [buses, setBuses] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [busStopsConfigs, setBusStopsConfigs] = useState([]);

    // Filter and search states
    const [search, setSearch] = useState("");
    const [selectedBusFilter, setSelectedBusFilter] = useState("");
    const [selectedRouteFilter, setSelectedRouteFilter] = useState("");
    const [selectedStopFilter, setSelectedStopFilter] = useState("");

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(8);

    // Modal & Toast states
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [viewingStudent, setViewingStudent] = useState(null);
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    // QR Code modal states
    const [showQRModal, setShowQRModal] = useState(false);
    const [qrStudent, setQrStudent] = useState(null);
    const [qrImage, setQrImage] = useState("");
    const [qrToken, setQrToken] = useState("");

    // SBMS QR States
    const [showSBMSQRModal, setShowSBMSQRModal] = useState(false);
    const [sbmsQrStudent, setSbmsQrStudent] = useState(null);
    const [viewingStudentNotifications, setViewingStudentNotifications] = useState([]);

    const [student, setStudent] = useState({
        studentId: 0,
        name: "",
        class: "",
        parentPhone: "",
        busId: "",
        boardingStop: "",
        dropStop: "Karpagam Institute of Technology, Coimbatore", // default destination
        morningPickupTime: "",
        eveningDropTime: ""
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
            const [studentRes, busRes, routesRes] = await Promise.all([
                api.get("/Students"),
                api.get("/Buses"),
                api.get("/Routes").catch(() => ({ data: [] }))
            ]);

            setStudents(studentRes.data);
            setBuses(busRes.data);
            setRoutes(routesRes.data);

            // Fetch stop configurations from localStorage
            const stored = localStorage.getItem("bus_stops_configurations");
            if (stored) {
                setBusStopsConfigs(JSON.parse(stored));
            }
        } catch (error) {
            console.error("Error loading registry data:", error);
            showToast("Failed to fetch database logs", "danger");
        }
    };

    const handleChange = (e) => {
        setStudent({
            ...student,
            [e.target.name]: e.target.value
        });
    };

    const handleBusChange = (e) => {
        const selectedBusId = e.target.value;
        setStudent({
            ...student,
            busId: selectedBusId,
            boardingStop: "" // Reset boarding stop if bus changes
        });
    };

    const handleOpenQRModal = (studentItem) => {
        setQrStudent(studentItem);
        setQrImage(studentItem.qrImage || "");
        setQrToken(studentItem.qrToken || "");
        setShowQRModal(true);
    };

    // SBMS QR Handlers
    const handleOpenSBMSQRModal = (studentItem) => {
        setSbmsQrStudent(studentItem);
        setShowSBMSQRModal(true);
    };

    const handleDownloadSBMSQR = (studentItem) => {
        if (!studentItem.qrCodeImage) {
            showToast("QR Code Image not found.", "warning");
            return;
        }
        const link = document.createElement("a");
        link.href = studentItem.qrCodeImage;
        link.download = `QR_${studentItem.name.replace(/\s+/g, "_")}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("QR Code downloaded successfully.");
    };

    const handleRegenerateSBMSQR = async (studentItem) => {
        try {
            const res = await api.post(`/Students/${studentItem.studentId}/regenerate-qrcode`);
            if (res.data) {
                showToast("QR Code regenerated successfully!");
                loadData();
                if (sbmsQrStudent && sbmsQrStudent.studentId === studentItem.studentId) {
                    setSbmsQrStudent({
                        ...sbmsQrStudent,
                        qrCodeImage: res.data.qrCodeImage,
                        qrCodeValue: res.data.qrCodeValue
                    });
                }
            }
        } catch (error) {
            console.error(error);
            showToast("Failed to regenerate QR Code.", "danger");
        }
    };

    const handleGenerateQR = async () => {
        if (!qrStudent) return;
        try {
            const res = await api.post(`/Students/generateqr/${qrStudent.studentId}`);
            if (res.data) {
                setQrImage(res.data.qrImage);
                setQrToken(res.data.qrToken);
                showToast("QR Code generated successfully!");
                loadData();
            }
        } catch (error) {
            console.error(error);
            showToast("Failed to generate QR Code", "danger");
        }
    };

    const handleDownloadQR = () => {
        if (!qrImage) return;
        const link = document.createElement("a");
        link.href = qrImage;
        link.download = `QR_Student_#S${String(qrStudent.studentId).padStart(4, '0')}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("QR Code downloaded.");
    };

    const handlePrintQR = () => {
        const printWindow = window.open("", "_blank");
        printWindow.document.write(`
            <html>
            <head>
                <title>Print Student QR Code</title>
                <style>
                    body { font-family: 'Poppins', sans-serif; text-align: center; padding: 40px; }
                    .card { border: 2px solid #333; padding: 20px; border-radius: 12px; display: inline-block; }
                    .qr { margin-top: 15px; width: 200px; height: 200px; }
                </style>
            </head>
            <body>
                <div class="card">
                    <h2>STUDENT IDENTIFICATION CARD</h2>
                    <p><strong>Student ID:</strong> #S${String(qrStudent.studentId).padStart(4, '0')}</p>
                    <p><strong>Name:</strong> ${qrStudent.name}</p>
                    <p><strong>Class:</strong> ${qrStudent.class}</p>
                    <p><strong>Bus Number:</strong> Bus ${getBusNumber(qrStudent.busId)}</p>
                    <img class="qr" src="${qrImage}" />
                </div>
                <script>
                    window.onload = function() { window.print(); window.close(); }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    };

    const convertTo24Hour = (timeStr) => {
        if (!timeStr) return "";
        if (/^\d{2}:\d{2}$/.test(timeStr)) return timeStr;
        const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
        if (!match) return timeStr;
        let hours = parseInt(match[1]);
        const minutes = match[2];
        const ampm = match[3].toUpperCase();
        if (ampm === "PM" && hours < 12) hours += 12;
        if (ampm === "AM" && hours === 12) hours = 0;
        return `${String(hours).padStart(2, '0')}:${minutes}`;
    };

    const openAddModal = () => {
        setStudent({
            studentId: 0,
            name: "",
            class: "",
            parentPhone: "",
            busId: "",
            boardingStop: "",
            dropStop: "Karpagam Institute of Technology, Coimbatore",
            morningPickupTime: "",
            eveningDropTime: ""
        });
        setShowModal(true);
    };

    const editStudent = (item) => {
        setStudent({
            studentId: item.studentId,
            name: item.name,
            class: item.class,
            parentPhone: item.parentPhone,
            busId: item.busId ? item.busId.toString() : "",
            boardingStop: item.boardingStop || "",
            dropStop: item.dropStop || "Karpagam Institute of Technology, Coimbatore",
            morningPickupTime: item.morningPickupTime ? convertTo24Hour(item.morningPickupTime) : "",
            eveningDropTime: item.eveningDropTime ? convertTo24Hour(item.eveningDropTime) : ""
        });
        setShowModal(true);
    };

    // Auto-filled read-only properties for form
    const selectedBusObj = buses.find(b => b.busId.toString() === student.busId.toString());
    const routeObj = selectedBusObj ? routes.find(r => r.routeId === selectedBusObj.routeId) : null;
    const assignedRouteName = routeObj ? routeObj.routeName : "Select a bus to resolve route";
    const assignedDestination = routeObj ? routeObj.endPoint : "";

    // Resolve boarding stops for selected bus in form dropdown
    const selectedBusConfig = busStopsConfigs.find(c => c.busId.toString() === student.busId.toString());
    const availableStops = selectedBusConfig ? [
        selectedBusConfig.stop1,
        selectedBusConfig.stop2,
        selectedBusConfig.stop3,
        selectedBusConfig.stop4
    ] : [];

    const handleSaveStudent = async () => {
        // Mandatory Validations
        if (!student.name.trim() || !student.class.trim() || !student.parentPhone.trim()) {
            showToast("Please fill in all fields (Name, Class, Phone)", "warning");
            return;
        }

        if (!student.busId) {
            showToast("Assigned Bus is mandatory.", "danger");
            return;
        }

        if (!student.boardingStop) {
            showToast("Assigned Boarding Stop is mandatory.", "danger");
            return;
        }

        // Validate boarding stop belongs to the assigned bus
        const isStopValid = availableStops.some(s => s.toLowerCase() === student.boardingStop.toLowerCase());
        if (!isStopValid) {
            showToast("The selected stop must belong to the assigned bus.", "danger");
            return;
        }

        // Validate scheduled times
        if (student.morningPickupTime) {
            const [h, m] = student.morningPickupTime.split(':').map(Number);
            if (h < 8 || h > 9 || (h === 9 && m > 0)) {
                showToast("Morning Pickup Time must be between 08:00 AM and 09:00 AM", "danger");
                return;
            }
        }
        if (student.eveningDropTime) {
            const [h, m] = student.eveningDropTime.split(':').map(Number);
            if (h < 16 || h > 17 || (h === 17 && m > 0)) {
                showToast("Evening Drop Time must be between 04:00 PM and 05:00 PM", "danger");
                return;
            }
        }

        const studentPayload = {
            studentId: parseInt(student.studentId),
            name: student.name,
            class: student.class,
            parentPhone: student.parentPhone,
            busId: parseInt(student.busId),
            boardingStop: student.boardingStop,
            dropStop: assignedDestination || student.dropStop,
            morningPickupTime: student.morningPickupTime || null,
            eveningDropTime: student.eveningDropTime || null
        };

        try {
            if (student.studentId === 0) {
                // Register
                await api.post("/Students", studentPayload);
                showToast("New student registered successfully");
            } else {
                // Update
                await api.put(`/Students/${student.studentId}`, studentPayload);
                showToast("Student profile updated successfully");
            }
            setShowModal(false);
            loadData();
        } catch (error) {
            console.error("Error saving student profile:", error);
            showToast("Failed to save student details", "danger");
        }
    };

    const handleReset = () => {
        if (student.studentId !== 0) {
            const original = students.find(s => s.studentId === student.studentId);
            if (original) {
                setStudent({
                    studentId: original.studentId,
                    name: original.name,
                    class: original.class,
                    parentPhone: original.parentPhone,
                    busId: original.busId ? original.busId.toString() : "",
                    boardingStop: original.boardingStop || "",
                    dropStop: original.dropStop || "Karpagam Institute of Technology, Coimbatore",
                    morningPickupTime: original.morningPickupTime ? convertTo24Hour(original.morningPickupTime) : "",
                    eveningDropTime: original.eveningDropTime ? convertTo24Hour(original.eveningDropTime) : ""
                });
            }
        } else {
            setStudent({
                studentId: 0,
                name: "",
                class: "",
                parentPhone: "",
                busId: "",
                boardingStop: "",
                dropStop: "Karpagam Institute of Technology, Coimbatore",
                morningPickupTime: "",
                eveningDropTime: ""
            });
        }
        showToast("Form fields reset", "info");
    };

    const deleteStudent = async (id) => {
        const confirmDelete = window.confirm("Are you sure you want to delete this student?");
        if (!confirmDelete) return;

        try {
            await api.delete(`/Students/${id}`);
            showToast("Student deleted successfully", "warning");
            loadData();
        } catch (error) {
            console.error("Error deleting student:", error);
            showToast("Unable to delete student record", "danger");
        }
    };

    // Resolving display properties for the table
    const getBusNumber = (busId) => {
        const found = buses.find(b => b.busId === busId);
        return found ? `Bus ${found.busNumber}` : `Unassigned`;
    };

    const getRouteName = (busId) => {
        const foundBus = buses.find(b => b.busId === busId);
        if (foundBus) {
            const foundRoute = routes.find(r => r.routeId === foundBus.routeId);
            return foundRoute ? foundRoute.routeName : "N/A";
        }
        return "N/A";
    };

    // Filter logic
    const filteredStudents = students.filter(s => {
        const matchesSearch = 
            s.name.toLowerCase().includes(search.toLowerCase()) || 
            s.class.toLowerCase().includes(search.toLowerCase()) ||
            String(s.studentId).includes(search);

        const matchesBus = selectedBusFilter === "" || s.busId.toString() === selectedBusFilter;
        
        // Match Route filter
        let matchesRoute = true;
        if (selectedRouteFilter !== "") {
            const foundBus = buses.find(b => b.busId === s.busId);
            matchesRoute = foundBus && foundBus.routeId.toString() === selectedRouteFilter;
        }

        // Match Bus Stop filter
        const matchesStop = selectedStopFilter === "" || (s.boardingStop && s.boardingStop === selectedStopFilter);

        return matchesSearch && matchesBus && matchesRoute && matchesStop;
    });

    // Resolve all distinct intermediate stops for the filter dropdown
    const allUniqueStops = Array.from(new Set(
        busStopsConfigs.flatMap(c => [c.stop1, c.stop2, c.stop3, c.stop4])
    )).sort();

    // Pagination Logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentStudents = filteredStudents.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
    };

    return (
        <div className="container-fluid animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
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
                        <span>Admin Portal</span> / <span className="breadcrumb-item-active">Students Registry</span>
                    </div>
                    <h2 className="fw-bold text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        👨‍🎓 Student Registry
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Manage student transport files, assign buses, select boarding stops, and update contact profiles.
                    </p>
                </div>
                <button className="btn-custom btn-custom-primary" onClick={openAddModal}>
                    ➕ Register Student
                </button>
            </div>

            {/* ADVANCED FILTER & SEARCH PANEL */}
            <div className="card-custom">
                <div className="row g-3">
                    <div className="col-md-3">
                        <label className="form-label-custom">Search Name / ID</label>
                        <div className="nav-search" style={{ width: '100%' }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input 
                                type="text" 
                                placeholder="Search student name, ID..." 
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} 
                            />
                        </div>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom">Filter by Bus</label>
                        <select 
                            className="form-control-custom"
                            value={selectedBusFilter}
                            onChange={(e) => { setSelectedBusFilter(e.target.value); setCurrentPage(1); }}
                        >
                            <option value="">All Buses</option>
                            {buses.map(b => (
                                <option key={b.busId} value={b.busId.toString()}>Bus {b.busNumber}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom">Filter by Route</label>
                        <select 
                            className="form-control-custom"
                            value={selectedRouteFilter}
                            onChange={(e) => { setSelectedRouteFilter(e.target.value); setCurrentPage(1); }}
                        >
                            <option value="">All Routes</option>
                            {routes.map(r => (
                                <option key={r.routeId} value={r.routeId.toString()}>Route: {r.routeName}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label-custom">Filter by Bus Stop</label>
                        <select 
                            className="form-control-custom"
                            value={selectedStopFilter}
                            onChange={(e) => { setSelectedStopFilter(e.target.value); setCurrentPage(1); }}
                        >
                            <option value="">All Boarding Stops</option>
                            {allUniqueStops.map(stop => (
                                <option key={stop} value={stop}>{stop}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* STUDENTS TABLE CARD */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    <table className="table-custom">
                        <thead>
                            <tr>
                                <th>Student ID</th>
                                <th>Student Name</th>
                                <th>Class</th>
                                <th>Assigned Bus</th>
                                <th>Assigned Route</th>
                                <th>Assigned Boarding Stop</th>
                                <th>Morning Pickup</th>
                                <th>Evening Drop</th>
                                <th>Parent Phone</th>
                                <th>QR Code</th>
                                <th style={{ textAlign: 'center' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentStudents.length === 0 ? (
                                <tr>
                                    <td colSpan="10" className="text-center py-5 text-muted">No students matching the current filter configurations.</td>
                                </tr>
                            ) : (
                                currentStudents.map((item) => (
                                    <tr key={item.studentId}>
                                        <td>#S{String(item.studentId).padStart(4, '0')}</td>
                                        <td className="fw-semibold text-white">{item.name}</td>
                                        <td><span className="chip" style={{ margin: 0, padding: '3px 8px', fontSize: '12px' }}>{item.class}</span></td>
                                        <td className="fw-bold text-white">{getBusNumber(item.busId)}</td>
                                        <td>{getRouteName(item.busId)}</td>
                                        <td>
                                            {item.boardingStop ? (
                                                <span className="text-info fw-semibold">📍 {item.boardingStop}</span>
                                            ) : (
                                                <span className="text-danger small">⚠️ Unassigned Stop</span>
                                            )}
                                        </td>
                                        <td className="fw-semibold text-warning">🌅 {item.morningPickupTime || "-"}</td>
                                        <td className="fw-semibold text-success">🌆 {item.eveningDropTime || "-"}</td>
                                        <td>{item.parentPhone}</td>
                                        <td>
                                            {item.qrCodeImage ? (
                                                <img src={item.qrCodeImage} alt="QR" style={{ width: '36px', height: '36px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)' }} />
                                            ) : (
                                                <span className="text-muted small">No QR</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="d-flex justify-content-center gap-2">
                                                <button 
                                                    className="action-btn-custom action-btn-info" 
                                                    title="View Profile Details"
                                                    onClick={async () => {
                                                        setViewingStudent(item);
                                                        setShowViewModal(true);
                                                        setViewingStudentNotifications([]);
                                                        try {
                                                            const res = await api.get(`/Notification/student/${item.studentId}`);
                                                            setViewingStudentNotifications(res.data || []);
                                                        } catch (e) {
                                                            console.error("Error loading student notifications:", e);
                                                        }
                                                     }}
                                                >
                                                    👁️
                                                </button>
                                                <button 
                                                    className="action-btn-custom action-btn-info" 
                                                    title="View QR Code"
                                                    onClick={() => handleOpenSBMSQRModal(item)}
                                                    style={{ backgroundColor: '#7C3AED', borderColor: '#7C3AED' }}
                                                >
                                                    🔍
                                                </button>
                                                <button 
                                                    className="action-btn-custom action-btn-success" 
                                                    title="Download QR Code"
                                                    onClick={() => handleDownloadSBMSQR(item)}
                                                    disabled={!item.qrCodeImage}
                                                >
                                                    📥
                                                </button>
                                                <button 
                                                    className="action-btn-custom action-btn-danger" 
                                                    title="Regenerate QR Code"
                                                    onClick={() => handleRegenerateSBMSQR(item)}
                                                >
                                                    🔄
                                                </button>
                                                <button 
                                                    className="action-btn-custom action-btn-success" 
                                                    title="Edit Student Info"
                                                    onClick={() => editStudent(item)}
                                                >
                                                    ✏️
                                                </button>
                                                <button 
                                                    className="action-btn-custom action-btn-danger" 
                                                    title="Delete Student Profile"
                                                    onClick={() => deleteStudent(item.studentId)}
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

                {/* Pagination bar */}
                {totalPages > 1 && (
                    <div className="d-flex justify-content-between align-items-center mt-4">
                        <span className="text-muted small">Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredStudents.length)} of {filteredStudents.length} entries</span>
                        <div className="d-inline-flex gap-1">
                            <button className="btn-custom btn-custom-secondary" disabled={currentPage === 1} onClick={() => handlePageChange(currentPage - 1)} style={{ padding: '6px 12px' }}>
                                Previous
                            </button>
                            {[...Array(totalPages)].map((_, idx) => (
                                <button key={idx} className={`btn-custom ${currentPage === idx + 1 ? 'btn-custom-primary' : 'btn-custom-secondary'}`} onClick={() => handlePageChange(idx + 1)} style={{ padding: '6px 12px', minWidth: '35px' }}>
                                    {idx + 1}
                                </button>
                            ))}
                            <button className="btn-custom btn-custom-secondary" disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)} style={{ padding: '6px 12px' }}>
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL 1: ADD/EDIT STUDENT PROFILE */}
            {showModal && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom animate-zoom-in" style={{ maxWidth: '600px' }}>
                        <div className="modal-header-custom">
                            <h4 className="fw-bold" style={{ color: '#FFFFFF' }}>
                                {student.studentId === 0 ? "➕ Register Student Profile" : "✏️ Edit Student Profile Details"}
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            <div className="row g-3">
                                {student.studentId !== 0 && (
                                    <div className="col-12">
                                        <label className="form-label-custom">Student ID</label>
                                        <input type="text" className="form-control-custom text-muted" value={`#S${String(student.studentId).padStart(4, '0')}`} disabled />
                                    </div>
                                )}
                                
                                <div className="col-md-6">
                                    <label className="form-label-custom">Student Name *</label>
                                    <input type="text" name="name" className="form-control-custom" placeholder="Enter student's full name" value={student.name} onChange={handleChange} />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label-custom">Class / Grade *</label>
                                    <input type="text" name="class" className="form-control-custom" placeholder="e.g. Grade 5-B" value={student.class} onChange={handleChange} />
                                </div>

                                <div className="col-md-12">
                                    <label className="form-label-custom">Parent Contact Mobile *</label>
                                    <input type="text" name="parentPhone" className="form-control-custom" placeholder="+91 XXXXX XXXXX" value={student.parentPhone} onChange={handleChange} />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label-custom">Assigned Transport Bus *</label>
                                    <select name="busId" className="form-control-custom" value={student.busId} onChange={handleBusChange}>
                                        <option value="">Select a Bus...</option>
                                        {buses.map(b => (
                                            <option key={b.busId} value={b.busId.toString()}>Bus {b.busNumber} (Capacity: {b.capacity})</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label-custom">Assigned Route (Auto-resolved)</label>
                                    <input type="text" className="form-control-custom text-muted" value={assignedRouteName} disabled />
                                </div>

                                <div className="col-md-12">
                                    <label className="form-label-custom">Assigned Boarding Stop *</label>
                                    <select 
                                        name="boardingStop" 
                                        className="form-control-custom" 
                                        value={student.boardingStop} 
                                        onChange={handleChange}
                                        disabled={!student.busId}
                                    >
                                        <option value="">{student.busId ? "Select Boarding Stop..." : "Select a bus first..."}</option>
                                        {availableStops.map(stop => (
                                            <option key={stop} value={stop}>📍 {stop}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label-custom">🌅 Morning Pickup Time</label>
                                    <input 
                                        type="time" 
                                        name="morningPickupTime" 
                                        className="form-control-custom" 
                                        value={student.morningPickupTime || ""} 
                                        onChange={handleChange} 
                                    />
                                    <span style={{ fontSize: '11px', color: '#94A3B8' }}>Allowed: 08:00 AM - 09:00 AM</span>
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label-custom">🌆 Evening Drop Time</label>
                                    <input 
                                        type="time" 
                                        name="eveningDropTime" 
                                        className="form-control-custom" 
                                        value={student.eveningDropTime || ""} 
                                        onChange={handleChange} 
                                    />
                                    <span style={{ fontSize: '11px', color: '#94A3B8' }}>Allowed: 04:00 PM - 05:00 PM</span>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer-custom mt-4">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn-custom btn-custom-secondary" onClick={handleReset}>Reset</button>
                            <button className="btn-custom btn-custom-primary" onClick={handleSaveStudent}>
                                {student.studentId === 0 ? "Save Profile" : "Update Profile"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: VIEW PROFILE DETAILS MODAL */}
            {showViewModal && viewingStudent && (
                <div className="modal-backdrop-custom">
                    <div className="modal-content-custom animate-zoom-in" style={{ maxWidth: '550px' }}>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h3 className="fw-bold text-white mb-0" style={{ fontSize: '19px' }}>👁️ Student Profile File</h3>
                            <button className="btn-close-custom" onClick={() => setShowViewModal(false)}>✕</button>
                        </div>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <div className="small text-muted">STUDENT ID</div>
                                <div className="fw-bold text-white mt-1">#S{String(viewingStudent.studentId).padStart(4, '0')}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="small text-muted">STUDENT NAME</div>
                                <div className="fw-bold text-white mt-1">{viewingStudent.name}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="small text-muted">CLASS / GRADE</div>
                                <span className="chip mt-1" style={{ display: 'inline-block', margin: 0 }}>{viewingStudent.class}</span>
                            </div>
                            <div className="col-md-6">
                                <div className="small text-muted">PARENT PHONE CONTACT</div>
                                <div className="text-white mt-1">{viewingStudent.parentPhone}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="small text-muted">ASSIGNED FLEET BUS</div>
                                <div className="fw-bold text-warning mt-1">{getBusNumber(viewingStudent.busId)}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="small text-muted">ASSIGNED TRIP ROUTE</div>
                                <div className="fw-bold text-white mt-1">{getRouteName(viewingStudent.busId)}</div>
                            </div>
                            <div className="col-12">
                                <div className="small text-muted">📍 ASSIGNED BOARDING STOP</div>
                                <div className="fw-bold text-info mt-1" style={{ fontSize: '16px' }}>
                                    {viewingStudent.boardingStop ? `📍 ${viewingStudent.boardingStop}` : "Unassigned Stop"}
                                </div>
                            </div>
                             {viewingStudent.dropStop && (
                                <div className="col-12">
                                    <div className="small text-muted">🏫 ASSIGNED DROP STOP</div>
                                    <div className="text-muted mt-1">{viewingStudent.dropStop}</div>
                                </div>
                            )}
                            <div className="col-md-6">
                                <div className="small text-muted">🌅 MORNING PICKUP TIME</div>
                                <div className="fw-bold text-warning mt-1">{viewingStudent.morningPickupTime || "Not Scheduled"}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="small text-muted">🌆 EVENING DROP TIME</div>
                                <div className="fw-bold text-success mt-1">{viewingStudent.eveningDropTime || "Not Scheduled"}</div>
                            </div>
                            <div className="col-12">
                                <div className="small text-muted">🔔 TODAY'S NOTIFICATION STATUS</div>
                                <div className="fw-semibold mt-1" style={{ color: '#A855F7' }}>
                                    {(() => {
                                        const today = new Date().toDateString();
                                        const todayNotifs = viewingStudentNotifications.filter(n => new Date(n.createdDate).toDateString() === today);
                                        return todayNotifs.length > 0 
                                            ? todayNotifs.map(n => `${n.title} (${n.time || new Date(n.createdDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`).join(" | ")
                                            : "No notifications triggered today";
                                    })()}
                                </div>
                            </div>
                        </div>
                        <div className="d-flex justify-content-end mt-4">
                            <button className="btn-custom btn-custom-primary me-2" onClick={() => { setShowViewModal(false); handleOpenQRModal(viewingStudent); }}>Generate QR Code</button>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowViewModal(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 3: STUDENT QR CODE PREVIEW MODAL */}
            {showQRModal && qrStudent && (
                <div className="modal-backdrop-custom">
                    <div className="modal-content-custom animate-zoom-in" style={{ maxWidth: '480px' }}>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h3 className="fw-bold text-white mb-0" style={{ fontSize: '18px' }}>📇 Student ID QR Code Details</h3>
                            <button className="btn-close-custom" onClick={() => setShowQRModal(false)}>✕</button>
                        </div>
                        
                        <div className="text-center p-3 mb-4" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <div className="row g-2 text-start mb-3" style={{ fontSize: '13px' }}>
                                <div className="col-6">
                                    <span className="text-muted">Student ID:</span>
                                    <div className="fw-bold text-white">#S{String(qrStudent.studentId).padStart(4, '0')}</div>
                                </div>
                                <div className="col-6">
                                    <span className="text-muted">Student Name:</span>
                                    <div className="fw-bold text-white">{qrStudent.name}</div>
                                </div>
                                <div className="col-6">
                                    <span className="text-muted">Class:</span>
                                    <div className="fw-bold text-white">{qrStudent.class}</div>
                                </div>
                                <div className="col-6">
                                    <span className="text-muted">Bus Number:</span>
                                    <div className="fw-bold text-warning">Bus {getBusNumber(qrStudent.busId)}</div>
                                </div>
                            </div>

                            {/* QR CODE PREVIEW IMAGE */}
                            <div className="my-4 d-flex justify-content-center">
                                {qrImage ? (
                                    <div className="p-3" style={{ background: '#FFFFFF', borderRadius: '14px', display: 'inline-block' }}>
                                        <img src={qrImage} alt="Student QR Code" style={{ width: '180px', height: '180px', display: 'block' }} />
                                    </div>
                                ) : (
                                    <div className="p-4 text-muted w-100" style={{ minHeight: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.2)', borderRadius: '12px', border: '2px dashed rgba(255,255,255,0.1)' }}>
                                        No QR Code generated yet. Click Generate QR to create one.
                                    </div>
                                )}
                            </div>

                            {qrToken && (
                                <div className="mt-2 text-muted" style={{ fontSize: '11px' }}>
                                    Secure Token: <span className="text-white fw-mono">{qrToken}</span>
                                </div>
                            )}
                        </div>

                        {/* Operational Actions */}
                        <div className="d-flex flex-wrap gap-2 justify-content-between">
                            <div className="d-flex gap-2">
                                <button className="btn-custom btn-custom-primary" onClick={handleGenerateQR}>
                                    {qrImage ? "Regenerate QR" : "Generate QR"}
                                </button>
                                <button className="btn-custom btn-custom-secondary" onClick={handleDownloadQR} disabled={!qrImage}>
                                    Download QR
                                </button>
                                <button className="btn-custom btn-custom-secondary" onClick={handlePrintQR} disabled={!qrImage}>
                                    Print QR
                                </button>
                            </div>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowQRModal(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

            {/* BOOTSTRAP VIEW QR CODE MODAL */}
            {showSBMSQRModal && sbmsQrStudent && (
                <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 1050 }} tabIndex="-1">
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content" style={{ background: '#131A2E', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '18px' }}>
                            <div className="modal-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <h5 className="modal-title fw-bold">📇 Student QR Code</h5>
                                <button type="button" className="btn-close btn-close-white" onClick={() => setShowSBMSQRModal(false)} aria-label="Close"></button>
                            </div>
                            <div className="modal-body text-center p-4">
                                <div className="mb-3 text-start" style={{ fontSize: '14px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '10px' }}>
                                    <div className="row g-2">
                                        <div className="col-12 mb-1">
                                            <span className="text-muted">Student Name:</span>
                                            <div className="fw-bold text-white fs-5">{sbmsQrStudent.name}</div>
                                        </div>
                                        <div className="col-6">
                                            <span className="text-muted">Student ID:</span>
                                            <div className="fw-bold text-white">#S{String(sbmsQrStudent.studentId).padStart(4, '0')}</div>
                                        </div>
                                        <div className="col-6">
                                            <span className="text-muted">Class:</span>
                                            <div className="fw-bold text-white">{sbmsQrStudent.class}</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="p-3 my-3 animate-zoom-in" style={{ background: '#FFFFFF', borderRadius: '14px', display: 'inline-block' }}>
                                    {sbmsQrStudent.qrCodeImage ? (
                                        <img src={sbmsQrStudent.qrCodeImage} alt="QR Code" style={{ width: '200px', height: '200px', display: 'block' }} />
                                    ) : (
                                        <div className="text-dark py-5" style={{ width: '200px' }}>No QR Code</div>
                                    )}
                                </div>
                                {sbmsQrStudent.qrCodeValue && (
                                    <div className="text-muted small mt-2" style={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                                        {sbmsQrStudent.qrCodeValue}
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowSBMSQRModal(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none' }}>Close</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Students;