import { useEffect, useState } from "react";
import api from "../services/api";
import { Bar, Pie, Line } from "react-chartjs-2";

function DriverSafety() {
    const [drivers, setDrivers] = useState([]);
    const [buses, setBuses] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [safetyLogs, setSafetyLogs] = useState([]);

    // Filters states
    const [search, setSearch] = useState("");
    const [busFilter, setBusFilter] = useState("");
    const [routeFilter, setRouteFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    // Modal & Toast states
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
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
        try {
            const [driverRes, busRes, routeRes] = await Promise.all([
                api.get("/Drivers").catch(() => ({ data: [] })),
                api.get("/Buses").catch(() => ({ data: [] })),
                api.get("/Routes").catch(() => ({ data: [] }))
            ]);

            setDrivers(driverRes.data);
            setBuses(busRes.data);
            setRoutes(routeRes.data);

            // Fetch or initialize safety logs in local storage
            const stored = localStorage.getItem("driver_safety_logs");
            if (stored) {
                setSafetyLogs(JSON.parse(stored));
            } else {
                // Initialize default safety event log maps
                const initial = [
                    { driverId: 1, smooth: 5, brake: 2, acceleration: 1, overspeed: 0, turn: 1, remarks: "Needs minor training on sudden brakes." },
                    { driverId: 2, smooth: 12, brake: 0, acceleration: 0, overspeed: 0, turn: 1, remarks: "Excellent smooth commute history." },
                    { driverId: 3, smooth: 2, brake: 3, acceleration: 2, overspeed: 1, turn: 2, remarks: "High frequency of harsh acceleration and overspeed. Schedule training." }
                ];
                localStorage.setItem("driver_safety_logs", JSON.stringify(initial));
                setSafetyLogs(initial);
            }
        } catch (error) {
            console.error("Error loading safety data:", error);
            showToast("Failed to fetch safety analytics", "danger");
        }
    };

    // Calculate Driver Score logic
    const calculateScore = (smooth, brake, acceleration, overspeed, turn) => {
        const formulaVal = 100 + (smooth * 2) - (brake * 10) - (acceleration * 8) - (overspeed * 15) - (turn * 5);
        return Math.max(0, Math.min(100, formulaVal));
    };

    // Get safety status classification details
    const getSafetyStatus = (score) => {
        if (score >= 90) return { label: "Good Driver", color: "#22C55E", badgeClass: "badge-success" };
        if (score >= 70) return { label: "Average Driver", color: "#F59E0B", badgeClass: "badge-warning" };
        return { label: "Risky Driver", color: "#EF4444", badgeClass: "badge-danger" };
    };

    // Map backend drivers to dynamic safety scores
    const resolvedSafetyList = drivers.map((drv, idx) => {
        const bus = buses.find(b => b.driverId === drv.driverId);
        const route = bus ? routes.find(r => r.routeId === bus.routeId) : null;
        
        // Find existing logged events or default to index-based values
        let log = safetyLogs.find(l => l.driverId === drv.driverId);
        if (!log) {
            // Generate fallback default mock data
            log = {
                driverId: drv.driverId,
                smooth: (idx * 3 + 4) % 15,
                brake: (idx + 1) % 4,
                acceleration: idx % 3,
                overspeed: idx % 2 === 0 ? 0 : 1,
                turn: (idx * 2) % 3,
                remarks: "Consistent trip behavior record."
            };
        }

        const score = calculateScore(log.smooth, log.brake, log.acceleration, log.overspeed, log.turn);
        const status = getSafetyStatus(score);

        return {
            driverId: drv.driverId,
            driverName: drv.name,
            busNumber: bus ? `Bus ${bus.busNumber}` : "None Assigned",
            routeName: route ? route.routeName : "None Assigned",
            smooth: log.smooth,
            brake: log.brake,
            acceleration: log.acceleration,
            overspeed: log.overspeed,
            turn: log.turn,
            score: score,
            classification: status.label,
            statusColor: status.color,
            badgeClass: status.badgeClass,
            remarks: log.remarks || "No remarks logged."
        };
    });

    // Filtering logic
    const filteredDrivers = resolvedSafetyList.filter(item => {
        const matchesSearch = item.driverName.toLowerCase().includes(search.toLowerCase());
        const matchesBus = busFilter === "" || item.busNumber.includes(busFilter);
        const matchesRoute = routeFilter === "" || item.routeName.includes(routeFilter);
        const matchesStatus = statusFilter === "All" || item.classification === statusFilter;
        return matchesSearch && matchesBus && matchesRoute && matchesStatus;
    });

    // Counts summaries
    const totalCount = resolvedSafetyList.length;
    const goodCount = resolvedSafetyList.filter(d => d.score >= 90).length;
    const averageCount = resolvedSafetyList.filter(d => d.score >= 70 && d.score < 90).length;
    const riskyCount = resolvedSafetyList.filter(d => d.score < 70).length;

    // Trigger Admin Notification list (risky drivers alerts banner)
    const riskyAlerts = resolvedSafetyList.filter(d => d.score < 70);

    const handleViewDetails = (item) => {
        setSelectedDetail(item);
        setShowDetailModal(true);
    };

    // Client-side downloads
    const handleDownloadSafetyReport = (format) => {
        const headers = ["Driver ID", "Driver Name", "Bus Number", "Route", "Smooth Driving", "Sudden Brake", "Overspeed", "Safety Score", "Status"];
        const rows = filteredDrivers.map(d => [
            d.driverId, d.driverName, d.busNumber, d.routeName, d.smooth, d.brake, d.overspeed, d.score, d.classification
        ]);

        if (format === "pdf") {
            window.print();
            showToast("Opening print dialogue...");
        } else {
            const csvContent = "data:text/csv;charset=utf-8," 
                + headers.join(",") + "\n"
                + rows.map(e => e.join(",")).join("\n");
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", "Driver_Safety_Report.csv");
            document.body.appendChild(link);
            link.click();
            link.remove();
            showToast("CSV safety spreadsheet exported");
        }
    };

    // Chart configs
    const darkChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { labels: { color: "#CBD5E1", font: { family: "Poppins", size: 11 } } }
        },
        scales: {
            x: { grid: { color: "rgba(255, 255, 255, 0.04)" }, ticks: { color: "#CBD5E1" } },
            y: { grid: { color: "rgba(255, 255, 255, 0.04)" }, ticks: { color: "#CBD5E1" } }
        }
    };

    // 1. Comparison Bar Chart
    const safetyComparisonData = {
        labels: resolvedSafetyList.slice(0, 5).map(d => d.driverName),
        datasets: [{
            label: "Safety Score (%)",
            data: resolvedSafetyList.slice(0, 5).map(d => d.score),
            backgroundColor: ["#7C3AED", "#3B82F6", "#F59E0B", "#EF4444", "#22C55E"],
            borderRadius: 5
        }]
    };

    // 2. Pie Chart: Good vs Average vs Risky
    const safetyDistributionData = {
        labels: ["Good Driver", "Average Driver", "Risky Driver"],
        datasets: [{
            data: [goodCount, averageCount, riskyCount],
            backgroundColor: ["#22C55E", "#F59E0B", "#EF4444"],
            borderWidth: 0
        }]
    };

    // 3. Monthly Safety Line Chart Trend
    const monthlyTrendData = {
        labels: ["Feb", "Mar", "Apr", "May", "Jun", "Jul"],
        datasets: [{
            label: "Average School Safety Index",
            data: [82, 85, 84, 88, 90, 89],
            borderColor: "#3B82F6",
            backgroundColor: "rgba(59, 130, 246, 0.1)",
            borderWidth: 3,
            fill: true,
            tension: 0.4
        }]
    };

    return (
        <div className="container-fluid" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Toast Alerts */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : "⚠️"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Embedded styles for circular progress, safety bars */}
            <style>{`
                .circle-progress-container {
                    position: relative;
                    width: 100px;
                    height: 100px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    background: radial-gradient(circle, #131A2E 60%, transparent 64%);
                    box-shadow: 0 0 15px rgba(255,255,255,0.05);
                }
                .safety-grid-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 16px;
                }
            `}</style>

            {/* Notifications panel for Admin: Risky Driver Warnings */}
            {riskyAlerts.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {riskyAlerts.map(alert => (
                        <div key={alert.driverId} className="card-custom" style={{
                            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(220, 38, 38, 0.08))',
                            borderColor: 'rgba(239, 68, 68, 0.4)',
                            padding: '16px 20px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px'
                        }}>
                            <div className="d-flex align-items-center gap-2">
                                <span style={{ fontSize: '18px' }}>🚨</span>
                                <h4 className="fw-bold" style={{ color: '#EF4444', margin: 0, fontSize: '15px' }}>Driver Safety Alert</h4>
                                <span className="badge bg-danger" style={{ fontSize: '10px' }}>Urgent Training Recommended</span>
                            </div>
                            <div style={{ color: '#FFFFFF', fontSize: '13px' }}>
                                Driver <strong style={{ color: '#EF4444' }}>{alert.driverName}</strong> (Bus Number: {alert.busNumber}) has logged a risky driving score of <strong style={{ color: '#EF4444' }}>{alert.score}%</strong>. Recommendation: Schedule driver training immediately.
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Breadcrumbs and Page Title Header */}
            <div className="safety-grid-header">
                <div>
                    <div className="breadcrumb-custom">
                        <span>Admin</span> / <span className="breadcrumb-item-active">Safety Score</span>
                    </div>
                    <h2 className="fw-bold" style={{ color: '#FFFFFF', fontFamily: 'Poppins, sans-serif', margin: 0 }}>
                        🛡️ Driver Safety Score
                    </h2>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', margin: '4px 0 0 0' }}>
                        Evaluate each driver's driving behavior using a rule-based safety scoring system.
                    </p>
                </div>
                <div className="d-flex gap-2">
                    <button className="btn-custom btn-custom-secondary" onClick={() => handleDownloadSafetyReport("pdf")}>Export PDF</button>
                    <button className="btn-custom btn-custom-primary" onClick={() => handleDownloadSafetyReport("csv")}>Export Excel</button>
                </div>
            </div>

            {/* Four Summary Cards */}
            <div className="row g-4">
                <div className="col-md-3 col-6">
                    <div className="card-custom" style={{ background: '#131A2E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>Total Drivers</span>
                            <div style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>{totalCount}</div>
                        </div>
                        <div className="stat-icon stat-icon-blue" style={{ margin: 0 }}>👨‍✈️</div>
                    </div>
                </div>

                <div className="col-md-3 col-6">
                    <div className="card-custom" style={{ background: '#131A2E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>🟢 Good Drivers</span>
                            <div style={{ color: '#22C55E', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>{goodCount}</div>
                        </div>
                        <div className="stat-icon stat-icon-green" style={{ margin: 0 }}>👑</div>
                    </div>
                </div>

                <div className="col-md-3 col-6">
                    <div className="card-custom" style={{ background: '#131A2E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>🟡 Average Drivers</span>
                            <div style={{ color: '#F59E0B', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>{averageCount}</div>
                        </div>
                        <div className="stat-icon stat-icon-orange" style={{ margin: 0 }}>⚖️</div>
                    </div>
                </div>

                <div className="col-md-3 col-6">
                    <div className="card-custom" style={{ background: '#131A2E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: '#CBD5E1', fontSize: '12px' }}>🔴 Risky Drivers</span>
                            <div style={{ color: '#EF4444', fontSize: '24px', fontWeight: '700', marginTop: '4px' }}>{riskyCount}</div>
                        </div>
                        <div className="stat-icon stat-icon-red" style={{ margin: 0 }}>⚠️</div>
                    </div>
                </div>
            </div>

            {/* Filter Section */}
            <div className="card-custom">
                <div className="row g-3">
                    <div className="col-md-3 col-sm-6">
                        <label className="form-label-custom" style={{ fontSize: '12px', color: '#CBD5E1' }}>Search Driver</label>
                        <input type="text" className="form-control-custom" placeholder="Search by name..." value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <div className="col-md-3 col-sm-6">
                        <label className="form-label-custom" style={{ fontSize: '12px', color: '#CBD5E1' }}>Filter by Bus</label>
                        <select className="form-control-custom" value={busFilter} onChange={(e) => setBusFilter(e.target.value)}>
                            <option value="">All Buses</option>
                            {buses.map(b => (
                                <option key={b.busId} value={`Bus ${b.busNumber}`}>Bus {b.busNumber}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3 col-sm-6">
                        <label className="form-label-custom" style={{ fontSize: '12px', color: '#CBD5E1' }}>Filter by Route</label>
                        <select className="form-control-custom" value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)}>
                            <option value="">All Routes</option>
                            {routes.map(r => (
                                <option key={r.routeId} value={r.routeName}>{r.routeName}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3 col-sm-6">
                        <label className="form-label-custom" style={{ fontSize: '12px', color: '#CBD5E1' }}>Filter by Safety Status</label>
                        <select className="form-control-custom" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            <option value="All">All Statuses</option>
                            <option value="Good Driver">Good Driver 🟢</option>
                            <option value="Average Driver">Average Driver 🟡</option>
                            <option value="Risky Driver">Risky Driver 🔴</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Drivers Safety Table Grid */}
            <div className="card-custom">
                <div className="table-responsive-custom">
                    <table className="table-custom table-custom-reports">
                        <thead>
                            <tr>
                                <th>Driver ID</th>
                                <th>Driver Name</th>
                                <th>Bus Number</th>
                                <th>Route</th>
                                <th>Smooth Driving</th>
                                <th>Sudden Brake</th>
                                <th>Sudden Accel</th>
                                <th>Overspeed</th>
                                <th>Sharp Turn</th>
                                <th>Safety Score</th>
                                <th>Driver Status</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredDrivers.length === 0 ? (
                                <tr>
                                    <td colSpan="12" className="text-center py-4 text-muted">No safety records matched filters</td>
                                </tr>
                            ) : (
                                filteredDrivers.map(item => (
                                    <tr key={item.driverId}>
                                        <td>#DR{String(item.driverId).padStart(3, '0')}</td>
                                        <td className="fw-semibold" style={{ color: '#FFFFFF' }}>{item.driverName}</td>
                                        <td>{item.busNumber}</td>
                                        <td>{item.routeName}</td>
                                        <td style={{ color: '#22C55E' }}>+{item.smooth}</td>
                                        <td style={{ color: '#EF4444' }}>-{item.brake}</td>
                                        <td style={{ color: '#EF4444' }}>-{item.acceleration}</td>
                                        <td style={{ color: '#EF4444' }}>-{item.overspeed}</td>
                                        <td style={{ color: '#EF4444' }}>-{item.turn}</td>
                                        <td className="fw-bold" style={{ color: item.statusColor }}>{item.score}%</td>
                                        <td>
                                            <span className={`badge-custom ${item.badgeClass}`} style={{ margin: 0 }}>
                                                {item.classification}
                                            </span>
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <button className="btn-custom btn-custom-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => handleViewDetails(item)}>
                                                👁️ View Details
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* CHARTS GRAPHICS SECTION */}
            <div className="row g-4">
                {/* 1. Comparison Bar Chart */}
                <div className="col-lg-6">
                    <div className="card-custom h-100">
                        <h4 className="fw-bold mb-3" style={{ fontSize: '15px', color: '#FFFFFF' }}>📊 Safety Score Comparison</h4>
                        <div style={{ height: '240px' }}>
                            <Bar data={safetyComparisonData} options={darkChartOptions} />
                        </div>
                    </div>
                </div>

                {/* 2. Pie Chart Good vs Average vs Risky */}
                <div className="col-lg-3 col-md-6">
                    <div className="card-custom h-100">
                        <h4 className="fw-bold mb-3" style={{ fontSize: '15px', color: '#FFFFFF' }}>🍕 Status Breakdown</h4>
                        <div className="d-flex justify-content-center align-items-center" style={{ height: '220px' }}>
                            <Pie data={safetyDistributionData} options={{ responsive: true, maintainAspectRatio: false }} />
                        </div>
                    </div>
                </div>

                {/* 3. Monthly safety line chart */}
                <div className="col-lg-3 col-md-6">
                    <div className="card-custom h-100">
                        <h4 className="fw-bold mb-3" style={{ fontSize: '15px', color: '#FFFFFF' }}>📈 Monthly Safety Index</h4>
                        <div style={{ height: '220px' }}>
                            <Line data={monthlyTrendData} options={darkChartOptions} />
                        </div>
                    </div>
                </div>
            </div>

            {/* MODAL: View Detail Scoring Calculation */}
            {showDetailModal && selectedDetail && (
                <div className="modal-overlay-custom">
                    <div className="modal-content-custom" style={{ maxWidth: '600px' }}>
                        <div className="modal-header-custom" style={{ background: 'rgba(124, 58, 237, 0.08)' }}>
                            <h4 className="fw-bold" style={{ color: '#FFFFFF', margin: 0 }}>
                                🛡️ Safety Log Analysis: {selectedDetail.driverName}
                            </h4>
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowDetailModal(false)} style={{ padding: '6px 10px', borderRadius: '50%' }}>✕</button>
                        </div>
                        <div className="modal-body-custom">
                            
                            <div className="row mb-3 g-2" style={{ fontSize: '13px' }}>
                                <div className="col-sm-6">
                                    <span className="text-muted">Driver ID:</span> <strong className="text-white">DR{String(selectedDetail.driverId).padStart(3, '0')}</strong>
                                </div>
                                <div className="col-sm-6">
                                    <span className="text-muted">Assigned Bus:</span> <strong className="text-white">{selectedDetail.busNumber}</strong>
                                </div>
                                <div className="col-sm-6">
                                    <span className="text-muted">Assigned Route:</span> <strong className="text-white">{selectedDetail.routeName}</strong>
                                </div>
                                <div className="col-sm-6">
                                    <span className="text-muted">Audit Date:</span> <strong className="text-white">{new Date().toLocaleDateString()}</strong>
                                </div>
                            </div>

                            <hr style={{ border: 0, borderTop: '1px solid rgba(255, 255, 255, 0.05)' }} />

                            {/* Circular progress and score panel */}
                            <div className="d-flex align-items-center justify-content-around my-4 flex-wrap gap-3">
                                <div className="circle-progress-container" style={{ border: `8px solid ${selectedDetail.statusColor}` }}>
                                    <div className="fw-bold fs-4 text-white">{selectedDetail.score}%</div>
                                </div>

                                <div>
                                    <div className="small text-muted">CLASSIFICATION STATUS</div>
                                    <div className="fs-5 fw-bold mt-1" style={{ color: selectedDetail.statusColor }}>{selectedDetail.classification}</div>
                                    
                                    {/* Horizontal progress bar */}
                                    <div className="mt-2" style={{ width: '180px', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                                        <div style={{ width: `${selectedDetail.score}%`, height: '100%', background: selectedDetail.statusColor }}></div>
                                    </div>
                                </div>
                            </div>

                            <hr style={{ border: 0, borderTop: '1px solid rgba(255, 255, 255, 0.05)' }} />

                            <div className="mt-3">
                                <div className="fw-bold mb-2" style={{ color: '#FFFFFF', fontSize: '14px' }}>Driving Event Logs (Trip Summary)</div>
                                <div className="row g-2 text-center" style={{ fontSize: '12px' }}>
                                    <div className="col-4">
                                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '8px' }}>
                                            <div className="text-muted">Smooth Driving</div>
                                            <div className="fw-bold mt-1 text-white">{selectedDetail.smooth} times</div>
                                        </div>
                                    </div>
                                    <div className="col-4">
                                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '8px' }}>
                                            <div className="text-muted">Sudden Brakes</div>
                                            <div className="fw-bold mt-1 text-white">{selectedDetail.brake} times</div>
                                        </div>
                                    </div>
                                    <div className="col-4">
                                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '8px' }}>
                                            <div className="text-muted">Sudden Accel</div>
                                            <div className="fw-bold mt-1 text-white">{selectedDetail.acceleration} times</div>
                                        </div>
                                    </div>
                                    <div className="col-4 mt-2">
                                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '8px' }}>
                                            <div className="text-muted">Overspeeds</div>
                                            <div className="fw-bold mt-1 text-white">{selectedDetail.overspeed} times</div>
                                        </div>
                                    </div>
                                    <div className="col-4 mt-2">
                                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '8px' }}>
                                            <div className="text-muted">Sharp Turns</div>
                                            <div className="fw-bold mt-1 text-white">{selectedDetail.turn} times</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 p-3" style={{ background: 'rgba(255,255,255,0.015)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                <div className="fw-bold mb-2" style={{ color: '#FFFFFF', fontSize: '13px' }}>Scoring Formula Breakdown</div>
                                <code style={{ color: '#CBD5E1', fontSize: '11px', display: 'block', wordBreak: 'break-all' }}>
                                    Final Score = 100 + ({selectedDetail.smooth} × 2) - ({selectedDetail.brake} × 10) - ({selectedDetail.acceleration} × 8) - ({selectedDetail.overspeed} × 15) - ({selectedDetail.turn} × 5)
                                </code>
                                <div className="mt-2 text-white fw-bold" style={{ fontSize: '13px' }}>
                                    Calculation: 100 + {selectedDetail.smooth * 2} - {selectedDetail.brake * 10} - {selectedDetail.acceleration * 8} - {selectedDetail.overspeed * 15} - {selectedDetail.turn * 5} = {selectedDetail.score}%
                                </div>
                            </div>

                            <div className="mt-3">
                                <span className="text-muted small">Remarks / Notes:</span>
                                <p style={{ color: '#FFFFFF', fontSize: '13px', margin: '4px 0 0 0' }}>{selectedDetail.remarks}</p>
                            </div>
                        </div>
                        <div className="modal-footer-custom">
                            <button className="btn-custom btn-custom-secondary" onClick={() => setShowDetailModal(false)}>Close Analysis</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DriverSafety;
