import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LandingPage() {
    const navigate = useNavigate();
    const metricsRef = useRef(null);
    const [dashboardVisible, setDashboardVisible] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [countersStarted, setCountersStarted] = useState(false);
    const [counters, setCounters] = useState({ waste: 0, cost: 0, accuracy: 0, compliance: 0 });

    // Animate counters when metrics section is visible
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !countersStarted) {
                    setCountersStarted(true);
                    animateCounters();
                }
            },
            { threshold: 0.3 }
        );
        if (metricsRef.current) observer.observe(metricsRef.current);
        return () => observer.disconnect();
    }, [countersStarted]);

    const animateCounters = () => {
        const targets = { waste: 18, cost: 12, accuracy: 30, compliance: 100 };
        const duration = 2500;
        const start = performance.now();

        const step = (now) => {
            const progress = Math.min((now - start) / duration, 1);
            setCounters({
                waste: Math.floor(targets.waste * progress),
                cost: Math.floor(targets.cost * progress),
                accuracy: Math.floor(targets.accuracy * progress),
                compliance: Math.floor(targets.compliance * progress),
            });
            if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    return (
        <div className="landing-page">
            {/* Navigation */}
            <nav className="landing-nav">
                <div className="landing-nav-container">
                    <div className="landing-logo">SmartServe</div>
                    <div className="landing-nav-buttons">
                        <button className="landing-btn-secondary" onClick={() => navigate('/login')}>Login</button>
                        <button className="landing-btn-primary" onClick={() => navigate('/register')}>Sign Up</button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="landing-hero">
                <div className="landing-hero-content">
                    <h1 className="landing-hero-title">Smarter Food Production. Less Waste. Lower Costs.</h1>
                    <div className="landing-scroll-indicator">
                        <span>Scroll to learn more</span>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path d="M12 5v14m0 0l7-7m-7 7l-7-7" stroke="currentColor" strokeWidth="2" />
                        </svg>
                    </div>
                </div>
            </section>

            {/* Mission Statement */}
            <section className="landing-mission">
                <div className="landing-container">
                    <h2>Our Goal</h2>
                    <p className="landing-mission-text">
                        SmartServe helps bulk kitchens manage food production more effectively.
                        By reducing avoidable waste, it lowers costs and improves daily operations.
                        When surplus remains, SmartServe ensures it is handled safely and responsibly.
                    </p>
                    <div className="landing-cta-buttons">
                        <button className="landing-btn-primary landing-btn-lg" onClick={() => setModalOpen(true)}>Request Demo</button>
                        <button className="landing-btn-secondary landing-btn-lg" onClick={() => setDashboardVisible(!dashboardVisible)}>
                            {dashboardVisible ? 'Hide Dashboard' : 'See Dashboard'}
                        </button>
                    </div>
                </div>
            </section>

            {/* Dashboard Preview */}
            {dashboardVisible && (
                <section className="landing-dashboard-preview">
                    <div className="landing-container">
                        <h2>Dashboard Overview</h2>
                        <div className="landing-dashboard-mockup">
                            <div className="landing-dashboard-header">
                                <div className="landing-dashboard-title">Production Analytics</div>
                                <div className="landing-dashboard-date">Last 30 Days</div>
                            </div>
                            <div className="landing-dashboard-grid">
                                {[
                                    { label: 'Total Production', value: '24,580 kg', trend: '+8.2%' },
                                    { label: 'Waste Reduced', value: '4,423 kg', trend: '-18%' },
                                    { label: 'Cost Savings', value: '₹1,24,500', trend: '-12%' },
                                    { label: 'Forecast Accuracy', value: '94.2%', trend: '+30%' },
                                ].map((card, i) => (
                                    <div key={i} className="landing-dashboard-card">
                                        <div className="landing-card-label">{card.label}</div>
                                        <div className="landing-card-value">{card.value}</div>
                                        <div className="landing-card-trend">{card.trend}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* Metrics Section */}
            <section className="landing-metrics" ref={metricsRef}>
                <div className="landing-container">
                    <h2>Proven Results Across Operations</h2>
                    <div className="landing-metrics-grid">
                        {[
                            { value: counters.waste, label: 'Average Waste Reduction' },
                            { value: counters.cost, label: 'Cost Savings' },
                            { value: counters.accuracy, label: 'Improved Production Accuracy' },
                            { value: counters.compliance, label: 'Compliant Surplus Handling' },
                        ].map((metric, i) => (
                            <div key={i} className="landing-metric-card">
                                <div className="landing-metric-value">{metric.value}<span className="landing-metric-unit">%</span></div>
                                <div className="landing-metric-label">{metric.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="landing-how-it-works">
                <div className="landing-container">
                    <h2>How It Works</h2>
                    <div className="landing-steps-grid">
                        {[
                            { num: '01', title: 'Track Production Data', desc: 'Real-time monitoring of food production, consumption patterns, and inventory levels.' },
                            { num: '02', title: 'Optimize Quantity Forecasting', desc: 'AI-powered predictions help you produce the right amount, reducing overproduction.' },
                            { num: '03', title: 'Redirect Surplus Safely', desc: 'Verified NGO network ensures compliant and responsible handling of surplus food.' },
                        ].map((step, i) => (
                            <div key={i} className="landing-step-card">
                                <div className="landing-step-number">{step.num}</div>
                                <h3>{step.title}</h3>
                                <p>{step.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Benefits */}
            <section className="landing-benefits">
                <div className="landing-container">
                    <h2>Benefits for Caterers</h2>
                    <div className="landing-benefits-grid">
                        {['Lower procurement waste', 'Better inventory control', 'Data-backed production planning', 'ESG and compliance support', 'Structured NGO coordination'].map((b, i) => (
                            <div key={i} className="landing-benefit-item">
                                <div className="landing-benefit-icon-wrapper">
                                    <svg className="landing-benefit-icon" viewBox="0 0 24 24" fill="none">
                                        <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </div>
                                <span>{b}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="landing-footer">
                <div className="landing-container">
                    <p>&copy; 2026 SmartServe. All rights reserved.</p>
                </div>
            </footer>

            {/* Demo Modal */}
            {modalOpen && (
                <div className="landing-modal" onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}>
                    <div className="landing-modal-content">
                        <button className="landing-modal-close" onClick={() => setModalOpen(false)}>&times;</button>
                        <h2>Schedule Consultation</h2>
                        <form className="landing-demo-form" onSubmit={(e) => { e.preventDefault(); alert('Thank you! We will contact you shortly.'); setModalOpen(false); }}>
                            <div className="landing-form-group">
                                <label>Name</label>
                                <input type="text" required />
                            </div>
                            <div className="landing-form-group">
                                <label>Organization</label>
                                <input type="text" required />
                            </div>
                            <div className="landing-form-group">
                                <label>Email</label>
                                <input type="email" required />
                            </div>
                            <div className="landing-form-group">
                                <label>Message</label>
                                <textarea rows="4" required></textarea>
                            </div>
                            <button type="submit" className="landing-btn-primary landing-btn-lg">Schedule Consultation</button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
