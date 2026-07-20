import { useEffect, useState } from "react";
import api from "../services/api";

function Attendance() {
    const [buses, setBuses] = useState([]);
    const [students, setStudents] = useState([]);
    const [attendanceList, setAttendanceList] = useState([]);
    
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedBusId, setSelectedBusId] = useState("");
    const [filteredStudents, setFilteredStudents] = useState([]);
    
    // Local attendance state for current view
    // key: studentId, value: { attendanceId, boardingStatus, dropStatus, exists }
    const [localAttendanceMap, setLocalAttendanceMap] = useState({});
    
    // Toast notification states
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadInitialData();
    }, []);

    useEffect(() => {
        if (selectedBusId) {
            const list = students.filter(s => s.busId.toString() === selectedBusId);
            setFilteredStudents(list);
            mapExistingAttendance(list, selectedDate, attendanceList);
        } else {
            setFilteredStudents([]);
            setLocalAttendanceMap({});
        }
    }, [selectedBusId, selectedDate, students, attendanceList]);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadInitialData = async () => {
        try {
            const [busRes, studentRes, attendanceRes] = await Promise.all([
                api.get("/Buses"),
                api.get("/Students"),
                api.get("/Attendance")
            ]);
            setBuses(busRes.data);
            setStudents(studentRes.data);
            setAttendanceList(attendanceRes.data);
            
            if (busRes.data.length > 0) {
                setSelectedBusId(busRes.data[0].busId.toString());
            }
        } catch (error) {
            console.error("Error loading attendance metadata:", error);
            showToast("Failed to retrieve system records", "danger");
        }
    };

    const mapExistingAttendance = (studentList, dateStr, fullAttendance) => {
        const newMap = {};
        
        studentList.forEach(student => {
            // Find if there is an attendance record matching studentId and date
            const existingRecord = fullAttendance.find(att => {
                const attDate = att.date.split("T")[0];
                return att.studentId === student.studentId && attDate === dateStr;
            });

            if (existingRecord) {
                newMap[student.studentId] = {
                    attendanceId: existingRecord.attendanceId,
                    boardingStatus: existingRecord.boardingStatus || "Absent",
                    dropStatus: existingRecord.dropStatus || "Absent",
                    exists: true
                };
            } else {
                newMap[student.studentId] = {
                    attendanceId: 0,
                    boardingStatus: "Absent",
                    dropStatus: "Absent",
                    exists: false
                };
            }
        });
        
        setLocalAttendanceMap(newMap);
    };

    const handleToggleStatus = (studentId, type) => {
        const current = localAttendanceMap[studentId] || { boardingStatus: "Absent", dropStatus: "Absent", exists: false, attendanceId: 0 };
        const oldVal = current[type];
        const newVal = oldVal === "Present" ? "Absent" : "Present";
        
        setLocalAttendanceMap({
            ...localAttendanceMap,
            [studentId]: {
                ...current,
                [type]: newVal
            }
        });
    };

    const saveAttendance = async () => {
        setSaving(true);
        try {
            const promises = Object.keys(localAttendanceMap).map(async (studentIdStr) => {
                const studentId = parseInt(studentIdStr);
                const record = localAttendanceMap[studentId];
                
                const payload = {
                    attendanceId: record.attendanceId,
                    studentId: studentId,
                    date: new Date(selectedDate),
                    boardingStatus: record.boardingStatus,
                    dropStatus: record.dropStatus
                };

                if (record.exists) {
                    // Update existing
                    return api.put(`/Attendance/${record.attendanceId}`, payload);
                } else {
                    // Create new
                    return api.post("/Attendance", payload);
                }
            });

            await Promise.all(promises);
            showToast("Attendance sheet saved successfully");
            
            // Reload attendance records list to refresh internal states
            const attendanceRes = await api.get("/Attendance");
            setAttendanceList(attendanceRes.data);
        } catch (error) {
            console.error("Error saving attendance sheet:", error);
            showToast("Failed to save attendance logs", "danger");
        } finally {
            setSaving(false);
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

            {/* Breadcrumb & Title */}
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin</span> / <span className="breadcrumb-item-active">Attendance</span>
                    </div>
                    <h2 className="fw-bold text-navy" style={{ color: '#0F172A', fontFamily: 'Poppins, sans-serif' }}>
                        📋 Student Daily Attendance
                    </h2>
                </div>
            </div>

            {/* Filter controls card */}
            <div className="card-custom">
                <div className="row g-3">
                    <div className="col-md-4">
                        <label className="form-label-custom">Select Date</label>
                        <input 
                            type="date" 
                            className="form-control-custom"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                    <div className="col-md-4">
                        <label className="form-label-custom">Select Route/Bus Fleet</label>
                        <select 
                            className="form-control-custom"
                            value={selectedBusId}
                            onChange={(e) => setSelectedBusId(e.target.value)}
                        >
                            <option value="">Choose Bus...</option>
                            {buses.map(b => (
                                <option key={b.busId} value={b.busId.toString()}>Bus {b.busNumber} (Driver ID: {b.driverId})</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-4 d-flex align-items-end justify-content-start justify-content-md-end">
                        {filteredStudents.length > 0 && (
                            <button 
                                className="btn-custom btn-custom-success w-100 w-md-auto" 
                                onClick={saveAttendance}
                                disabled={saving}
                                style={{ height: '45px' }}
                            >
                                {saving ? "Saving Logs..." : "💾 Save Attendance"}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Students Table */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    <table className="table-custom">
                        <thead>
                            <tr>
                                <th>Student ID</th>
                                <th>Student Name</th>
                                <th>Class</th>
                                <th>Parent Phone</th>
                                <th style={{ textAlign: 'center' }}>Boarding Status (Morning)</th>
                                <th style={{ textAlign: 'center' }}>Drop Status (Evening)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {!selectedBusId ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-5 text-muted">
                                        <div className="empty-state-container">
                                            <div className="empty-state-icon">🚌</div>
                                            <div className="empty-state-title">No Bus Selected</div>
                                            <div className="empty-state-desc">Select a bus fleet number from the dropdown to load boarding student details.</div>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredStudents.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-5 text-muted">
                                        <div className="empty-state-container">
                                            <div className="empty-state-icon">👥</div>
                                            <div className="empty-state-title">No Students Assigned</div>
                                            <div className="empty-state-desc">There are no students currently mapped to this bus. Go to the Students registry to map them.</div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredStudents.map((student) => {
                                    const record = localAttendanceMap[student.studentId] || { boardingStatus: "Absent", dropStatus: "Absent" };
                                    const isBoardingPresent = record.boardingStatus === "Present";
                                    const isDropPresent = record.dropStatus === "Present";
                                    
                                    return (
                                        <tr key={student.studentId}>
                                            <td>#{student.studentId}</td>
                                            <td className="fw-semibold text-navy">{student.name}</td>
                                            <td><span className="chip" style={{ margin: 0, padding: '3px 8px', fontSize: '12px' }}>{student.class}</span></td>
                                            <td>{student.parentPhone}</td>
                                            <td style={{ textAlign: 'center' }}>
                                                <div className="d-flex align-items-center justify-content-center gap-3">
                                                    <span className={`fw-semibold small ${isBoardingPresent ? 'text-success' : 'text-danger'}`}>
                                                        {isBoardingPresent ? "Present" : "Absent"}
                                                    </span>
                                                    <label className="switch-custom">
                                                        <input 
                                                            type="checkbox" 
                                                            checked={isBoardingPresent}
                                                            onChange={() => handleToggleStatus(student.studentId, "boardingStatus")}
                                                        />
                                                        <span className="slider-custom"></span>
                                                    </label>
                                                </div>
                                            </td>
                                            <td style={{ textAlign: 'center' }}>
                                                <div className="d-flex align-items-center justify-content-center gap-3">
                                                    <span className={`fw-semibold small ${isDropPresent ? 'text-success' : 'text-danger'}`}>
                                                        {isDropPresent ? "Present" : "Absent"}
                                                    </span>
                                                    <label className="switch-custom">
                                                        <input 
                                                            type="checkbox" 
                                                            checked={isDropPresent}
                                                            onChange={() => handleToggleStatus(student.studentId, "dropStatus")}
                                                        />
                                                        <span className="slider-custom"></span>
                                                    </label>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {filteredStudents.length > 0 && (
                    <div className="d-flex justify-content-end mt-4">
                        <button 
                            className="btn-custom btn-custom-success" 
                            onClick={saveAttendance}
                            disabled={saving}
                            style={{ padding: '10px 24px' }}
                        >
                            {saving ? "Saving Logs..." : "💾 Save Attendance Sheet"}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Attendance;