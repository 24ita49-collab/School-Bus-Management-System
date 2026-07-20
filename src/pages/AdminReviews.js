import { useEffect, useState } from "react";
import api from "../services/api";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

function AdminReviews() {
    // States
    const [reviews, setReviews] = useState([]);
    const [performances, setPerformances] = useState([]);
    
    // Auxiliary lists to resolve names
    const [students, setStudents] = useState([]);
    const [parents, setParents] = useState([]);
    
    const [loading, setLoading] = useState(true);
    const [activeSubTab, setActiveSubTab] = useState("reviews"); // "reviews" | "performance"

    // Search and filters
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("All");
    const [selectedDate, setSelectedDate] = useState("");

    // Modal details
    const [selectedReview, setSelectedReview] = useState(null);
    const [showViewModal, setShowViewModal] = useState(false);

    // Toast alert states
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadData = async () => {
        setLoading(true);
        try {
            const [reviewsRes, performancesRes, studentsRes, parentsRes] = await Promise.all([
                api.get("/DriverReview/reviews").catch(() => ({ data: [] })),
                api.get("/DriverReview/performances").catch(() => ({ data: [] })),
                api.get("/Students").catch(() => ({ data: [] })),
                api.get("/Parents").catch(() => ({ data: [] }))
            ]);

            setReviews(reviewsRes.data);
            setPerformances(performancesRes.data);
            setStudents(studentsRes.data);
            setParents(parentsRes.data);
        } catch (error) {
            console.error("Error loading reviews management:", error);
            showToast("Failed to load review databases", "danger");
        } finally {
            setLoading(false);
        }
    };

    // Helper: Resolve student name
    const getStudentName = (studentId) => {
        const found = students.find(s => s.studentId === studentId);
        return found ? found.name : `Student #${studentId}`;
    };

    // Helper: Resolve parent name
    const getParentName = (parentId) => {
        const found = parents.find(p => p.parentId === parentId || p.parentStudentId === parentId);
        return found ? found.name : `Parent #${parentId}`;
    };

    // Deletion
    const handleDeleteReview = async (reviewId) => {
        const confirmDelete = window.confirm("Are you sure you want to delete this parent review?");
        if (!confirmDelete) return;

        try {
            await api.delete(`/DriverReview/${reviewId}`);
            showToast("Review deleted successfully.", "warning");
            loadData();
        } catch (error) {
            console.error("Failed to delete review:", error);
            showToast("Failed to delete review", "danger");
        }
    };

    // Computations for Summary Cards
    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
        ? (reviews.reduce((acc, r) => acc + r.overallRating, 0) / totalReviews).toFixed(1)
        : "5.0";

    const goodDriversCount = performances.filter(p => p.status === "Good").length;
    const avgDriversCount = performances.filter(p => p.status === "Average").length;
    const riskyDriversCount = performances.filter(p => p.status === "Risky").length;

    // Filter Parent Reviews List
    const getFilteredReviewsList = () => {
        const query = searchQuery.toLowerCase();
        return reviews.map(r => {
            const matchedPerf = performances.find(p => p.driverId === r.driverId);
            return {
                ...r,
                studentName: getStudentName(r.studentId),
                parentName: getParentName(r.parentId),
                driverName: matchedPerf ? matchedPerf.driverName : `Driver #${r.driverId}`,
                busNumber: matchedPerf ? matchedPerf.busNumber : "N/A",
                routeName: matchedPerf ? matchedPerf.routeName : "N/A",
                status: matchedPerf ? matchedPerf.status : "Good"
            };
        }).filter(r => {
            const matchesSearch = r.driverName.toLowerCase().includes(query) ||
                                  r.studentName.toLowerCase().includes(query) ||
                                  r.parentName.toLowerCase().includes(query) ||
                                  r.busNumber.toLowerCase().includes(query) ||
                                  r.routeName.toLowerCase().includes(query);
            
            const matchesStatus = selectedStatus === "All" || r.status.toLowerCase() === selectedStatus.toLowerCase();
            const matchesDate = selectedDate === "" || new Date(r.reviewDate).toISOString().substring(0, 10) === selectedDate;
            
            return matchesSearch && matchesStatus && matchesDate;
        });
    };

    // Filter Driver Performance List
    const getFilteredPerformanceList = () => {
        const query = searchQuery.toLowerCase();
        return performances.filter(p => {
            const matchesSearch = p.driverName.toLowerCase().includes(query) ||
                                  p.busNumber.toLowerCase().includes(query) ||
                                  p.routeName.toLowerCase().includes(query);
            const matchesStatus = selectedStatus === "All" || p.status.toLowerCase() === selectedStatus.toLowerCase();
            return matchesSearch && matchesStatus;
        });
    };

    const filteredReviews = getFilteredReviewsList();
    const filteredPerformances = getFilteredPerformanceList();

    // Export Excel sheets
    const handleExportExcel = () => {
        if (activeSubTab === "reviews") {
            const rows = filteredReviews.map(r => ({
                "Review ID": `#REV${String(r.reviewId).padStart(4, '0')}`,
                "Student Name": r.studentName,
                "Parent Name": r.parentName,
                "Driver Name": r.driverName,
                "Bus Number": r.busNumber,
                "Route Name": r.routeName,
                "Safety": r.drivingSafetyRating,
                "Speed": r.drivingSpeedRating,
                "Behaviour": r.behaviourRating,
                "Punctuality": r.punctualityRating,
                "Cleanliness": r.cleanlinessRating,
                "Overall Rating": r.overallRating.toFixed(1),
                "Feedback": r.feedback || "N/A",
                "Review Date": new Date(r.reviewDate).toLocaleDateString()
            }));

            const worksheet = XLSX.utils.json_to_sheet(rows);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Parent Reviews");
            XLSX.writeFile(workbook, "Parent_Driver_Reviews.xlsx");
        } else {
            const rows = filteredPerformances.map(p => ({
                "Driver": p.driverName,
                "Average Rating": `⭐ ${p.averageRating.toFixed(1)}`,
                "Performance Score": p.performanceScore,
                "Status": `${p.status} Driver`,
                "Total Reviews": `${p.totalReviews} Reviews`
            }));

            const worksheet = XLSX.utils.json_to_sheet(rows);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Driver Performances");
            XLSX.writeFile(workbook, "Driver_Performance_Report.xlsx");
        }
        showToast("Excel spreadsheet generated successfully");
    };

    // Export PDF report
    const handleExportPDF = () => {
        const doc = new jsPDF("landscape");
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(139, 92, 246);
        doc.text("KARPAGAM INSTITUTE OF TECHNOLOGY - SCHOOL BUS REGISTRY", 14, 15);
        
        doc.setFontSize(12);
        doc.setTextColor(100, 116, 139);
        
        if (activeSubTab === "reviews") {
            doc.text("Parent Feedback Reviews Registry Report", 14, 22);
            const headers = [["Rev ID", "Student", "Parent", "Driver", "Bus", "Safety", "Speed", "Behaviour", "Punctual", "Clean", "Overall", "Feedback", "Date"]];
            const body = filteredReviews.map(r => [
                `#REV${String(r.reviewId).padStart(4, '0')}`,
                r.studentName,
                r.parentName,
                r.driverName,
                r.busNumber,
                r.drivingSafetyRating,
                r.drivingSpeedRating,
                r.behaviourRating,
                r.punctualityRating,
                r.cleanlinessRating,
                r.overallRating.toFixed(1),
                r.feedback || "N/A",
                new Date(r.reviewDate).toLocaleDateString()
            ]);
            doc.autoTable({ startY: 28, head: headers, body: body, theme: "striped", styles: { fontSize: 8 } });
        } else {
            doc.text("Driver Performance Scorecard Audit Report", 14, 22);
            const headers = [["Driver", "Average Rating", "Performance Score", "Status Classification", "Total ReviewsCount"]];
            const body = filteredPerformances.map(p => [
                p.driverName,
                `⭐ ${p.averageRating.toFixed(1)}`,
                `${p.performanceScore} / 100`,
                `${p.status} Driver`,
                `${p.totalReviews} Reviews`
            ]);
            doc.autoTable({ startY: 28, head: headers, body: body, theme: "striped", styles: { fontSize: 9 } });
        }

        doc.save(`${activeSubTab}_registry_report.pdf`);
        showToast("PDF report generated successfully");
    };

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Admin Portal</span> / <span className="breadcrumb-item-active">Loading Reviews...</span>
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
                        <span>Admin Portal</span> / <span className="breadcrumb-item-active">Driver & Parent Reviews</span>
                    </div>
                    <h2 className="fw-bold text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        ⭐ Driver Reviews Management
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Track driver performance scorecards, browse parent rating comments, and manage feedback logs.
                    </p>
                </div>
            </div>

            {/* SUMMARY STAT CARDS */}
            <div className="row g-3">
                <div className="col-md col-6">
                    <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                        <div style={{ fontSize: '32px' }}>⭐</div>
                        <div>
                            <div className="text-muted small">Average Driver Rating</div>
                            <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>⭐ {averageRating}</h3>
                        </div>
                    </div>
                </div>
                <div className="col-md col-6">
                    <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                        <div style={{ fontSize: '32px' }}>📝</div>
                        <div>
                            <div className="text-muted small">Total Reviews</div>
                            <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{totalReviews} Reviews</h3>
                        </div>
                    </div>
                </div>
                <div className="col-md col-6">
                    <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                        <div style={{ fontSize: '32px' }}>✅</div>
                        <div>
                            <div className="text-muted small">Good Drivers</div>
                            <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{goodDriversCount}</h3>
                        </div>
                    </div>
                </div>
                <div className="col-md col-6">
                    <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                        <div style={{ fontSize: '32px' }}>⚠️</div>
                        <div>
                            <div className="text-muted small">Average Drivers</div>
                            <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{avgDriversCount}</h3>
                        </div>
                    </div>
                </div>
                <div className="col-md col-12">
                    <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                        <div style={{ fontSize: '32px' }}>🚨</div>
                        <div>
                            <div className="text-muted small">Risky Drivers</div>
                            <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{riskyDriversCount}</h3>
                        </div>
                    </div>
                </div>
            </div>

            {/* SUB-TABS NAVIGATION CONTROLS */}
            <div className="d-flex gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '10px' }}>
                <button
                    className={`btn-custom ${activeSubTab === "reviews" ? "btn-custom-primary" : "btn-custom-secondary"}`}
                    onClick={() => { setActiveSubTab("reviews"); setSearchQuery(""); }}
                    style={{ padding: '8px 18px', fontSize: '14px' }}
                >
                    📋 Parent Reviews Logs
                </button>
                <button
                    className={`btn-custom ${activeSubTab === "performance" ? "btn-custom-primary" : "btn-custom-secondary"}`}
                    onClick={() => { setActiveSubTab("performance"); setSearchQuery(""); }}
                    style={{ padding: '8px 18px', fontSize: '14px' }}
                >
                    👨‍✈️ Driver Performance Scorecard
                </button>
            </div>

            {/* SEARCH & FILTERS TOOLBAR */}
            <div className="card-custom">
                <div className="row g-3 align-items-center">
                    <div className="col-md-4">
                        <label className="form-label-custom">🔍 Search Review Details</label>
                        <input
                            type="text"
                            className="form-control-custom"
                            placeholder={activeSubTab === "reviews" ? "Search driver, student, parent, bus, route..." : "Search driver name or bus number..."}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="col-md-3 col-6">
                        <label className="form-label-custom">Filter by Performance Status</label>
                        <select className="form-control-custom" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
                            <option value="All">All Statuses</option>
                            <option value="Good">🟢 Good (90-100)</option>
                            <option value="Average">🟡 Average (70-89)</option>
                            <option value="Risky">🔴 Risky (Below 70)</option>
                        </select>
                    </div>

                    {activeSubTab === "reviews" ? (
                        <div className="col-md-3 col-6">
                            <label className="form-label-custom">Filter by Review Date</label>
                            <input
                                type="date"
                                className="form-control-custom"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                style={{ colorScheme: 'dark' }}
                            />
                        </div>
                    ) : (
                        <div className="col-md-3 col-6"></div>
                    )}

                    <div className="col-md-2 text-end mt-4">
                        <div className="d-flex justify-content-end gap-2">
                            <button className="btn-custom reports-btn-excel" onClick={handleExportExcel} title="Export current list to Excel">
                                📊 Excel
                            </button>
                            <button className="btn-custom reports-btn-pdf" onClick={handleExportPDF} title="Export current list to PDF">
                                📄 PDF
                            </button>
                            <button className="btn-custom btn-custom-secondary" style={{ background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)', border: 'none' }} onClick={handlePrint} title="Print current list">
                                🖨️ Print
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* INTERACTIVE DATA TABLE DESK */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    
                    {/* VIEW A: PARENT REVIEWS TABLE */}
                    {activeSubTab === "reviews" && (
                        <table className="table-custom text-white">
                            <thead>
                                <tr>
                                    <th>Review ID</th>
                                    <th>Student Name</th>
                                    <th>Parent Name</th>
                                    <th>Driver Name</th>
                                    <th>Bus Number</th>
                                    <th>Route Name</th>
                                    <th>Safety</th>
                                    <th>Speed</th>
                                    <th>Behaviour</th>
                                    <th>Punctuality</th>
                                    <th>Cleanliness</th>
                                    <th>Overall Rating</th>
                                    <th>Feedback</th>
                                    <th>Review Date</th>
                                    <th>Status</th>
                                    <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredReviews.length === 0 ? (
                                    <tr>
                                        <td colSpan="16" className="text-center py-5 text-muted">No parent feedback reviews found.</td>
                                    </tr>
                                ) : (
                                    filteredReviews.map(r => (
                                        <tr key={r.reviewId}>
                                            <td className="fw-semibold">#REV{String(r.reviewId).padStart(4, '0')}</td>
                                            <td className="text-white fw-bold">{r.studentName}</td>
                                            <td>{r.parentName}</td>
                                            <td className="text-white fw-bold">{r.driverName}</td>
                                            <td style={{ color: '#3B82F6' }}>{r.busNumber}</td>
                                            <td>{r.routeName}</td>
                                            <td>⭐ {r.drivingSafetyRating}/5</td>
                                            <td>⭐ {r.drivingSpeedRating}/5</td>
                                            <td>⭐ {r.behaviourRating}/5</td>
                                            <td>⭐ {r.punctualityRating}/5</td>
                                            <td>⭐ {r.cleanlinessRating}/5</td>
                                            <td style={{ color: '#F59E0B' }}><strong>⭐ {r.overallRating.toFixed(1)}</strong></td>
                                            <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.feedback}>
                                                {r.feedback || <span className="text-muted italic">No comment</span>}
                                            </td>
                                            <td style={{ fontSize: '12px' }}>{new Date(r.reviewDate).toLocaleDateString()}</td>
                                            <td>
                                                <span className={`badge-custom ${
                                                    r.status === "Good" ? "badge-success" :
                                                    r.status === "Average" ? "badge-warning" : "badge-danger"
                                                }`} style={{ margin: 0 }}>
                                                    {r.status}
                                                </span>
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <div className="d-inline-flex gap-2">
                                                    <button
                                                        className="action-btn-custom action-btn-info"
                                                        onClick={() => { setSelectedReview(r); setShowViewModal(true); }}
                                                        title="View Complete Ratings"
                                                    >
                                                        👁️
                                                    </button>
                                                    <button
                                                        className="action-btn-custom action-btn-danger"
                                                        onClick={() => handleDeleteReview(r.reviewId)}
                                                        title="Delete Review"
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
                    )}

                    {/* VIEW B: DRIVER PERFORMANCE TABLE */}
                    {activeSubTab === "performance" && (
                        <table className="table-custom text-white animate-fade-in">
                            <thead>
                                <tr>
                                    <th>Driver Name</th>
                                    <th>Average Rating</th>
                                    <th>Performance Score</th>
                                    <th>Status Classification</th>
                                    <th>Total Reviews</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPerformances.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="text-center py-5 text-muted">No driver performance summaries found.</td>
                                    </tr>
                                ) : (
                                    filteredPerformances.map(p => (
                                        <tr key={p.driverId}>
                                            <td className="text-white fw-bold" style={{ fontSize: '15px' }}>{p.driverName}</td>
                                            <td style={{ color: '#F59E0B' }}><strong>⭐ {p.averageRating.toFixed(1)}</strong></td>
                                            <td>
                                                <span className="fw-bold text-white fs-5">{p.performanceScore} / 100</span>
                                            </td>
                                            <td>
                                                <span className={`badge-custom ${
                                                    p.status === "Good" ? "badge-success" :
                                                    p.status === "Average" ? "badge-warning" : "badge-danger"
                                                }`} style={{ margin: 0, padding: '4px 12px' }}>
                                                    {p.status === "Good" ? "✅ Good Driver" :
                                                     p.status === "Average" ? "⚠️ Average Driver" : "🚨 Risky Driver"}
                                                </span>
                                            </td>
                                            <td>{p.totalReviews} Reviews</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                </div>
            </div>

            {/* DETAILS MODAL DIALOG POPUP */}
            {showViewModal && selectedReview && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom" style={{ maxWidth: '600px' }}>
                        <div className="modal-header-custom">
                            <h4 className="fw-bold mb-0 text-white">
                                👁️ Parent Feedback Details
                            </h4>
                            <button className="close-btn-custom" onClick={() => setShowViewModal(false)}>✕</button>
                        </div>
                        
                        <div className="modal-body-custom">
                            <div className="d-flex flex-column gap-3">
                                {/* Driver Information */}
                                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
                                    <strong className="text-white d-block mb-2" style={{ fontSize: '15px' }}>👨‍✈️ Driver Information</strong>
                                    <div className="d-flex flex-column gap-2 text-muted" style={{ fontSize: '13px' }}>
                                        <div>Driver Name: <span className="text-white fw-bold">{selectedReview.driverName}</span></div>
                                        <div>Vehicle Fleet: <span className="text-white fw-bold">Bus {selectedReview.busNumber}</span></div>
                                        <div>Assigned Route: <span className="text-white fw-bold">{selectedReview.routeName}</span></div>
                                    </div>
                                </div>

                                {/* Student Information */}
                                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
                                    <strong className="text-white d-block mb-2" style={{ fontSize: '15px' }}>👨‍🎓 Student & Parent Information</strong>
                                    <div className="d-flex flex-column gap-2 text-muted" style={{ fontSize: '13px' }}>
                                        <div>Student Name: <span className="text-white fw-bold">{selectedReview.studentName}</span></div>
                                        <div>Parent Name: <span className="text-white fw-bold">{selectedReview.parentName}</span></div>
                                        <div>Trip Review Date: <span className="text-white fw-bold">{new Date(selectedReview.reviewDate).toLocaleString()}</span></div>
                                    </div>
                                </div>

                                {/* Complete Ratings Breakdown */}
                                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
                                    <strong className="text-white d-block mb-2" style={{ fontSize: '15px' }}>⭐ Complete Ratings</strong>
                                    <div className="d-flex flex-column gap-2" style={{ fontSize: '13.5px' }}>
                                        <div className="d-flex justify-content-between">
                                            <span className="text-muted">Driving Safety (40% Weight):</span>
                                            <strong style={{ color: '#F59E0B' }}>⭐ {selectedReview.drivingSafetyRating}/5</strong>
                                        </div>
                                        <div className="d-flex justify-content-between">
                                            <span className="text-muted">Driving Speed (20% Weight):</span>
                                            <strong style={{ color: '#F59E0B' }}>⭐ {selectedReview.drivingSpeedRating}/5</strong>
                                        </div>
                                        <div className="d-flex justify-content-between">
                                            <span className="text-muted">Behaviour (20% Weight):</span>
                                            <strong style={{ color: '#F59E0B' }}>⭐ {selectedReview.behaviourRating}/5</strong>
                                        </div>
                                        <div className="d-flex justify-content-between">
                                            <span className="text-muted">Punctuality (10% Weight):</span>
                                            <strong style={{ color: '#F59E0B' }}>⭐ {selectedReview.punctualityRating}/5</strong>
                                        </div>
                                        <div className="d-flex justify-content-between">
                                            <span className="text-muted">Bus Cleanliness (10% Weight):</span>
                                            <strong style={{ color: '#F59E0B' }}>⭐ {selectedReview.cleanlinessRating}/5</strong>
                                        </div>
                                        <div className="d-flex justify-content-between mt-1 pt-1" style={{ borderTop: '1px dashed rgba(255,255,255,0.1)' }}>
                                            <strong className="text-white">Overall Star Rating:</strong>
                                            <strong style={{ color: '#F59E0B', fontSize: '16px' }}>⭐ {selectedReview.overallRating.toFixed(1)}</strong>
                                        </div>
                                    </div>
                                </div>

                                {/* Optional Feedback Text Area */}
                                <div>
                                    <strong className="text-white d-block mb-2" style={{ fontSize: '15px' }}>💬 Parent Comments & Feedback</strong>
                                    <p className="text-white mb-0" style={{ fontSize: '14px', lineHeight: '1.5', fontStyle: 'italic', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        "{selectedReview.feedback || "No additional comments provided."}"
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowViewModal(false)}>
                                Close details
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default AdminReviews;
