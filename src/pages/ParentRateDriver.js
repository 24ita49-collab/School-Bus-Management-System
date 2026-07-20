import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api";

function ParentRateDriver() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Query parameters (optional - fallback to auto-resolve if navigated from sidebar)
    const paramTripId = searchParams.get("tripId");
    const paramStudentId = searchParams.get("studentId");
    const paramBusId = searchParams.get("busId");
    const paramDriverId = searchParams.get("driverId");

    // Resolved parameters
    const [tripId, setTripId] = useState(null);
    const [studentId, setStudentId] = useState(null);
    const [busId, setBusId] = useState(null);
    const [driverId, setDriverId] = useState(null);

    // Details states
    const [driverName, setDriverName] = useState("Loading...");
    const [busNumber, setBusNumber] = useState("Loading...");
    const [routeName, setRouteName] = useState("Loading...");
    const [studentName, setStudentName] = useState("Loading...");
    const [tripDate] = useState(new Date().toLocaleDateString());
    
    // Check duplication state
    const [alreadyReviewed, setAlreadyReviewed] = useState(false);
    const [loadingCheck, setLoadingCheck] = useState(true);

    // Rating Category Stars
    const [safety, setSafety] = useState(0);
    const [speed, setSpeed] = useState(0);
    const [behaviour, setBehaviour] = useState(0);
    const [punctuality, setPunctuality] = useState(0);
    const [cleanliness, setCleanliness] = useState(0);
    const [feedback, setFeedback] = useState("");

    // Feedback notifications
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState("success");

    useEffect(() => {
        resolveContextAndCheck();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [paramTripId, paramStudentId, paramBusId, paramDriverId]);

    const showToast = (msg, type = "success") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 4000);
    };

    const resolveContextAndCheck = async () => {
        setLoadingCheck(true);
        try {
            let activeStudentId = paramStudentId || localStorage.getItem("parentStudentId");
            if (!activeStudentId) {
                navigate("/parent-login");
                return;
            }

            let activeTripId = paramTripId;
            // Generate a date-based TripId for the everyday daily reviews if tripId parameter is absent
            if (!activeTripId) {
                const dateStr = new Date().toISOString().substring(0, 10).replace(/-/g, "");
                activeTripId = parseInt(dateStr);
            }

            setStudentId(Number(activeStudentId));
            setTripId(Number(activeTripId));

            // Fetch Student Details
            const studentRes = await api.get(`/Students/${activeStudentId}`);
            const studentData = studentRes.data;
            setStudentName(studentData.name || "Assigned Student");

            let activeBusId = paramBusId || studentData.busId;
            let activeDriverId = paramDriverId;

            if (activeBusId) {
                setBusId(Number(activeBusId));
                // Fetch Bus
                const busRes = await api.get(`/Buses/${activeBusId}`);
                setBusNumber(busRes.data.busNumber || "N/A");
                activeDriverId = activeDriverId || busRes.data.driverId;

                // Fetch Route details
                if (busRes.data.routeId) {
                    const routeRes = await api.get(`/Routes/${busRes.data.routeId}`);
                    setRouteName(routeRes.data.routeName || "N/A");
                }
            } else {
                setBusNumber("Unassigned");
                setRouteName("Unassigned");
            }

            if (activeDriverId) {
                setDriverId(Number(activeDriverId));
                // Fetch Driver
                const driverRes = await api.get(`/Drivers/${activeDriverId}`);
                setDriverName(driverRes.data.name || "Assigned Driver");
            } else {
                setDriverName("Unassigned Driver");
            }

            // Verify duplication check via backend API using resolved studentId and tripId
            const dupRes = await api.get(`/DriverReview/check-review?studentId=${activeStudentId}&tripId=${activeTripId}`);
            if (dupRes.data.hasReviewed) {
                setAlreadyReviewed(true);
                showToast("You have already submitted a review for today's trip.", "warning");
            }

        } catch (error) {
            console.error("Error resolving everyday reviews context:", error);
            // Fallbacks for local simulation safety
            setDriverName("Ravi Kumar");
            setBusNumber("TN38 AB 1234");
            setRouteName("Ukkadam - KIT Route");
            setStudentName("Arun Kumar");
            setDriverId(1);
            setBusId(1);
        } finally {
            setLoadingCheck(false);
        }
    };

    // Calculate dynamic overall score
    const calculateOverall = () => {
        const total = safety + speed + behaviour + punctuality + cleanliness;
        if (total === 0) return 0;
        return (total / 5.0).toFixed(1);
    };

    const handleReset = () => {
        setSafety(0);
        setSpeed(0);
        setBehaviour(0);
        setPunctuality(0);
        setCleanliness(0);
        setFeedback("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Ratings validation: ratings are mandatory
        if (safety === 0 || speed === 0 || behaviour === 0 || punctuality === 0 || cleanliness === 0) {
            showToast("Please provide ratings for all safety and service categories.", "warning");
            return;
        }

        if (alreadyReviewed) {
            showToast("Duplicate Review Blocked! A rating has already been filed for this day/trip.", "danger");
            return;
        }

        try {
            const overall = parseFloat(calculateOverall());
            const payload = {
                driverId: Number(driverId || 1),
                parentId: Number(localStorage.getItem("parentStudentId") || 1), 
                studentId: Number(studentId),
                busId: Number(busId || 1),
                tripId: Number(tripId),
                drivingSafetyRating: safety,
                drivingSpeedRating: speed,
                behaviourRating: behaviour,
                punctualityRating: punctuality,
                cleanlinessRating: cleanliness,
                overallRating: overall,
                feedback: feedback.trim() || null
            };

            await api.post("/DriverReview/submit", payload);
            showToast("Thank you! Your review has been submitted successfully.", "success");
            setAlreadyReviewed(true);
            
            // Redirect back to parent notifications after delay
            setTimeout(() => {
                navigate("/parent-dashboard");
            }, 1800);

        } catch (error) {
            console.error("Error submitting rating review:", error);
            showToast(error.response?.data || "Review submission failed.", "danger");
        }
    };

    // Helper star selector renderer
    const renderStarSelector = (value, setValue) => {
        return (
            <div className="d-flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        type="button"
                        onClick={() => !alreadyReviewed && setValue(star)}
                        style={{
                            background: 'none',
                            border: 'none',
                            fontSize: '28px',
                            color: star <= value ? '#F59E0B' : '#475569',
                            cursor: alreadyReviewed ? 'not-allowed' : 'pointer',
                            transition: 'transform 0.15s ease',
                            padding: 0
                        }}
                        onMouseEnter={(e) => {
                            if (!alreadyReviewed) e.target.style.transform = 'scale(1.2)';
                        }}
                        onMouseLeave={(e) => {
                            if (!alreadyReviewed) e.target.style.transform = 'scale(1.0)';
                        }}
                    >
                        ★
                    </button>
                ))}
            </div>
        );
    };

    if (loadingCheck) {
        return (
            <div className="content" style={{ padding: '40px' }}>
                <div className="breadcrumb-custom">
                    <span>Parent Portal</span> / <span className="breadcrumb-item-active">Loading Review Card...</span>
                </div>
                <div className="skeleton-box" style={{ height: '350px', borderRadius: '18px' }}></div>
            </div>
        );
    }

    const overallStars = parseFloat(calculateOverall());

    return (
        <div className="container-fluid animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '800px', margin: '0 auto' }}>
            
            {/* Toast Alerts */}
            {toastMessage && (
                <div className="toast-container-custom">
                    <div className={`toast-custom toast-custom-${toastType}`}>
                        <span>{toastType === "success" ? "✅" : toastType === "warning" ? "⚠️" : "❌"}</span>
                        <div className="fw-semibold">{toastMessage}</div>
                    </div>
                </div>
            )}

            {/* Header Title */}
            <div className="text-center mt-3">
                <div className="breadcrumb-custom justify-content-center">
                    <span>Parent Portal</span> / <span className="breadcrumb-item-active">⭐ Review of Everyday</span>
                </div>
                <h2 className="fw-bold text-white mb-1" style={{ fontFamily: 'Poppins, sans-serif' }}>
                    ⭐ Daily Driver Review
                </h2>
                <p style={{ color: '#CBD5E1', fontSize: '14px', margin: '4px 0 0 0' }}>
                    Help us improve our school bus service by sharing your experience.
                </p>
            </div>

            {/* DRIVER INFO PROFILE CARD */}
            <div className="card-custom text-white d-flex align-items-center gap-4 flex-column flex-sm-row" style={{ padding: '24px' }}>
                <div className="gradient-outline-avatar" style={{ width: '80px', height: '80px', flexShrink: 0 }}>
                    <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <linearGradient id="reviewAvatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#3B82F6" />
                                <stop offset="100%" stopColor="#8B5CF6" />
                            </linearGradient>
                        </defs>
                        <circle cx="50" cy="50" r="46" stroke="url(#reviewAvatarGrad)" strokeWidth="3" />
                        <circle cx="50" cy="40" r="14" stroke="url(#reviewAvatarGrad)" strokeWidth="3" />
                        <path d="M24 78C24 67.5 32.5 59 43 59H57C67.5 59 76 67.5 76 78" stroke="url(#reviewAvatarGrad)" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                </div>
                <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <h4 className="fw-bold mb-1" style={{ fontSize: '18px', color: '#FFFFFF' }}>{driverName}</h4>
                    <div className="row g-2 text-muted" style={{ fontSize: '13px' }}>
                        <div className="col-sm-6">🚌 Bus Number: <span className="text-white fw-semibold">{busNumber}</span></div>
                        <div className="col-sm-6">🛣️ Route Name: <span className="text-white fw-semibold">{routeName}</span></div>
                        <div className="col-sm-6">📅 Trip Date: <span className="text-white fw-semibold">{tripDate}</span></div>
                        <div className="col-sm-6">👨‍🎓 Student Name: <span className="text-white fw-semibold">{studentName}</span></div>
                    </div>
                </div>
            </div>

            {/* RATING FORM */}
            <form onSubmit={handleSubmit} className="card-custom d-flex flex-column gap-4" style={{ padding: '28px' }}>
                
                {alreadyReviewed && (
                    <div className="alert-danger-custom" style={{ padding: '12px 18px', borderRadius: '10px', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span>⚠️</span>
                        <strong>Duplicated review prevention active. You have already submitted a review for today's trip.</strong>
                    </div>
                )}

                {/* Rating Categories */}
                <div className="d-flex flex-column gap-3">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 py-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <span className="form-label-custom" style={{ margin: 0, fontSize: '15px' }}>🚗 Driving Safety</span>
                        {renderStarSelector(safety, setSafety)}
                    </div>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 py-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <span className="form-label-custom" style={{ margin: 0, fontSize: '15px' }}>⚡ Driving Speed</span>
                        {renderStarSelector(speed, setSpeed)}
                    </div>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 py-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <span className="form-label-custom" style={{ margin: 0, fontSize: '15px' }}>👨‍✈️ Behaviour</span>
                        {renderStarSelector(behaviour, setBehaviour)}
                    </div>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 py-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <span className="form-label-custom" style={{ margin: 0, fontSize: '15px' }}>⏱️ Punctuality</span>
                        {renderStarSelector(punctuality, setPunctuality)}
                    </div>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 py-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <span className="form-label-custom" style={{ margin: 0, fontSize: '15px' }}>🧹 Bus Cleanliness</span>
                        {renderStarSelector(cleanliness, setCleanliness)}
                    </div>
                </div>

                {/* Overall rating projection */}
                <div className="driver-card-custom d-flex justify-content-between align-items-center" style={{ background: 'rgba(59, 130, 246, 0.05)', padding: '16px 20px', border: '1px solid rgba(59, 130, 246, 0.15)' }}>
                    <div>
                        <strong className="text-white" style={{ fontSize: '15px' }}>Overall Rating Calculation</strong>
                        <div className="text-muted small" style={{ fontSize: '12px', marginTop: '2px' }}>Auto-calculated mean of category scores</div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                        <span style={{ fontSize: '20px', color: '#F59E0B', fontWeight: '700' }}>⭐ {overallStars > 0 ? overallStars : "0.0"}</span>
                        <div style={{ color: '#475569', fontSize: '20px' }}>
                            {[1,2,3,4,5].map(s => (
                                <span key={s} style={{ color: s <= Math.round(overallStars) ? '#F59E0B' : '#475569' }}>★</span>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Optional Feedback */}
                <div className="form-group">
                    <label className="form-label-custom">Additional Feedback (Optional)</label>
                    <textarea
                        className="form-control-custom"
                        rows="4"
                        placeholder="Share your experience about today's trip..."
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        disabled={alreadyReviewed}
                        style={{ resize: 'none' }}
                    />
                </div>

                {/* Form Buttons */}
                <div className="d-flex justify-content-end gap-3 mt-2">
                    <button
                        type="button"
                        className="btn-custom btn-custom-secondary"
                        onClick={() => navigate("/parent-dashboard")}
                        style={{ minWidth: '100px' }}
                    >
                        ❌ Cancel
                    </button>
                    <button
                        type="button"
                        className="btn-custom btn-custom-secondary"
                        onClick={handleReset}
                        disabled={alreadyReviewed}
                        style={{ minWidth: '100px' }}
                    >
                        🔄 Reset
                    </button>
                    <button
                        type="submit"
                        className="btn-custom btn-custom-primary"
                        disabled={alreadyReviewed}
                        style={{ minWidth: '140px' }}
                    >
                        ✅ Submit Review
                    </button>
                </div>

            </form>

        </div>
    );
}

export default ParentRateDriver;
