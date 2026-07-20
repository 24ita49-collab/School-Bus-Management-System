import { useEffect, useState } from "react";

function Settings() {
    const [configs, setConfigs] = useState({
        schoolName: "Lincoln Elementary School",
        principalName: "Dr. Sarah Jenkins",
        contactEmail: "transport@lincolnelem.edu",
        contactPhone: "+1 (555) 902-4112",
        academicYear: "2026-2027",
        timeZone: "Eastern Standard Time (EST)",
        alertLimit: "5",
        enablePushNotif: true
    });

    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    useEffect(() => {
        const saved = localStorage.getItem("schoolBusConfigs");
        if (saved) {
            try {
                setConfigs(JSON.parse(saved));
            } catch (error) {
                console.error("Error reading configs from localStorage:", error);
            }
        }
    }, []);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setConfigs({
            ...configs,
            [name]: type === "checkbox" ? checked : value
        });
    };

    const handleSave = () => {
        localStorage.setItem("schoolBusConfigs", JSON.stringify(configs));
        showToast("System configurations saved successfully");
    };

    const handleReset = () => {
        const defaults = {
            schoolName: "Lincoln Elementary School",
            principalName: "Dr. Sarah Jenkins",
            contactEmail: "transport@lincolnelem.edu",
            contactPhone: "+1 (555) 902-4112",
            academicYear: "2026-2027",
            timeZone: "Eastern Standard Time (EST)",
            alertLimit: "5",
            enablePushNotif: true
        };
        setConfigs(defaults);
        localStorage.setItem("schoolBusConfigs", JSON.stringify(defaults));
        showToast("System settings restored to defaults", "warning");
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
                        <span>Admin</span> / <span className="breadcrumb-item-active">Settings</span>
                    </div>
                    <h2 className="fw-bold text-navy" style={{ color: '#0F172A', fontFamily: 'Poppins, sans-serif' }}>
                        ⚙️ System Configuration
                    </h2>
                </div>
            </div>

            <div className="row">
                {/* School Information Card */}
                <div className="col-lg-6 mb-4">
                    <div className="card-custom h-100">
                        <div className="card-header-custom">
                            <div className="card-title-custom">🏫 School Information</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className="form-group">
                                <label className="form-label-custom">School District/Institution Name</label>
                                <input 
                                    type="text" 
                                    name="schoolName" 
                                    className="form-control-custom"
                                    value={configs.schoolName}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Head Principal/Director Name</label>
                                <input 
                                    type="text" 
                                    name="principalName" 
                                    className="form-control-custom"
                                    value={configs.principalName}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-row-custom">
                                <div className="form-group">
                                    <label className="form-label-custom">Support Contact Phone</label>
                                    <input 
                                        type="text" 
                                        name="contactPhone" 
                                        className="form-control-custom"
                                        value={configs.contactPhone}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label-custom">Support Contact Email</label>
                                    <input 
                                        type="email" 
                                        name="contactEmail" 
                                        className="form-control-custom"
                                        value={configs.contactEmail}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Transportation System Settings */}
                <div className="col-lg-6 mb-4">
                    <div className="card-custom h-100">
                        <div className="card-header-custom">
                            <div className="card-title-custom">🚍 Operations Configurations</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className="form-group">
                                <label className="form-label-custom">Active Academic Term</label>
                                <select 
                                    name="academicYear" 
                                    className="form-control-custom"
                                    value={configs.academicYear}
                                    onChange={handleChange}
                                >
                                    <option value="2025-2026">2025-2026</option>
                                    <option value="2026-2027">2026-2027</option>
                                    <option value="2027-2028">2027-2028</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">System Timezone</label>
                                <select 
                                    name="timeZone" 
                                    className="form-control-custom"
                                    value={configs.timeZone}
                                    onChange={handleChange}
                                >
                                    <option value="Eastern Standard Time (EST)">Eastern Standard Time (EST)</option>
                                    <option value="Central Standard Time (CST)">Central Standard Time (CST)</option>
                                    <option value="Pacific Standard Time (PST)">Pacific Standard Time (PST)</option>
                                    <option value="Greenwich Mean Time (GMT)">Greenwich Mean Time (GMT)</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label-custom">Alert Retain Limits (Days)</label>
                                <input 
                                    type="number" 
                                    name="alertLimit" 
                                    className="form-control-custom"
                                    value={configs.alertLimit}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-group d-flex align-items-center justify-content-between pt-2">
                                <div>
                                    <div className="fw-semibold text-main" style={{ fontSize: '14px' }}>Dispatch Push Notifications to Parents</div>
                                    <div className="text-muted small">Notify parent account devices immediately upon bus boarding triggers.</div>
                                </div>
                                <label className="switch-custom">
                                    <input 
                                        type="checkbox" 
                                        name="enablePushNotif"
                                        checked={configs.enablePushNotif}
                                        onChange={handleChange}
                                    />
                                    <span className="slider-custom"></span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Actions Card */}
            <div className="card-custom">
                <div className="d-flex justify-content-end gap-3">
                    <button className="btn-custom btn-custom-secondary" onClick={handleReset}>
                        Restore Defaults
                    </button>
                    <button className="btn-custom btn-custom-primary" onClick={handleSave} style={{ padding: '10px 28px' }}>
                        Save Settings Configuration
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Settings;
