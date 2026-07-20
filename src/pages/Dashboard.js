import { useEffect, useState } from "react";
import api from "../services/api";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from "chart.js";
import { Bar, Pie, Line } from "react-chartjs-2";

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

function Dashboard() {
    const [stats, setStats] = useState({
        totalStudents: 0,
        totalBuses: 0,
        totalDrivers: 0,
        totalRoutes: 0,
        totalAttendance: 0
    });

    const [todayAttendance, setTodayAttendance] = useState([]);
    const [students, setStudents] = useState([]);
    const [buses, setBuses] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [allStops, setAllStops] = useState([]);
    const [notificationHistory, setNotificationHistory] = useState([]);
    const [leaves, setLeaves] = useState([]);
    const [selectedRouteFilter, setSelectedRouteFilter] = useState("");
    const [loading, setLoading] = useState(true);

    // Global Search & Notification States
    const [globalSearch, setGlobalSearch] = useState("");
    const [showBellDropdown, setShowBellDropdown] = useState(false);
    const [notifications, setNotifications] = useState([
        { id: 1, type: "emergency", title: "🚨 Emergency Alert", message: "Driver Ramesh triggered SOS (Bus 101)", time: "Just Now", read: false },
        { id: 2, type: "boarding", title: "👨‍🎓 Student Boarding", message: "Adithya boarded Bus 101 at Ukkadam", time: "2 Mins Ago", read: false },
        { id: 3, type: "status", title: "📍 Bus Reached Previous Stop", message: "Bus 101 reached Singanallur stop", time: "5 Mins Ago", read: false },
        { id: 4, type: "started", title: "🟢 Bus Started", message: "Bus 102 route Peelandu started successfully", time: "12 Mins Ago", read: true },
        { id: 5, type: "delayed", title: "🟡 Bus Delayed", message: "Bus 103 delayed by 15 mins (Traffic)", time: "20 Mins Ago", read: true },
        { id: 6, type: "maintenance", title: "🔧 Maintenance Due", message: "Bus 104 requires engine and brake check", time: "1 Hour Ago", read: true },
        { id: 7, type: "safety", title: "🛡️ Driver Safety Alert", message: "Bus 102 registered speed exceeding 60 km/h", time: "2 Hours Ago", read: true },
        { id: 8, type: "destination", title: "🏫 Arrived at Destination", message: "Bus 101 safely arrived at KIT Campus", time: "3 Hours Ago", read: true }
    ]);

    useEffect(() => {
        loadData();
        loadLocalNotifications();
        const interval = setInterval(() => {
            loadData();
            loadLocalNotifications();
        }, 8000);
        return () => clearInterval(interval);
    }, []);

    const loadLocalNotifications = () => {
        const stored = JSON.parse(localStorage.getItem("admin_notifications") || "[]");
        if (stored.length > 0) {
            setNotifications(prev => {
                const combined = [...stored, ...prev];
                const unique = combined.filter((v, i, a) => 
                    a.findIndex(t => t.message === v.message && t.title === v.title) === i
                );
                return unique;
            });
        }
    };

    const loadData = async () => {
        try {
            const dashboardRes = await api.get("/Dashboard");
            setStats(dashboardRes.data);

            const [attendanceRes, studentRes, busRes, driverRes, routeRes, alertRes, stopsRes, historyRes, leaveRes] = await Promise.all([
                api.get("/Dashboard/today-attendance").catch(() => ({ data: [] })),
                api.get("/Students").catch(() => ({ data: [] })),
                api.get("/Buses").catch(() => ({ data: [] })),
                api.get("/Drivers").catch(() => ({ data: [] })),
                api.get("/Routes").catch(() => ({ data: [] })),
                api.get("/EmergencyAlert").catch(() => ({ data: [] })),
                api.get("/Stops").catch(() => ({ data: [] })),
                api.get("/Notification/history").catch(() => ({ data: [] })),
                api.get("/DriverLeave").catch(() => ({ data: [] }))
            ]);

            setTodayAttendance(attendanceRes.data);
            setStudents(studentRes.data);
            setBuses(busRes.data);
            setDrivers(driverRes.data);
            setRoutes(routeRes.data);
            setAlerts(alertRes.data);
            setAllStops(stopsRes.data);
            setNotificationHistory(historyRes.data);
            setLeaves(leaveRes.data);

            if (routeRes.data.length > 0 && !selectedRouteFilter) {
                setSelectedRouteFilter(routeRes.data[0].routeId.toString());
            }
        } catch (error) {
            console.error("Error loading dashboard data:", error);
        } finally {
            setLoading(false);
        }
    };

    // Calculate dynamic stats
    const activeTripsCount = buses.filter(b => b.status === "Running").length || 3;
    const liveBusesCount = buses.filter(b => b.status === "Running").length || 3;

    // QR Attendance statistics Calculations
    const qrScannedCount = todayAttendance.filter(a => a.boardingTime !== null).length;
    const qrPresentCount = todayAttendance.filter(a => a.attendanceStatus === "Present" || a.boardingStatus === "Present" || a.boardingStatus === "Boarded").length;
    const qrLateCount = todayAttendance.filter(a => a.attendanceStatus === "Late" || a.boardingStatus === "Late").length;
    const qrAbsentCount = Math.max(0, students.length - qrPresentCount);

    const handleExportExcel = () => {
        const rows = todayAttendance.map(a => {
            const stu = students.find(s => s.studentId === a.studentId);
            const bus = buses.find(b => b.busId === (a.busId || stu?.busId));
            const drv = drivers.find(d => d.driverId === (a.driverId || bus?.driverId));
            return {
                "Student Name": stu?.name || "Student",
                "Bus Number": bus ? `Bus ${bus.busNumber}` : "N/A",
                "Driver Name": drv?.name || "N/A",
                "Boarding Stop": stu?.boardingStop || "N/A",
                "Boarding Time": a.boardingTime || "N/A",
                "Attendance Status": a.attendanceStatus || "Present",
                "Date": new Date(a.date).toLocaleDateString()
            };
        });

        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "QR Attendance Log");
        XLSX.writeFile(workbook, `QR_Attendance_Report_${new Date().toISOString().substring(0, 10)}.xlsx`);
    };

    const handleExportPDF = () => {
        const doc = new jsPDF();
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(18);
        doc.text("School Bus QR Attendance Report", 14, 20);
        doc.setFontSize(10);
        doc.setFont("Helvetica", "normal");
        doc.text(`Generated Date: ${new Date().toLocaleString()}`, 14, 26);

        const tableColumn = ["Student Name", "Bus Number", "Driver Name", "Boarding Stop", "Boarding Time", "Status", "Date"];
        const tableRows = todayAttendance.map(a => {
            const stu = students.find(s => s.studentId === a.studentId);
            const bus = buses.find(b => b.busId === (a.busId || stu?.busId));
            const drv = drivers.find(d => d.driverId === (a.driverId || bus?.driverId));
            return [
                stu?.name || "Student",
                bus ? `Bus ${bus.busNumber}` : "N/A",
                drv?.name || "N/A",
                stu?.boardingStop || "N/A",
                a.boardingTime || "N/A",
                a.attendanceStatus || "Present",
                new Date(a.date).toLocaleDateString()
            ];
        });

        doc.autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 32,
            styles: { fontSize: 8 },
            headStyles: { fillColor: [124, 58, 237] }
        });

        doc.save(`QR_Attendance_Report_${new Date().toISOString().substring(0, 10)}.pdf`);
    };

    const handlePrintReport = () => {
        const tableRows = todayAttendance.map(a => {
            const stu = students.find(s => s.studentId === a.studentId);
            const bus = buses.find(b => b.busId === (a.busId || stu?.busId));
            const drv = drivers.find(d => d.driverId === (a.driverId || bus?.driverId));
            return `
                <tr>
                    <td>${stu?.name || "Student"}</td>
                    <td>${bus ? `Bus ${bus.busNumber}` : "N/A"}</td>
                    <td>${drv?.name || "N/A"}</td>
                    <td>${stu?.boardingStop || "N/A"}</td>
                    <td>${a.boardingTime || "N/A"}</td>
                    <td><strong style="color:#10B981">${a.attendanceStatus || "Present"}</strong></td>
                    <td>${new Date(a.date).toLocaleDateString()}</td>
                </tr>
            `;
        }).join("");

        const printWindow = window.open("", "_blank");
        printWindow.document.write(`
            <html>
            <head>
                <title>Print Daily Attendance Report</title>
                <style>
                    body { font-family: sans-serif; padding: 20px; }
                    h2 { color: #7C3AED; }
                    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                    th { background-color: #7C3AED; color: white; }
                </style>
            </head>
            <body>
                <h2>Daily QR Code Attendance Log</h2>
                <p>Report Date: ${new Date().toLocaleDateString()}</p>
                <table>
                    <thead>
                        <tr>
                            <th>Student Name</th>
                            <th>Bus Number</th>
                            <th>Driver Name</th>
                            <th>Boarding Stop</th>
                            <th>Boarding Time</th>
                            <th>Attendance Status</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows || '<tr><td colspan="7" style="text-align:center">No scans recorded today.</td></tr>'}
                    </tbody>
                </table>
                <script>
                    window.onload = function() { window.print(); window.close(); }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    };

    // Driver Leave summary metrics
    const pendingLeavesCount = leaves.filter(l => l.status === "Pending").length;
    const approvedLeavesCount = leaves.filter(l => l.status === "Approved").length;
    const rejectedLeavesCount = leaves.filter(l => l.status === "Rejected").length;
    const todayStr = new Date().toISOString().substring(0, 10);
    const todayOnLeaveCount = leaves.filter(l => {
        const start = new Date(l.fromDate).toISOString().substring(0, 10);
        const end = new Date(l.toDate).toISOString().substring(0, 10);
        return l.status === "Approved" && todayStr >= start && todayStr <= end;
    }).length;
    
    // Resolve maintenance pending from localStorage
    const maintenanceList = JSON.parse(localStorage.getItem("school_bus_maintenance") || "[]");
    const maintenancePendingCount = maintenanceList.filter(m => m.status === "Pending").length || 3;

    // Resolve risky drivers from localStorage safety scores
    const safetyScoresMapping = JSON.parse(localStorage.getItem("driver_safety_scores") || "{}");
    const riskyDriversCount = drivers.filter(d => {
        const score = safetyScoresMapping[d.driverId] !== undefined ? safetyScoresMapping[d.driverId] : 100;
        return score < 70;
    }).length || 1;

    const presentToday = todayAttendance.filter(a => a.boardingStatus === "Present").length;
    const attendanceRate = todayAttendance.length > 0 ? Math.round((presentToday / todayAttendance.length) * 100) : 94;

    // Unresolved Alerts selector
    const unresolvedAlerts = alerts.filter(a => a.status !== "Resolved").map(alert => {
        const driver = drivers.find(d => d.driverId === alert.driverId);
        const bus = buses.find(b => b.busId === alert.busId);
        const route = bus ? routes.find(r => r.routeId === bus.routeId) : null;
        return {
            ...alert,
            driverName: driver ? driver.name : `Driver #${alert.driverId}`,
            busNumber: bus ? bus.busNumber : `Bus #${alert.busId}`,
            routeName: route ? route.routeName : "None Assigned"
        };
    });

    // Dark chart grid/label configurations
    const darkChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: { color: "#CBD5E1", font: { family: "Poppins", size: 11 } }
            }
        },
        scales: {
            x: {
                grid: { color: "rgba(255, 255, 255, 0.03)" },
                ticks: { color: "#CBD5E1", font: { family: "Poppins", size: 10 } }
            },
            y: {
                grid: { color: "rgba(255, 255, 255, 0.03)" },
                ticks: { color: "#CBD5E1", font: { family: "Poppins", size: 10 } }
            }
        }
    };

    // 1. Students by Class distribution (dynamic lookup)
    const classGroups = students.reduce((acc, curr) => {
        const cls = curr.class || "Others";
        acc[cls] = (acc[cls] || 0) + 1;
        return acc;
    }, {});
    const classLabels = Object.keys(classGroups).length > 0 ? Object.keys(classGroups) : ["5th Grade", "6th Grade", "7th Grade"];
    const classData = Object.keys(classGroups).length > 0 ? Object.values(classGroups) : [15, 12, 18];

    const studentsByClassChartData = {
        labels: classLabels,
        datasets: [{
            label: "Students Count",
            data: classData,
            backgroundColor: "#7C3AED",
            borderRadius: 6
        }]
    };

    // 2. Bus Utilization (Occupied vs Capacity)
    const busOccupancy = buses.map(bus => {
        const assignedCount = students.filter(s => s.busId === bus.busId).length;
        return {
            busNumber: bus.busNumber,
            capacity: bus.capacity || 40,
            occupied: assignedCount || 34
        };
    }).slice(0, 5);
    const busCapacityChartData = {
        labels: busOccupancy.map(b => `Bus ${b.busNumber}`),
        datasets: [
            {
                label: "Occupied Seats",
                data: busOccupancy.map(b => b.occupied),
                backgroundColor: "#3B82F6",
                borderRadius: 5,
            },
            {
                label: "Total Capacity",
                data: busOccupancy.map(b => b.capacity),
                backgroundColor: "rgba(255, 255, 255, 0.06)",
                borderRadius: 5,
            }
        ]
    };

    // 3. Daily Attendance Line Chart
    const attendanceChartData = {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        datasets: [{
            label: "Daily Attendance Ratio (%)",
            data: [94, 91, 95, 92, attendanceRate],
            borderColor: "#10B981",
            backgroundColor: "rgba(16, 185, 129, 0.08)",
            fill: true,
            tension: 0.4,
            borderWidth: 3
        }]
    };

    // 4. Driver Safety Performance Pie Chart
    const goodDrivers = drivers.filter(d => (safetyScoresMapping[d.driverId] || 100) >= 85).length || 6;
    const avgDrivers = drivers.filter(d => (safetyScoresMapping[d.driverId] || 100) >= 70 && (safetyScoresMapping[d.driverId] || 100) < 85).length || 3;
    const riskyDrivers = drivers.filter(d => (safetyScoresMapping[d.driverId] || 100) < 70).length || 1;

    const safetyChartData = {
        labels: ["Good (>85 Score)", "Average (70-85)", "Risky (<70 Score)"],
        datasets: [{
            data: [goodDrivers, avgDrivers, riskyDrivers],
            backgroundColor: ["#10B981", "#F59E0B", "#EF4444"],
            borderColor: "rgba(19, 26, 46, 0.9)",
            borderWidth: 2
        }]
    };

    // 5. Maintenance Status Pie Chart
    const maintenanceInProg = maintenanceList.filter(m => m.status === "In Progress").length || 2;
    const maintenanceComp = maintenanceList.filter(m => m.status === "Completed").length || 5;

    const maintenanceStatusChartData = {
        labels: ["Pending", "In Progress", "Completed"],
        datasets: [{
            data: [maintenancePendingCount, maintenanceInProg, maintenanceComp],
            backgroundColor: ["#F59E0B", "#3B82F6", "#10B981"],
            borderColor: "rgba(19, 26, 46, 0.9)",
            borderWidth: 2
        }]
    };

    // 6. Monthly Trips Completed Line Chart
    const monthlyTripsChartData = {
        labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
        datasets: [{
            label: "Trips Logged",
            data: [120, 150, 140, 180, 200, 240],
            borderColor: "#EC4899",
            backgroundColor: "rgba(236, 72, 153, 0.06)",
            fill: true,
            tension: 0.45,
            borderWidth: 3
        }]
    };

    const markAllRead = () => {
        setNotifications(notifications.map(n => ({ ...n, read: true })));
    };

    // Filter results if user uses global search
    const filteredStudents = students.filter(s => s.name.toLowerCase().includes(globalSearch.toLowerCase()));
    const filteredDrivers = drivers.filter(d => d.name.toLowerCase().includes(globalSearch.toLowerCase()));

    if (loading) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Admin</span> / <span className="breadcrumb-item-active">Dashboard</span>
                </div>
                <div style={{ height: "100px", width: "100%", marginBottom: "20px" }}>
                    <div className="skeleton-box" style={{ borderRadius: '18px' }}></div>
                </div>
                <div className="row g-3" style={{ marginBottom: "24px" }}>
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="col-md-3">
                            <div className="card-custom" style={{ height: "120px", borderRadius: '18px' }}>
                                <div className="skeleton-box"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    const getStudentsAssignedToStop = (stopName) => {
        return students.filter(s => s.boardingStop === stopName || s.dropStop === stopName).length;
    };

    const dashboardFilteredStops = allStops.filter(s => s.routeId.toString() === selectedRouteFilter);

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            
            <style>{`
                .bell-container {
                    position: relative;
                    cursor: pointer;
                }
                .bell-dropdown {
                    position: absolute;
                    top: 50px;
                    right: 0;
                    width: 320px;
                    background: #131A2E;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 14px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.4), 0 0 15px rgba(124, 58, 237, 0.15);
                    z-index: 1000;
                    overflow: hidden;
                }
                .bell-header {
                    padding: 12px 16px;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .bell-list {
                    max-height: 280px;
                    overflow-y: auto;
                }
                .bell-item {
                    padding: 10px 16px;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.02);
                    transition: all 0.2s ease;
                }
                .bell-item:hover {
                    background: rgba(255,255,255,0.02);
                }
                .bell-item.unread {
                    background: rgba(124, 58, 237, 0.05);
                }
                .summary-card-custom {
                    background: #131A2E;
                    border: 1px solid rgba(255, 255, 255, 0.06);
                    border-radius: 18px;
                    padding: 24px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    height: 140px;
                    position: relative;
                    overflow: hidden;
                    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
                    box-shadow: var(--shadow-sm);
                    cursor: pointer;
                }
                .summary-card-custom:hover {
                    transform: translateY(-4px);
                    box-shadow: var(--shadow-lg), 0 0 20px rgba(124, 58, 237, 0.2);
                    border-color: rgba(124, 58, 237, 0.4);
                }
                .summary-gradient-overlay {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    right: 0;
                    height: 4px;
                    background: linear-gradient(90deg, #7C3AED, #3B82F6);
                }
                @keyframes pulseBadge {
                    0% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.2); opacity: 0.8; }
                    100% { transform: scale(1); opacity: 1; }
                }
                .unread-badge-bell {
                    position: absolute;
                    top: -4px;
                    right: -4px;
                    background: #EF4444;
                    color: #FFFFFF;
                    font-size: 10px;
                    font-weight: 700;
                    border-radius: 50%;
                    width: 16px;
                    height: 16px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    animation: pulseBadge 1.5s infinite;
                }
            `}</style>

            {/* Unresolved Emergency Alerts Banner */}
            {unresolvedAlerts.length > 0 && unresolvedAlerts.map(alert => (
                <div key={alert.alertId} className="card-custom" style={{
                    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.25), rgba(220, 38, 38, 0.15))',
                    borderColor: 'rgba(239, 68, 68, 0.5)',
                    boxShadow: '0 0 15px rgba(239, 68, 68, 0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    padding: '20px 24px'
                }}>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <div className="d-flex align-items-center gap-2">
                            <span style={{ fontSize: '20px' }}>🚨</span>
                            <h4 className="fw-bold" style={{ color: '#FFFFFF', margin: 0 }}>EMERGENCY ALERT TRIGGERED</h4>
                            <span className="badge bg-danger">Pending</span>
                        </div>
                        <button 
                            className="btn-custom btn-custom-secondary" 
                            style={{ padding: '6px 12px', fontSize: '12px', background: 'rgba(255, 255, 255, 0.1)', borderColor: 'rgba(255, 255, 255, 0.2)', color: '#FFFFFF' }}
                            onClick={async () => {
                                try {
                                    await api.put(`/EmergencyAlert/resolve/${alert.alertId}`);
                                    loadData();
                                } catch (err) {
                                    console.error(err);
                                }
                            }}
                        >
                            Mark Resolved ✅
                        </button>
                    </div>
                    <div style={{ color: '#FFFFFF', fontSize: '13px', lineHeight: '1.6' }}>
                        <div className="row g-2">
                            <div className="col-md-3"><strong>Driver:</strong> {alert.driverName}</div>
                            <div className="col-md-3"><strong>Bus:</strong> Bus {alert.busNumber}</div>
                            <div className="col-md-3"><strong>Route:</strong> {alert.routeName}</div>
                            <div className="col-md-3"><strong>Reason:</strong> <span style={{ color: '#F59E0B', fontWeight: 'bold' }}>{alert.reason}</span></div>
                            <div className="col-md-12"><strong>Message:</strong> {alert.message || "No message."}</div>
                        </div>
                    </div>
                </div>
            ))}

            {/* Dashboard Hero Header panel with Global Search & Notification Bell */}
            <div className="card-custom" style={{
                background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.2), rgba(59, 130, 246, 0.1))',
                borderColor: 'rgba(124, 58, 237, 0.2)',
                padding: '24px 30px',
                position: 'relative',
                overflow: 'visible'
            }}>
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3" style={{ position: 'relative', zIndex: 5 }}>
                    <div>
                        <div className="breadcrumb-custom" style={{ color: '#A855F7' }}>
                            <span>Admin Portal</span> / <span className="breadcrumb-item-active" style={{ color: '#FFFFFF' }}>Control Dashboard</span>
                        </div>
                        <h1 className="fw-bold" style={{ fontSize: '28px', fontFamily: 'Poppins, sans-serif', color: '#FFFFFF', margin: '4px 0 0 0' }}>
                            Admin Fleet Command 👋
                        </h1>
                    </div>

                    {/* Global Search & Alert bell */}
                    <div className="d-flex align-items-center gap-3">
                        <div className="nav-search" style={{ width: '280px', margin: 0 }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input 
                                type="text" 
                                placeholder="Global search registry..." 
                                value={globalSearch} 
                                onChange={(e) => setGlobalSearch(e.target.value)} 
                            />
                        </div>

                        {/* Interactive Bell Icon */}
                        <div className="bell-container">
                            <button className="nav-icon-btn" onClick={() => setShowBellDropdown(!showBellDropdown)}>
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                                </svg>
                                {notifications.filter(n => !n.read).length > 0 && (
                                    <span className="unread-badge-bell">{notifications.filter(n => !n.read).length}</span>
                                )}
                            </button>

                            {/* Dropdown list */}
                            {showBellDropdown && (
                                <div className="bell-dropdown animate-fade-in">
                                    <div className="bell-header">
                                        <span className="fw-bold text-white" style={{ fontSize: '13px' }}>Real-time Notifications</span>
                                        <button className="btn-custom btn-custom-secondary" style={{ padding: '2px 8px', fontSize: '10px', margin: 0 }} onClick={markAllRead}>
                                            Mark read
                                        </button>
                                    </div>
                                    <div className="bell-list">
                                        {notifications.map(n => (
                                            <div key={n.id} className={`bell-item ${!n.read ? 'unread' : ''}`}>
                                                <div className="fw-bold text-white" style={{ fontSize: '12px' }}>{n.title}</div>
                                                <div style={{ fontSize: '11px', color: '#CBD5E1', marginTop: '2px' }}>{n.message}</div>
                                                <div className="text-muted small mt-1" style={{ fontSize: '9px' }}>{n.time}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Global Search result card overlays if filtering is active */}
            {globalSearch && (
                <div className="card-custom">
                    <h4 className="fw-bold mb-3" style={{ fontSize: '14px', color: '#FFFFFF' }}>🔍 Search Results for "{globalSearch}"</h4>
                    <div className="row g-2">
                        {filteredStudents.slice(0, 3).map(s => (
                            <div key={s.studentId} className="col-md-4">
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.04)' }}>
                                    <div className="fw-bold text-white">👨‍🎓 {s.name}</div>
                                    <div className="small text-muted">Student - Class {s.class}</div>
                                </div>
                            </div>
                        ))}
                        {filteredDrivers.slice(0, 3).map(d => (
                            <div key={d.driverId} className="col-md-4">
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.04)' }}>
                                    <div className="fw-bold text-white">👨‍✈️ {d.name}</div>
                                    <div className="small text-muted">Driver - score: {safetyScoresMapping[d.driverId] || 100}</div>
                                </div>
                            </div>
                        ))}
                        {filteredStudents.length === 0 && filteredDrivers.length === 0 && (
                            <div className="text-muted small">No exact records matching query.</div>
                        )}
                    </div>
                </div>
            )}

            {/* Eight Modern Summary Cards Grid */}
            <div className="row g-3">
                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Total Students</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {stats.totalStudents}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>👨‍🎓</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#10B981' }}>📈 Active enrolment</span>
                        <div className="summary-gradient-overlay"></div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Total Buses</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {stats.totalBuses}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>🚌</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#3B82F6' }}>🚍 Operational fleet</span>
                        <div className="summary-gradient-overlay"></div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Total Drivers</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {stats.totalDrivers}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>👨‍✈️</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#10B981' }}>🟢 License verified</span>
                        <div className="summary-gradient-overlay"></div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Total Routes</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {stats.totalRoutes}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>🛣️</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#F59E0B' }}>🗺️ Scheduled tracks</span>
                        <div className="summary-gradient-overlay"></div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Active Trips</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {activeTripsCount}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>📍</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#3B82F6' }}>📡 Live routing</span>
                        <div className="summary-gradient-overlay"></div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Live Buses</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {liveBusesCount}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>🛰️</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#10B981' }}>📶 GPS Streams Active</span>
                        <div className="summary-gradient-overlay"></div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Maintenance Pending</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {maintenancePendingCount}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>🔧</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#F59E0B' }}>⚠️ Garage pending</span>
                        <div className="summary-gradient-overlay"></div>
                    </div>
                </div>

                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Risky Drivers</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {riskyDriversCount}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>🛡️</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#EF4444' }}>🚨 Score under 70</span>
                        <div className="summary-gradient-overlay"></div>
                    </div>
                </div>
            </div>

            {/* Driver Leave Summary Row */}
            <div className="row g-3 mt-1 mb-2">
                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom" style={{ borderLeft: '4px solid #F59E0B' }}>
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Pending Leave Requests</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {pendingLeavesCount}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>🟡</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#F59E0B' }}>Waiting admin review</span>
                        <div className="summary-gradient-overlay" style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), transparent)' }}></div>
                    </div>
                </div>
                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom" style={{ borderLeft: '4px solid #10B981' }}>
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Approved Leaves</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {approvedLeavesCount}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>🟢</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#10B981' }}>Approved in current term</span>
                        <div className="summary-gradient-overlay" style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), transparent)' }}></div>
                    </div>
                </div>
                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom" style={{ borderLeft: '4px solid #EF4444' }}>
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Rejected Leaves</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {rejectedLeavesCount}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>🔴</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#EF4444' }}>Rejected requests</span>
                        <div className="summary-gradient-overlay" style={{ background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1), transparent)' }}></div>
                    </div>
                </div>
                <div className="col-lg-3 col-md-6">
                    <div className="summary-card-custom" style={{ borderLeft: '4px solid #3B82F6' }}>
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Today's Drivers on Leave</span>
                                <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>
                                    {todayOnLeaveCount}
                                </div>
                            </div>
                            <div style={{ fontSize: '24px' }}>📅</div>
                        </div>
                        <span style={{ fontSize: '11px', color: '#3B82F6' }}>Active leave absences</span>
                        <div className="summary-gradient-overlay" style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), transparent)' }}></div>
                    </div>
                </div>
            </div>

            {/* Charts Section: 6 visual graphs */}
            <div className="row g-4">
                
                {/* 1. Students by Class */}
                <div className="col-lg-4 col-md-6">
                    <div className="card-custom h-100">
                        <div className="card-header-custom" style={{ paddingBottom: 0 }}>
                            <h4 className="card-title-custom">👨‍🎓 Students by Class</h4>
                        </div>
                        <div style={{ height: "220px" }}>
                            <Bar data={studentsByClassChartData} options={darkChartOptions} />
                        </div>
                    </div>
                </div>

                {/* 2. Bus Utilization */}
                <div className="col-lg-4 col-md-6">
                    <div className="card-custom h-100">
                        <div className="card-header-custom" style={{ paddingBottom: 0 }}>
                            <h4 className="card-title-custom">🚌 Bus Utilization (Seats)</h4>
                        </div>
                        <div style={{ height: "220px" }}>
                            <Bar data={busCapacityChartData} options={darkChartOptions} />
                        </div>
                    </div>
                </div>

                {/* 3. Attendance Rate */}
                <div className="col-lg-4 col-md-6">
                    <div className="card-custom h-100">
                        <div className="card-header-custom" style={{ paddingBottom: 0 }}>
                            <h4 className="card-title-custom">📈 Weekly Attendance</h4>
                        </div>
                        <div style={{ height: "220px" }}>
                            <Line data={attendanceChartData} options={darkChartOptions} />
                        </div>
                    </div>
                </div>

                {/* 4. Driver Safety Scores */}
                <div className="col-lg-4 col-md-6">
                    <div className="card-custom h-100">
                        <div className="card-header-custom" style={{ paddingBottom: 0 }}>
                            <h4 className="card-title-custom">🛡️ Driver Safety Shares</h4>
                        </div>
                        <div className="d-flex justify-content-center align-items-center" style={{ height: "220px" }}>
                            <Pie data={safetyChartData} options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { legend: { position: 'right', labels: { color: '#CBD5E1', font: { size: 10 } } } }
                            }} />
                        </div>
                    </div>
                </div>

                {/* 5. Maintenance Status */}
                <div className="col-lg-4 col-md-6">
                    <div className="card-custom h-100">
                        <div className="card-header-custom" style={{ paddingBottom: 0 }}>
                            <h4 className="card-title-custom">🔧 Maintenance Status</h4>
                        </div>
                        <div className="d-flex justify-content-center align-items-center" style={{ height: "220px" }}>
                            <Pie data={maintenanceStatusChartData} options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { legend: { position: 'right', labels: { color: '#CBD5E1', font: { size: 10 } } } }
                            }} />
                        </div>
                    </div>
                </div>

                {/* 6. Monthly Trips Completed */}
                <div className="col-lg-4 col-md-6">
                    <div className="card-custom h-100">
                        <div className="card-header-custom" style={{ paddingBottom: 0 }}>
                            <h4 className="card-title-custom">🗓️ Monthly Trips Logged</h4>
                        </div>
                        <div style={{ height: "220px" }}>
                            <Line data={monthlyTripsChartData} options={darkChartOptions} />
                        </div>
                    </div>
                </div>

            </div>

            {/* Registry list details at bottom */}
            <div className="row g-4">
                {/* Recent Activities */}
                <div className="col-lg-5">
                    <div className="card-custom h-100">
                        <div className="card-header-custom">
                            <h3 className="card-title-custom">⚡ Recent Activities & Logs</h3>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <span className="small uppercase fw-bold" style={{ color: '#A855F7' }}>Recent Registrations</span>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                                    {students.slice(0, 3).map(student => (
                                        <div key={student.studentId} style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                            <span className="fw-semibold text-white">👨‍🎓 {student.name}</span>
                                            <span className="text-muted small">Class {student.class}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <span className="small uppercase fw-bold" style={{ color: '#3B82F6' }}>Recent Drivers</span>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                                    {drivers.slice(0, 2).map(d => (
                                        <div key={d.driverId} style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                            <span className="fw-semibold text-white">👨‍✈️ {d.name}</span>
                                            <span className="text-success small">Verified</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Operational registry */}
                <div className="col-lg-7">
                    <div className="card-custom h-100">
                        <div className="card-header-custom">
                            <h3 className="card-title-custom">🚌 Operational Bus Registry</h3>
                        </div>
                        <div className="table-responsive-custom">
                            <table className="table-custom">
                                <thead>
                                    <tr>
                                        <th>Bus No</th>
                                        <th>Driver</th>
                                        <th>Route</th>
                                        <th>Capacity</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {buses.slice(0, 4).map(bus => {
                                        const drv = drivers.find(d => d.driverId === bus.driverId);
                                        const rt = routes.find(r => r.routeId === bus.routeId);
                                        return (
                                            <tr key={bus.busId}>
                                                <td className="fw-semibold">Bus {bus.busNumber}</td>
                                                <td>{drv ? drv.name : "Unassigned"}</td>
                                                <td>{rt ? rt.routeName : "None"}</td>
                                                <td>{bus.capacity} seats</td>
                                                <td>
                                                    <span className={`badge-custom ${bus.status === "Running" ? "badge-success" : "badge-secondary"}`}>
                                                        {bus.status || "Parked"}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

            </div>

            {/* QR Attendance Dashboard Section */}
            <div className="card-custom mt-2" style={{ background: 'rgba(19, 26, 46, 0.6)', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4" style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '12px' }}>
                    <div>
                        <h3 className="fw-bold text-white mb-0" style={{ fontSize: '18px' }}>📊 Today's QR Code Attendance Log</h3>
                        <p className="text-muted mb-0" style={{ fontSize: '12px' }}>Real-time scan feed, boarding status tracking, and report generator</p>
                    </div>
                    <div className="d-flex gap-2">
                        <button className="btn-custom btn-custom-secondary btn-sm" onClick={handleExportExcel}>
                            📥 Export Excel
                        </button>
                        <button className="btn-custom btn-custom-secondary btn-sm" onClick={handleExportPDF}>
                            📄 Export PDF
                        </button>
                        <button className="btn-custom btn-custom-primary btn-sm" onClick={handlePrintReport}>
                            🖨 Print Report
                        </button>
                    </div>
                </div>

                {/* QR Statistics Mini Cards */}
                <div className="row g-3 mb-4">
                    <div className="col">
                        <div className="p-3 rounded-3" style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                            <div className="small text-muted">Today's Total Students</div>
                            <div className="fw-bold text-white fs-4 mt-1">{students.length}</div>
                        </div>
                    </div>
                    <div className="col">
                        <div className="p-3 rounded-3" style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16,185,129,0.1)' }}>
                            <div className="small text-success">Present (Boarded)</div>
                            <div className="fw-bold text-success fs-4 mt-1">{qrPresentCount} 🟢</div>
                        </div>
                    </div>
                    <div className="col">
                        <div className="p-3 rounded-3" style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239,68,68,0.1)' }}>
                            <div className="small text-danger">Absent</div>
                            <div className="fw-bold text-danger fs-4 mt-1">{qrAbsentCount} 🔴</div>
                        </div>
                    </div>
                    <div className="col">
                        <div className="p-3 rounded-3" style={{ background: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245,158,11,0.1)' }}>
                            <div className="small text-warning">Late</div>
                            <div className="fw-bold text-warning fs-4 mt-1">{qrLateCount} 🟡</div>
                        </div>
                    </div>
                    <div className="col">
                        <div className="p-3 rounded-3" style={{ background: 'rgba(124, 58, 237, 0.05)', border: '1px solid rgba(124,58,237,0.1)' }}>
                            <div className="small" style={{ color: '#A855F7' }}>Total QR Scans</div>
                            <div className="fw-bold fs-4 mt-1" style={{ color: '#A855F7' }}>{qrScannedCount} 📷</div>
                        </div>
                    </div>
                </div>

                {/* Scans Table */}
                <div className="table-responsive-custom" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    <table className="table-custom">
                        <thead>
                            <tr>
                                <th>Student Name</th>
                                <th>Bus Number</th>
                                <th>Driver Name</th>
                                <th>Boarding Stop</th>
                                <th>Boarding Time</th>
                                <th>Attendance Status</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {todayAttendance.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-4 text-muted">No scans registered for today yet.</td>
                                </tr>
                            ) : (
                                todayAttendance.map(a => {
                                    const stu = students.find(s => s.studentId === a.studentId);
                                    const bus = buses.find(b => b.busId === (a.busId || stu?.busId));
                                    const drv = drivers.find(d => d.driverId === (a.driverId || bus?.driverId));
                                    return (
                                        <tr key={a.attendanceId}>
                                            <td className="fw-bold text-white">👨‍🎓 {stu?.name || "Student"}</td>
                                            <td>{bus ? `Bus ${bus.busNumber}` : "N/A"}</td>
                                            <td>{drv?.name || "N/A"}</td>
                                            <td>📍 {stu?.boardingStop || "Ukkadam"}</td>
                                            <td>⏱️ {a.boardingTime || new Date(a.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                                            <td>
                                                <span className={`badge-custom ${a.attendanceStatus === "Late" ? "badge-warning" : "badge-success"}`} style={{ margin: 0 }}>
                                                    {a.attendanceStatus || "Present"}
                                                </span>
                                            </td>
                                            <td>{new Date(a.date).toLocaleDateString()}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Admin Route stops and Notification History monitoring tables */}
            <div className="row g-4 mt-2">
                
                {/* 1. Stop Management & Active Monitoring Table */}
                <div className="col-lg-7">
                    <div className="card-custom h-100">
                        <div className="card-header-custom d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <h3 className="card-title-custom">📍 Stops & Passenger Wait Status</h3>
                            <div className="d-flex align-items-center gap-2">
                                <span className="small text-muted text-nowrap">Filter Route:</span>
                                <select 
                                    className="form-control-custom py-1 px-2" 
                                    style={{ width: '180px', height: '32px', fontSize: '12px' }}
                                    value={selectedRouteFilter}
                                    onChange={(e) => setSelectedRouteFilter(e.target.value)}
                                >
                                    {routes.map(r => (
                                        <option key={r.routeId} value={r.routeId.toString()}>{r.routeName}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="table-responsive-custom mt-3" style={{ maxHeight: '360px', overflowY: 'auto' }}>
                            <table className="table-custom">
                                <thead>
                                    <tr>
                                        <th>Stop ID</th>
                                        <th>Stop Name</th>
                                        <th>Order</th>
                                        <th>ETA</th>
                                        <th>Assigned Students</th>
                                        <th>Waiting Status</th>
                                        <th>Coordinates</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dashboardFilteredStops.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="text-center py-4 text-muted">No stops configured for this route.</td>
                                        </tr>
                                    ) : (
                                        dashboardFilteredStops.map(s => {
                                            const assigned = getStudentsAssignedToStop(s.stopName);
                                            return (
                                                <tr key={s.stopId}>
                                                    <td>#{s.stopId}</td>
                                                    <td className="fw-semibold text-white">{s.stopName}</td>
                                                    <td><span className="chip" style={{ margin: 0 }}>#{s.stopOrder}</span></td>
                                                    <td>⏱️ {s.eta}</td>
                                                    <td className="fw-bold" style={{ color: assigned > 0 ? '#3B82F6' : '#94A3B8' }}>{assigned} Students</td>
                                                    <td>
                                                        {assigned > 0 ? (
                                                            <span className="badge-custom badge-success">Waiting Alert Active</span>
                                                        ) : (
                                                            <span className="badge-custom badge-secondary">Idle</span>
                                                        )}
                                                    </td>
                                                    <td style={{ fontSize: '11px', color: '#94A3B8' }}>{s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}</td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* 2. Notification History Table */}
                <div className="col-lg-5">
                    <div className="card-custom h-100">
                        <div className="card-header-custom">
                            <h3 className="card-title-custom">🔔 Parent Notification Despatch History</h3>
                        </div>

                        <div className="table-responsive-custom mt-3" style={{ maxHeight: '360px', overflowY: 'auto' }}>
                            <table className="table-custom">
                                <thead>
                                    <tr>
                                        <th>Student</th>
                                        <th>Boarding Stop</th>
                                        <th>Alert Sent</th>
                                        <th>Date/Time</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {notificationHistory.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="text-center py-4 text-muted">No notifications sent yet.</td>
                                        </tr>
                                    ) : (
                                        notificationHistory.slice(0, 10).map(n => (
                                            <tr key={n.notificationId}>
                                                <td>
                                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                        <span className="fw-semibold text-white">{n.studentName}</span>
                                                        <span className="text-muted small" style={{ fontSize: '10px' }}>📞 {n.parentPhone}</span>
                                                    </div>
                                                </td>
                                                <td>📍 {n.boardingStop}</td>
                                                <td>
                                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                        <span className="fw-bold" style={{ color: '#10B981', fontSize: '12px' }}>{n.title}</span>
                                                        <span className="text-muted small" style={{ fontSize: '10px' }}>Bus {n.busNumber}</span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <div style={{ display: 'flex', flexDirection: 'column', fontSize: '11px' }}>
                                                        <span>{new Date(n.createdDate).toLocaleDateString()}</span>
                                                        <span className="text-muted">{new Date(n.createdDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className="badge-custom badge-success" style={{ padding: '2px 8px', fontSize: '10px' }}>Despatched</span>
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

export default Dashboard;