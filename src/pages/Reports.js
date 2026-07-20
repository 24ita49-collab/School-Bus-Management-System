import { useEffect, useState } from "react";
import api from "../services/api";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

function Reports() {
    // Master data lists
    const [students, setStudents] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [buses, setBuses] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [stopsConfigs, setStopsConfigs] = useState([]);
    
    // Rating & Performance states
    const [driverPerformances, setDriverPerformances] = useState([]);
    const [driverReviews, setDriverReviews] = useState([]);
    const [selectedPerformanceStatus, setSelectedPerformanceStatus] = useState("All");
    const [selectedDriverReviews, setSelectedDriverReviews] = useState(null);
    const [selectedDriverDetails, setSelectedDriverDetails] = useState(null);
    const [showFeedbackModal, setShowFeedbackModal] = useState(false);

    // Active Category State: "students" | "drivers" | "buses" | "routes" | "performance"
    const [activeTab, setActiveTab] = useState("students");

    // Global Search and Filter states
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedBusFilter, setSelectedBusFilter] = useState("");
    const [selectedRouteFilter, setSelectedRouteFilter] = useState("");

    // Alert toast
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    useEffect(() => {
        loadAllData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const loadAllData = async () => {
        try {
            const [studentsRes, driversRes, busesRes, routesRes, performancesRes, reviewsRes] = await Promise.all([
                api.get("/Students").catch(() => ({ data: [] })),
                api.get("/Drivers").catch(() => ({ data: [] })),
                api.get("/Buses").catch(() => ({ data: [] })),
                api.get("/Routes").catch(() => ({ data: [] })),
                api.get("/DriverReview/performances").catch(() => ({ data: [] })),
                api.get("/DriverReview/reviews").catch(() => ({ data: [] }))
            ]);

            setStudents(studentsRes.data);
            setDrivers(driversRes.data);
            setBuses(busesRes.data);
            setRoutes(routesRes.data);
            setDriverPerformances(performancesRes.data);
            setDriverReviews(reviewsRes.data);

            const storedConfigs = localStorage.getItem("bus_stops_configurations");
            if (storedConfigs) {
                setStopsConfigs(JSON.parse(storedConfigs));
            }
        } catch (error) {
            console.error("Error loading reports registry:", error);
            showToast("Failed to compile master databases", "danger");
        }
    };

    const resolveRouteName = (routeId) => {
        const found = routes.find(r => r.routeId === routeId);
        return found ? found.routeName : "Unassigned";
    };

    const resolveDriverName = (driverId) => {
        const found = drivers.find(d => d.driverId === driverId);
        return found ? found.name : "Unassigned";
    };

    const countStopsForRoute = (routeId) => {
        const config = stopsConfigs.find(c => c.routeId.toString() === routeId.toString());
        return config ? 6 : 2; 
    };

    // Filter Logic per active category tab
    const getFilteredData = () => {
        const query = searchQuery.toLowerCase();
        
        switch (activeTab) {
            case "students":
                return students.map(s => {
                    const bus = buses.find(b => b.busId === s.busId);
                    return {
                        studentId: `#S${String(s.studentId).padStart(4, '0')}`,
                        name: s.name || "",
                        class: s.class || "",
                        parentPhone: s.parentPhone || "",
                        busNumber: bus ? bus.busNumber : "Unassigned",
                        routeName: bus ? resolveRouteName(bus.routeId) : "Unassigned",
                        boardingStop: s.boardingStop || "Unassigned Stop",
                        status: s.busId ? "Assigned" : "Unassigned",
                        busId: s.busId ? s.busId.toString() : "",
                        routeId: bus ? bus.routeId.toString() : ""
                    };
                }).filter(item => {
                    const matchesSearch = item.name.toLowerCase().includes(query) || item.studentId.toLowerCase().includes(query);
                    const matchesBus = selectedBusFilter === "" || item.busId === selectedBusFilter;
                    const matchesRoute = selectedRouteFilter === "" || item.routeId === selectedRouteFilter;
                    return matchesSearch && matchesBus && matchesRoute;
                });

            case "drivers":
                return drivers.map(d => {
                    const bus = buses.find(b => b.driverId === d.driverId);
                    return {
                        driverId: `#D${String(d.driverId).padStart(4, '0')}`,
                        name: d.name || "",
                        phone: d.phone || "",
                        licenseNumber: d.licenseNumber || "",
                        busNumber: bus ? bus.busNumber : "Unassigned",
                        routeName: bus ? resolveRouteName(bus.routeId) : "Unassigned",
                        status: d.status || "Active",
                        busId: bus ? bus.busId.toString() : "",
                        routeId: bus ? bus.routeId.toString() : ""
                    };
                }).filter(item => {
                    const matchesSearch = item.name.toLowerCase().includes(query) || item.driverId.toLowerCase().includes(query);
                    const matchesBus = selectedBusFilter === "" || item.busId === selectedBusFilter;
                    const matchesRoute = selectedRouteFilter === "" || item.routeId === selectedRouteFilter;
                    return matchesSearch && matchesBus && matchesRoute;
                });

            case "buses":
                return buses.map(b => {
                    return {
                        busId: `#B${String(b.busId).padStart(4, '0')}`,
                        busNumber: b.busNumber || "",
                        capacity: `${b.capacity} Seats`,
                        driverName: resolveDriverName(b.driverId),
                        routeName: resolveRouteName(b.routeId),
                        status: b.status || "Active",
                        busIdVal: b.busId.toString(),
                        driverId: b.driverId ? b.driverId.toString() : "",
                        routeId: b.routeId ? b.routeId.toString() : ""
                    };
                }).filter(item => {
                    const matchesSearch = item.busNumber.toLowerCase().includes(query) || item.driverName.toLowerCase().includes(query);
                    const matchesBus = selectedBusFilter === "" || item.busIdVal === selectedBusFilter;
                    const matchesRoute = selectedRouteFilter === "" || item.routeId === selectedRouteFilter;
                    return matchesSearch && matchesBus && matchesRoute;
                });

            case "routes":
                return routes.map(r => {
                    const assignedBus = buses.find(b => b.routeId === r.routeId);
                    return {
                        routeId: `#R${String(r.routeId).padStart(4, '0')}`,
                        routeName: r.routeName || "",
                        startPoint: r.startPoint || "",
                        endPoint: r.endPoint || "",
                        numStops: `${countStopsForRoute(r.routeId)} Stops`,
                        busNumber: assignedBus ? assignedBus.busNumber : "Unassigned",
                        routeIdVal: r.routeId.toString(),
                        busId: assignedBus ? assignedBus.busId.toString() : ""
                    };
                }).filter(item => {
                    const matchesSearch = item.routeName.toLowerCase().includes(query) || item.startPoint.toLowerCase().includes(query) || item.endPoint.toLowerCase().includes(query);
                    const matchesBus = selectedBusFilter === "" || item.busId === selectedBusFilter;
                    const matchesRoute = selectedRouteFilter === "" || item.routeIdVal === selectedRouteFilter;
                    return matchesSearch && matchesBus && matchesRoute;
                });

            case "performance":
                return driverPerformances.filter(item => {
                    const matchesSearch = item.driverName.toLowerCase().includes(query) || item.busNumber.toLowerCase().includes(query);
                    
                    const matchedBus = buses.find(b => b.busNumber === item.busNumber);
                    const matchesBus = selectedBusFilter === "" || (matchedBus && matchedBus.busId.toString() === selectedBusFilter);
                    const matchesRoute = selectedRouteFilter === "" || (matchedBus && matchedBus.routeId.toString() === selectedRouteFilter);
                    
                    const matchesStatus = selectedPerformanceStatus === "All" || item.status.toLowerCase() === selectedPerformanceStatus.toLowerCase();
                    return matchesSearch && matchesBus && matchesRoute && matchesStatus;
                });

            default:
                return [];
        }
    };

    const currentReportData = getFilteredData();

    // Export Excel configuration metadata
    const handleExportExcel = () => {
        if (currentReportData.length === 0) {
            showToast("No data to export", "warning");
            return;
        }

        let headers = [];
        let fieldKeys = [];
        let sheetName = "";

        if (activeTab === "students") {
            headers = ["Student ID", "Student Name", "Class", "Parent Phone", "Assigned Bus", "Assigned Route", "Assigned Stop", "Status"];
            fieldKeys = ["studentId", "name", "class", "parentPhone", "busNumber", "routeName", "boardingStop", "status"];
            sheetName = "Students Registry Report";
        } else if (activeTab === "drivers") {
            headers = ["Driver ID", "Driver Name", "Phone Number", "License Number", "Assigned Bus", "Assigned Route", "Status"];
            fieldKeys = ["driverId", "name", "phone", "licenseNumber", "busNumber", "routeName", "status"];
            sheetName = "Drivers Registry Report";
        } else if (activeTab === "buses") {
            headers = ["Bus ID", "Bus Number", "Capacity", "Assigned Driver", "Assigned Route", "Current Status"];
            fieldKeys = ["busId", "busNumber", "capacity", "driverName", "routeName", "status"];
            sheetName = "Buses Registry Report";
        } else if (activeTab === "routes") {
            headers = ["Route ID", "Route Name", "Source", "Destination", "Number of Stops", "Assigned Bus"];
            fieldKeys = ["routeId", "routeName", "startPoint", "endPoint", "numStops", "busNumber"];
            sheetName = "Routes Registry Report";
        } else if (activeTab === "performance") {
            headers = ["Driver Name", "Bus Number", "Route Name", "Average Rating", "Performance Score", "Status", "Total Reviews", "Last Review Date"];
            fieldKeys = ["driverName", "busNumber", "routeName", "averageRating", "performanceScore", "status", "totalReviews", "lastReviewDate"];
            sheetName = "Driver Performance Evaluation Report";
        }

        // Build data rows array matching keys
        const rows = currentReportData.map(item => {
            const row = {};
            fieldKeys.forEach((key, idx) => {
                let val = item[key];
                if (key === "lastReviewDate" && val) {
                    val = new Date(val).toLocaleDateString();
                }
                row[headers[idx]] = val !== undefined && val !== null ? val : "N/A";
            });
            return row;
        });

        const worksheet = XLSX.utils.json_to_sheet([]);
        
        // Add metadata header block
        XLSX.utils.sheet_add_aoa(worksheet, [
            ["KARPAGAM INSTITUTE OF TECHNOLOGY - SCHOOL BUS REGISTRY"],
            [sheetName.toUpperCase()],
            [`Generated on: ${new Date().toLocaleString()}`],
            [`Total Records Count: ${currentReportData.length}`],
            [] 
        ], { origin: "A1" });

        // Add json table
        XLSX.utils.sheet_add_json(worksheet, rows, { origin: "A5", skipHeader: false });

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, activeTab.toUpperCase());
        XLSX.writeFile(workbook, `${activeTab}_registry_report.xlsx`);
        showToast("Excel spreadsheet generated successfully");
    };

    // Export PDF configuration metadata
    const handleExportPDF = () => {
        if (currentReportData.length === 0) {
            showToast("No data to export", "warning");
            return;
        }

        let headers = [];
        let fieldKeys = [];
        let reportTitle = "";

        if (activeTab === "students") {
            headers = ["Student ID", "Student Name", "Class", "Parent Phone", "Assigned Bus", "Assigned Route", "Assigned Stop", "Status"];
            fieldKeys = ["studentId", "name", "class", "parentPhone", "busNumber", "routeName", "boardingStop", "status"];
            reportTitle = "Students Registry Audit Report";
        } else if (activeTab === "drivers") {
            headers = ["Driver ID", "Driver Name", "Phone Number", "License Number", "Assigned Bus", "Assigned Route", "Status"];
            fieldKeys = ["driverId", "name", "phone", "licenseNumber", "busNumber", "routeName", "status"];
            reportTitle = "Drivers Registry Audit Report";
        } else if (activeTab === "buses") {
            headers = ["Bus ID", "Bus Number", "Capacity", "Assigned Driver", "Assigned Route", "Current Status"];
            fieldKeys = ["busId", "busNumber", "capacity", "driverName", "routeName", "status"];
            reportTitle = "Buses Registry Audit Report";
        } else if (activeTab === "routes") {
            headers = ["Route ID", "Route Name", "Source", "Destination", "Number of Stops", "Assigned Bus"];
            fieldKeys = ["routeId", "routeName", "startPoint", "endPoint", "numStops", "busNumber"];
            reportTitle = "Routes Registry Audit Report";
        } else if (activeTab === "performance") {
            headers = ["Driver Name", "Bus Number", "Route Name", "Average Rating", "Score", "Status", "Total Reviews", "Last Review"];
            fieldKeys = ["driverName", "busNumber", "routeName", "averageRating", "performanceScore", "status", "totalReviews", "lastReviewDate"];
            reportTitle = "Driver Performance Evaluation Audit Report";
        }

        const doc = new jsPDF("landscape");
        
        // Formatted Document Headers
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(59, 130, 246);
        doc.text("KARPAGAM INSTITUTE OF TECHNOLOGY - SCHOOL BUS REGISTRY", 14, 15);
        
        doc.setFontSize(12);
        doc.setTextColor(100, 116, 139);
        doc.text(reportTitle, 14, 22);
        
        doc.setFontSize(9);
        doc.text(`Generated on: ${new Date().toLocaleString()} | Filtered Total: ${currentReportData.length} records`, 14, 28);

        // Build data cells
        const bodyRows = currentReportData.map(item => 
            fieldKeys.map(key => {
                let val = item[key];
                if (key === "lastReviewDate" && val) {
                    return new Date(val).toLocaleDateString();
                }
                return val !== undefined && val !== null ? String(val) : "N/A";
            })
        );

        doc.autoTable({
            startY: 32,
            head: [headers],
            body: bodyRows,
            theme: "striped",
            headStyles: { fillColor: [19, 26, 46], textColor: [255, 255, 255], fontStyle: "bold" }, 
            styles: { fontSize: 8.5 }
        });

        doc.save(`${activeTab}_registry_report.pdf`);
        showToast("PDF report generated successfully");
    };

    const handlePrint = () => {
        window.print();
    };

    // Open Feedbacks detail popup
    const viewFeedbackForDriver = (driver) => {
        const feedbacks = driverReviews.filter(r => r.driverId === driver.driverId);
        setSelectedDriverDetails(driver);
        setSelectedDriverReviews(feedbacks);
        setShowFeedbackModal(true);
    };

    // Performance tab metrics dynamic calculations
    const totalReviewsCount = driverPerformances.reduce((acc, p) => acc + p.totalReviews, 0);
    const avgRating = driverPerformances.length > 0 
        ? (driverPerformances.reduce((acc, p) => acc + p.averageRating, 0) / driverPerformances.length).toFixed(1)
        : "5.0";
    const goodDriversCount = driverPerformances.filter(p => p.status === "Good").length;
    const avgDriversCount = driverPerformances.filter(p => p.status === "Average").length;
    const riskyDriversCount = driverPerformances.filter(p => p.status === "Risky").length;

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
                        <span>Admin Portal</span> / <span className="breadcrumb-item-active">Reports & Statistics</span>
                    </div>
                    <h2 className="fw-bold text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        📊 System Reports Desk
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Generate data tables, query transport status, and export registries to PDF/Excel files.
                    </p>
                </div>
            </div>

            {/* REPORT SUMMARY CARDS */}
            {activeTab !== "performance" ? (
                <div className="row g-3">
                    <div className="col-md-3 col-6">
                        <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                            <div style={{ fontSize: '32px' }}>👨‍🎓</div>
                            <div>
                                <div className="text-muted small">Total Students</div>
                                <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{students.length}</h3>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3 col-6">
                        <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                            <div style={{ fontSize: '32px' }}>👨‍✈️</div>
                            <div>
                                <div className="text-muted small">Total Drivers</div>
                                <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{drivers.length}</h3>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3 col-6">
                        <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                            <div style={{ fontSize: '32px' }}>🚌</div>
                            <div>
                                <div className="text-muted small">Total Buses</div>
                                <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{buses.length}</h3>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3 col-6">
                        <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                            <div style={{ fontSize: '32px' }}>🛣️</div>
                            <div>
                                <div className="text-muted small">Total Routes</div>
                                <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{routes.length}</h3>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="row g-3">
                    <div className="col-md col-6">
                        <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                            <div style={{ fontSize: '32px' }}>⭐</div>
                            <div>
                                <div className="text-muted small">Average Driver Rating</div>
                                <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>⭐ {avgRating}</h3>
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
                    <div className="col-md col-6">
                        <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                            <div style={{ fontSize: '32px' }}>🚨</div>
                            <div>
                                <div className="text-muted small">Risky Drivers</div>
                                <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{riskyDriversCount}</h3>
                            </div>
                        </div>
                    </div>
                    <div className="col-md col-12">
                        <div className="card-custom text-white d-flex align-items-center gap-3 animate-zoom-in" style={{ background: 'rgba(255,255,255,0.03)', padding: '20px' }}>
                            <div style={{ fontSize: '32px' }}>📝</div>
                            <div>
                                <div className="text-muted small">Total Reviews</div>
                                <h3 className="fw-bold mb-0 mt-1" style={{ fontSize: '24px' }}>{totalReviewsCount} Reviews</h3>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB CATEGORIES PANELS */}
            <div className="row g-2">
                <div className="col">
                    <div 
                        className={`card-custom text-white clickable-card ${activeTab === "students" ? "active-category-card" : ""}`}
                        style={{
                            background: activeTab === "students" ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2))' : 'rgba(255,255,255,0.02)',
                            cursor: 'pointer',
                            padding: '16px'
                        }}
                        onClick={() => { setActiveTab("students"); setSearchQuery(""); }}
                    >
                        <div style={{ fontSize: '24px', marginBottom: '4px' }}>👨‍🎓</div>
                        <h4 className="fw-bold text-white mb-0" style={{ fontSize: '14px' }}>Students</h4>
                    </div>
                </div>
                <div className="col">
                    <div 
                        className={`card-custom text-white clickable-card ${activeTab === "drivers" ? "active-category-card" : ""}`}
                        style={{
                            background: activeTab === "drivers" ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2))' : 'rgba(255,255,255,0.02)',
                            cursor: 'pointer',
                            padding: '16px'
                        }}
                        onClick={() => { setActiveTab("drivers"); setSearchQuery(""); }}
                    >
                        <div style={{ fontSize: '24px', marginBottom: '4px' }}>👨‍✈️</div>
                        <h4 className="fw-bold text-white mb-0" style={{ fontSize: '14px' }}>Drivers</h4>
                    </div>
                </div>
                <div className="col">
                    <div 
                        className={`card-custom text-white clickable-card ${activeTab === "buses" ? "active-category-card" : ""}`}
                        style={{
                            background: activeTab === "buses" ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2))' : 'rgba(255,255,255,0.02)',
                            cursor: 'pointer',
                            padding: '16px'
                        }}
                        onClick={() => { setActiveTab("buses"); setSearchQuery(""); }}
                    >
                        <div style={{ fontSize: '24px', marginBottom: '4px' }}>🚌</div>
                        <h4 className="fw-bold text-white mb-0" style={{ fontSize: '14px' }}>Buses</h4>
                    </div>
                </div>
                <div className="col">
                    <div 
                        className={`card-custom text-white clickable-card ${activeTab === "routes" ? "active-category-card" : ""}`}
                        style={{
                            background: activeTab === "routes" ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2))' : 'rgba(255,255,255,0.02)',
                            cursor: 'pointer',
                            padding: '16px'
                        }}
                        onClick={() => { setActiveTab("routes"); setSearchQuery(""); }}
                    >
                        <div style={{ fontSize: '24px', marginBottom: '4px' }}>🛣️</div>
                        <h4 className="fw-bold text-white mb-0" style={{ fontSize: '14px' }}>Routes</h4>
                    </div>
                </div>
                <div className="col">
                    <div 
                        className={`card-custom text-white clickable-card ${activeTab === "performance" ? "active-category-card" : ""}`}
                        style={{
                            background: activeTab === "performance" ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2))' : 'rgba(255,255,255,0.02)',
                            cursor: 'pointer',
                            padding: '16px'
                        }}
                        onClick={() => { setActiveTab("performance"); setSearchQuery(""); }}
                    >
                        <div style={{ fontSize: '24px', marginBottom: '4px' }}>⭐</div>
                        <h4 className="fw-bold text-white mb-0" style={{ fontSize: '14px' }}>Driver Ratings</h4>
                    </div>
                </div>
            </div>

            {/* MASTER FILTERS AND SEARCH PANEL */}
            <div className="card-custom">
                <div className="row g-3 align-items-center">
                    <div className="col-md-4">
                        <label className="form-label-custom">🔍 Search Records</label>
                        <input 
                            type="text" 
                            className="form-control-custom" 
                            placeholder={
                                activeTab === "students" ? "Search student name or ID..." :
                                activeTab === "drivers" ? "Search driver name or ID..." :
                                activeTab === "buses" ? "Search bus number..." : 
                                activeTab === "performance" ? "Search driver name or bus number..." : "Search route name..."
                            }
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="col-md-3 col-6">
                        <label className="form-label-custom">Filter by Bus</label>
                        <select className="form-control-custom" value={selectedBusFilter} onChange={(e) => setSelectedBusFilter(e.target.value)}>
                            <option value="">All Buses</option>
                            {buses.map(b => (
                                <option key={b.busId} value={b.busId.toString()}>Bus {b.busNumber}</option>
                            ))}
                        </select>
                    </div>

                    {activeTab !== "performance" ? (
                        <div className="col-md-3 col-6">
                            <label className="form-label-custom">Filter by Route</label>
                            <select className="form-control-custom" value={selectedRouteFilter} onChange={(e) => setSelectedRouteFilter(e.target.value)}>
                                <option value="">All Routes</option>
                                {routes.map(r => (
                                    <option key={r.routeId} value={r.routeId.toString()}>Route: {r.routeName}</option>
                                ))}
                            </select>
                        </div>
                    ) : (
                        <div className="col-md-3 col-6">
                            <label className="form-label-custom">Performance Status</label>
                            <select className="form-control-custom" value={selectedPerformanceStatus} onChange={(e) => setSelectedPerformanceStatus(e.target.value)}>
                                <option value="All">All Statuses</option>
                                <option value="Good">Good (90-100)</option>
                                <option value="Average">Average (70-89)</option>
                                <option value="Risky">Risky (Below 70)</option>
                            </select>
                        </div>
                    )}

                    <div className="col-md-2 text-end mt-4">
                        <div className="d-flex justify-content-end gap-2">
                            <button className="btn-custom reports-btn-excel" onClick={handleExportExcel} title="Export current view to Excel">
                                📊 Excel
                            </button>
                            <button className="btn-custom reports-btn-pdf" onClick={handleExportPDF} title="Export current view to PDF">
                                📄 PDF
                            </button>
                            <button className="btn-custom btn-custom-secondary" style={{ background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)', border: 'none' }} onClick={handlePrint} title="Print current view">
                                🖨️ Print
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* INTERACTIVE DATA TABLE DESK */}
            <div className="card-custom">
                <div className="table-responsive-custom reports-table-container">
                    
                    {/* STUDENTS REPORT TABLE VIEW */}
                    {activeTab === "students" && (
                        <table className="table-custom reports-table">
                            <thead>
                                <tr>
                                    <th>Student ID</th>
                                    <th>Student Name</th>
                                    <th>Class</th>
                                    <th>Parent Phone</th>
                                    <th>Assigned Bus</th>
                                    <th>Assigned Route</th>
                                    <th>Assigned Boarding Stop</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentReportData.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="text-center py-5 text-muted">No student registry records found.</td>
                                    </tr>
                                ) : (
                                    currentReportData.map(item => (
                                        <tr key={item.studentId}>
                                            <td className="fw-semibold">#S{String(item.studentId).replace(/[^0-9]/g, "").padStart(4, '0')}</td>
                                            <td className="text-white fw-bold">{item.name}</td>
                                            <td><span className="chip" style={{ margin: 0 }}>{item.class}</span></td>
                                            <td>{item.parentPhone}</td>
                                            <td>{item.busNumber}</td>
                                            <td>{item.routeName}</td>
                                            <td style={{ color: '#A855F7' }}>📍 {item.boardingStop}</td>
                                            <td>
                                                <span className={`badge-custom ${item.status === "Assigned" ? "reports-badge-active" : "reports-badge-pending"}`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {/* DRIVERS REPORT TABLE VIEW */}
                    {activeTab === "drivers" && (
                        <table className="table-custom reports-table">
                            <thead>
                                <tr>
                                    <th>Driver ID</th>
                                    <th>Driver Name</th>
                                    <th>Phone Number</th>
                                    <th>License Number</th>
                                    <th>Assigned Bus</th>
                                    <th>Assigned Route</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentReportData.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center py-5 text-muted">No driver registry records found.</td>
                                    </tr>
                                ) : (
                                    currentReportData.map(item => (
                                        <tr key={item.driverId}>
                                            <td className="fw-semibold">#D{String(item.driverId).replace(/[^0-9]/g, "").padStart(4, '0')}</td>
                                            <td className="text-white fw-bold">{item.name}</td>
                                            <td>{item.phone}</td>
                                            <td>{item.licenseNumber}</td>
                                            <td>{item.busNumber}</td>
                                            <td>{item.routeName}</td>
                                            <td>
                                                <span className={`badge-custom ${item.status === "Active" ? "reports-badge-active" : "reports-badge-inactive"}`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {/* BUSES REPORT TABLE VIEW */}
                    {activeTab === "buses" && (
                        <table className="table-custom reports-table">
                            <thead>
                                <tr>
                                    <th>Bus ID</th>
                                    <th>Bus Number</th>
                                    <th>Capacity</th>
                                    <th>Assigned Driver</th>
                                    <th>Assigned Route</th>
                                    <th>Current Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentReportData.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="text-center py-5 text-muted">No bus registry records found.</td>
                                    </tr>
                                ) : (
                                    currentReportData.map(item => (
                                        <tr key={item.busId}>
                                            <td className="fw-semibold">#B{String(item.busId).replace(/[^0-9]/g, "").padStart(4, '0')}</td>
                                            <td className="text-white fw-bold">{item.busNumber}</td>
                                            <td>{item.capacity}</td>
                                            <td>{item.driverName}</td>
                                            <td>{item.routeName}</td>
                                            <td>
                                                <span className={`badge-custom ${item.status === "Active" ? "reports-badge-active" : "reports-badge-inactive"}`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {/* ROUTES REPORT TABLE VIEW */}
                    {activeTab === "routes" && (
                        <table className="table-custom reports-table">
                            <thead>
                                <tr>
                                    <th>Route ID</th>
                                    <th>Route Name</th>
                                    <th>Source</th>
                                    <th>Destination</th>
                                    <th>Number of Stops</th>
                                    <th>Assigned Bus</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentReportData.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="text-center py-5 text-muted">No route registry records found.</td>
                                    </tr>
                                ) : (
                                    currentReportData.map(item => (
                                        <tr key={item.routeId}>
                                            <td className="fw-semibold">#R{String(item.routeId).replace(/[^0-9]/g, "").padStart(4, '0')}</td>
                                            <td className="text-white fw-bold">{item.routeName}</td>
                                            <td style={{ color: '#A855F7' }}>{item.startPoint}</td>
                                            <td style={{ color: '#10B981' }}>{item.endPoint}</td>
                                            <td><span className="chip" style={{ margin: 0 }}>{item.numStops}</span></td>
                                            <td>{item.busNumber}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {/* DRIVER RATING & PERFORMANCE TABLE VIEW */}
                    {activeTab === "performance" && (
                        <table className="table-custom reports-table animate-fade-in">
                            <thead>
                                <tr>
                                    <th>Driver Name</th>
                                    <th>Bus Number</th>
                                    <th>Route Name</th>
                                    <th>Average Rating</th>
                                    <th>Performance Score</th>
                                    <th>Status</th>
                                    <th>Total Reviews</th>
                                    <th>Last Review Date</th>
                                    <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentReportData.length === 0 ? (
                                    <tr>
                                        <td colSpan="9" className="text-center py-5 text-muted">No driver performance records found.</td>
                                    </tr>
                                ) : (
                                    currentReportData.map(item => (
                                        <tr key={item.driverId}>
                                            <td className="text-white fw-bold">{item.driverName}</td>
                                            <td className="fw-semibold" style={{ color: '#3B82F6' }}>{item.busNumber}</td>
                                            <td>{item.routeName}</td>
                                            <td>
                                                <strong style={{ color: '#F59E0B' }}>⭐ {item.averageRating.toFixed(1)}</strong>
                                            </td>
                                            <td>
                                                <span className="fw-bold text-white">{item.performanceScore} / 100</span>
                                            </td>
                                            <td>
                                                <span className={`badge-custom ${
                                                    item.status === "Good" ? "reports-badge-active" :
                                                    item.status === "Average" ? "reports-badge-pending" : "badge-danger"
                                                }`} style={{ margin: 0 }}>
                                                    {item.status === "Good" ? "🟢 Good Driver" :
                                                     item.status === "Average" ? "🟡 Average Driver" : "🔴 Risky Driver"}
                                                </span>
                                            </td>
                                            <td>{item.totalReviews} reviews</td>
                                            <td style={{ fontSize: '12px' }}>
                                                {item.lastReviewDate ? new Date(item.lastReviewDate).toLocaleDateString() : "N/A"}
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <button 
                                                    className="action-btn-custom action-btn-info" 
                                                    onClick={() => viewFeedbackForDriver(item)}
                                                    style={{ padding: '6px 12px', fontSize: '12px' }}
                                                >
                                                    💬 View Feedback
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                </div>
            </div>

            {/* VIEW FEEDBACKS POPUP DIALOG */}
            {showFeedbackModal && selectedDriverDetails && selectedDriverReviews && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom" style={{ maxWidth: '600px' }}>
                        <div className="modal-header-custom">
                            <h4 className="fw-bold mb-0 text-white">
                                💬 Driver Review Feedback Logs
                            </h4>
                            <button className="close-btn-custom" onClick={() => setShowFeedbackModal(false)}>✕</button>
                        </div>
                        <div className="modal-body-custom" style={{ maxHeight: '450px', overflowY: 'auto' }}>
                            <div className="driver-card-custom mb-3" style={{ background: 'rgba(255,255,255,0.02)' }}>
                                <strong className="text-white" style={{ fontSize: '16px' }}>{selectedDriverDetails.driverName}</strong>
                                <div style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '4px' }}>
                                    Bus Fleet: <span className="text-white fw-bold">{selectedDriverDetails.busNumber}</span> | Score: <span className="text-white fw-bold">{selectedDriverDetails.performanceScore}/100</span>
                                </div>
                            </div>

                            <label className="text-muted small mb-2 d-block">Parent Submitted Reviews ({selectedDriverReviews.length})</label>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {selectedDriverReviews.length === 0 ? (
                                    <div className="text-center py-4 text-muted">No ratings filed for this driver yet.</div>
                                ) : (
                                    selectedDriverReviews.map(r => (
                                        <div key={r.reviewId} style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px', padding: '14px' }}>
                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                <div style={{ color: '#F59E0B', fontSize: '14px' }}>
                                                    {[1,2,3,4,5].map(star => (
                                                        <span key={star} style={{ color: star <= Math.round(r.overallRating) ? '#F59E0B' : '#475569' }}>★</span>
                                                    ))}
                                                    <span className="ms-1 fw-bold" style={{ fontSize: '12px', color: '#CBD5E1' }}>({r.overallRating.toFixed(1)})</span>
                                                </div>
                                                <span style={{ fontSize: '11px', color: '#94A3B8' }}>{new Date(r.reviewDate).toLocaleDateString()}</span>
                                            </div>

                                            {/* Sub-category rating breakdowns */}
                                            <div className="d-flex flex-wrap gap-2 mb-2" style={{ fontSize: '10.5px' }}>
                                                <span className="chip" style={{ margin: 0, padding: '1px 6px' }}>Safety: {r.drivingSafetyRating}/5</span>
                                                <span className="chip" style={{ margin: 0, padding: '1px 6px' }}>Speed: {r.drivingSpeedRating}/5</span>
                                                <span className="chip" style={{ margin: 0, padding: '1px 6px' }}>Behaviour: {r.behaviourRating}/5</span>
                                                <span className="chip" style={{ margin: 0, padding: '1px 6px' }}>Punctual: {r.punctualityRating}/5</span>
                                                <span className="chip" style={{ margin: 0, padding: '1px 6px' }}>Cleanliness: {r.cleanlinessRating}/5</span>
                                            </div>

                                            {r.feedback ? (
                                                <p className="text-white mb-0" style={{ fontSize: '13.5px', fontStyle: 'italic', lineHeight: '1.4' }}>
                                                    "{r.feedback}"
                                                </p>
                                            ) : (
                                                <span className="text-muted small" style={{ fontStyle: 'italic' }}>No additional feedback provided.</span>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowFeedbackModal(false)}>
                                Close Feedback
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Reports;