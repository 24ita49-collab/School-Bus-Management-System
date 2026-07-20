import { useNavigate } from "react-router-dom";

function RoleSelection() {
    const navigate = useNavigate();

    return (
        <div className="login-page-custom" style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
            
            {/* Animated Floating Shapes */}
            <div className="glow-blob-1" style={{ width: '450px', height: '450px', top: '-10%', left: '-10%', animation: 'float 12s ease-in-out infinite' }}></div>
            <div className="glow-blob-2" style={{ width: '450px', height: '450px', bottom: '-10%', right: '-10%', animation: 'float 15s ease-in-out infinite' }}></div>
            <div style={{
                position: 'absolute',
                top: '40%',
                left: '70%',
                width: '300px',
                height: '300px',
                borderRadius: '50%',
                background: 'rgba(168, 85, 247, 0.2)',
                filter: 'blur(100px)',
                animation: 'float 18s ease-in-out infinite',
                zIndex: 1
            }}></div>

            {/* CSS Animation embedded locally for float */}
            <style>{`
                @keyframes float {
                    0% { transform: translateY(0px) scale(1); }
                    50% { transform: translateY(-30px) scale(1.1); }
                    100% { transform: translateY(0px) scale(1); }
                }
                .glass-portal-btn {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                    width: 100%;
                    padding: 18px 24px;
                    background: rgba(255, 255, 255, 0.03);
                    border: 1px solid rgba(255, 255, 255, 0.06);
                    border-radius: var(--radius-lg);
                    color: #FFFFFF;
                    font-size: 16px;
                    font-weight: 700;
                    text-align: left;
                    cursor: pointer;
                    transition: all var(--transition-normal);
                    margin-bottom: 16px;
                    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
                }
                .glass-portal-btn:hover {
                    background: linear-gradient(135deg, var(--primary), var(--secondary));
                    border-color: rgba(255, 255, 255, 0.2);
                    box-shadow: var(--glow-primary);
                    transform: translateY(-3px) scale(1.02);
                }
                .glass-portal-icon {
                    font-size: 32px;
                    background: rgba(255, 255, 255, 0.08);
                    width: 58px;
                    height: 58px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all var(--transition-fast);
                }
                .glass-portal-btn:hover .glass-portal-icon {
                    background: rgba(255, 255, 255, 0.2);
                    transform: rotate(-10deg);
                }
            `}</style>

            {/* Centralized Glassmorphic Landing Card */}
            <div className="login-card-custom" style={{ maxWidth: '480px', position: 'relative', zIndex: 10 }}>
                
                {/* Premium School Bus Illustration */}
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                    <svg width="84" height="84" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ filter: 'drop-shadow(0 0 12px rgba(124, 58, 237, 0.4))' }}>
                        {/* Bus Body */}
                        <rect x="15" y="30" width="70" height="35" rx="10" fill="#7C3AED" />
                        <path d="M15 45H85V62C85 64.7614 82.7614 67 80 67H20C17.2386 67 15 64.7614 15 62V45Z" fill="#3B82F6" />
                        
                        {/* Windows */}
                        <rect x="22" y="35" width="10" height="10" rx="2" fill="#0B1020" />
                        <rect x="37" y="35" width="10" height="10" rx="2" fill="#0B1020" />
                        <rect x="52" y="35" width="10" height="10" rx="2" fill="#0B1020" />
                        <rect x="67" y="35" width="11" height="10" rx="2" fill="#0B1020" />
                        
                        {/* Lights */}
                        <circle cx="19" cy="60" r="3" fill="#A855F7" />
                        <circle cx="81" cy="60" r="3" fill="#A855F7" />
                        
                        {/* Wheels */}
                        <circle cx="30" cy="70" r="10" fill="#0B1020" stroke="#7C3AED" strokeWidth="3" />
                        <circle cx="30" cy="70" r="4" fill="#FFFFFF" />
                        <circle cx="70" cy="70" r="10" fill="#0B1020" stroke="#3B82F6" strokeWidth="3" />
                        <circle cx="70" cy="70" r="4" fill="#FFFFFF" />

                        {/* Front Grill lines */}
                        <line x1="43" y1="58" x2="57" y2="58" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                        <line x1="45" y1="62" x2="55" y2="62" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                </div>

                <h1 className="fw-bold" style={{ fontSize: '28px', color: '#FFFFFF', fontFamily: 'Poppins, sans-serif', letterSpacing: '-0.5px' }}>
                    School Bus
                </h1>
                <h2 style={{ fontSize: '18px', fontWeight: '500', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Management System
                </h2>
                
                <div style={{ display: 'inline-block', background: 'rgba(124, 58, 237, 0.12)', border: '1px solid rgba(168, 85, 247, 0.2)', padding: '6px 16px', borderRadius: '20px', fontSize: '13px', color: '#A855F7', fontWeight: '600', marginBottom: '32px' }}>
                    Choose Login Portal
                </div>

                {/* 3 Large Stacked Glass Buttons */}
                <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                    
                    <button className="glass-portal-btn" onClick={() => navigate("/login")}>
                        <div className="glass-portal-icon">👨‍💼</div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span>Admin Login</span>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '400', marginTop: '2px' }}>Access operational fleet control</span>
                        </div>
                    </button>

                    <button className="glass-portal-btn" onClick={() => navigate("/parent-login")}>
                        <div className="glass-portal-icon">👨‍👩‍👧</div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span>Parent Login</span>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '400', marginTop: '2px' }}>Track child status & alerts</span>
                        </div>
                    </button>

                    <button className="glass-portal-btn" onClick={() => navigate("/driver-login")}>
                        <div className="glass-portal-icon">👨‍✈️</div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span>Driver Login</span>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '400', marginTop: '2px' }}>Log schedules & daily attendance</span>
                        </div>
                    </button>

                </div>

                <div className="text-muted small mt-4" style={{ fontSize: '11px', opacity: 0.6 }}>
                    © 2026 School Bus Management System. All rights reserved.
                </div>
            </div>
        </div>
    );
}

export default RoleSelection;