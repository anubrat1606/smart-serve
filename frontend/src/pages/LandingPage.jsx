import { Link } from 'react-router-dom';
import { FiArrowRight, FiCheckCircle, FiTruck, FiBarChart2, FiShield, FiHeart, FiUsers } from 'react-icons/fi';
import { useState, useEffect } from 'react';

const STATS = [
    { label: 'Meals Saved', end: 12400, icon: '🍽️' },
    { label: 'Kitchens Active', end: 86, icon: '👨‍🍳' },
    { label: 'NGOs Connected', end: 42, icon: '🤝' },
    { label: 'CO₂ Saved (kg)', end: 31000, icon: '🌱' },
];

function AnimatedCounter({ end, duration = 2000 }) {
    const [count, setCount] = useState(0);
    useEffect(() => {
        let start = 0;
        const step = end / (duration / 16);
        const timer = setInterval(() => {
            start += step;
            if (start >= end) { setCount(end); clearInterval(timer); }
            else setCount(Math.floor(start));
        }, 16);
        return () => clearInterval(timer);
    }, [end, duration]);
    return <span>{count.toLocaleString()}</span>;
}

const STEPS = [
    { icon: '📋', title: 'Log Food', desc: 'Kitchens log daily cooked quantities and track leftover food in real time.' },
    { icon: '🔬', title: 'AI Safety Check', desc: 'Our ML classifier analyzes food type, storage, and time to determine safety.' },
    { icon: '📡', title: 'Auto-Match NGOs', desc: 'Surplus is instantly matched to the nearest NGO based on distance and capacity.' },
    { icon: '🚚', title: 'Track Pickup', desc: 'Live GPS tracking of volunteer pickups with photo proof of delivery.' },
];

const FEATURES = [
    { icon: <FiBarChart2 />, title: 'Smart Analytics', desc: 'AI-powered waste trend analysis, cost loss tracking, and cooking quantity suggestions.' },
    { icon: <FiShield />, title: 'Safety Classifier', desc: 'Multi-factor ML model scores food safety using temperature, time decay, and storage conditions.' },
    { icon: <FiTruck />, title: 'Live Tracking', desc: 'Real-time GPS tracking of volunteer pickups on an interactive map.' },
    { icon: <FiHeart />, title: 'Carbon Calculator', desc: 'Track CO₂ emissions saved by redistributing food instead of sending it to landfill.' },
    { icon: <FiUsers />, title: 'NGO Matching', desc: 'Geo-proximity algorithm with Haversine distance finds the closest available NGO.' },
    { icon: <FiCheckCircle />, title: 'Photo Proof', desc: 'Delivery verification with timestamped photo uploads and digital confirmations.' },
];

export default function LandingPage() {
    return (
        <div className="landing">
            {/* Nav */}
            <nav className="landing-nav">
                <div className="landing-nav-inner">
                    <span className="navbar-brand"><span className="brand-icon">🍽️</span> <span className="brand-text">SmartServe</span></span>
                    <div className="landing-nav-links">
                        <Link to="/login" className="btn-ghost">Sign In</Link>
                        <Link to="/register" className="btn-primary btn-sm">Get Started <FiArrowRight /></Link>
                    </div>
                </div>
            </nav>

            {/* Hero */}
            <section className="landing-hero">
                <div className="hero-badge">🌍 Fighting Food Waste with Technology</div>
                <h1>Turn Surplus Food Into<br /><span className="hero-gradient">Community Impact</span></h1>
                <p className="hero-sub">SmartServe connects commercial kitchens with NGOs to redistribute surplus food safely — powered by AI safety classification, real-time tracking, and smart analytics.</p>
                <div className="hero-actions">
                    <Link to="/register" className="btn-primary">Start Free <FiArrowRight /></Link>
                    <a href="#how-it-works" className="btn-secondary">See How It Works</a>
                </div>
            </section>

            {/* Stats */}
            <section className="landing-stats">
                {STATS.map(s => (
                    <div key={s.label} className="landing-stat">
                        <span className="landing-stat-icon">{s.icon}</span>
                        <span className="landing-stat-value"><AnimatedCounter end={s.end} /></span>
                        <span className="landing-stat-label">{s.label}</span>
                    </div>
                ))}
            </section>

            {/* How It Works */}
            <section className="landing-section" id="how-it-works">
                <h2 className="section-heading">How It Works</h2>
                <p className="section-sub">From kitchen to community in four simple steps</p>
                <div className="steps-grid">
                    {STEPS.map((s, i) => (
                        <div key={i} className="step-card">
                            <div className="step-number">{i + 1}</div>
                            <div className="step-icon">{s.icon}</div>
                            <h3>{s.title}</h3>
                            <p>{s.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Features */}
            <section className="landing-section landing-section-alt">
                <h2 className="section-heading">Powerful Features</h2>
                <p className="section-sub">Everything you need to reduce food waste at scale</p>
                <div className="features-grid">
                    {FEATURES.map((f, i) => (
                        <div key={i} className="feature-card">
                            <div className="feature-icon">{f.icon}</div>
                            <h3>{f.title}</h3>
                            <p>{f.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA */}
            <section className="landing-cta">
                <h2>Ready to Make a Difference?</h2>
                <p>Join hundreds of kitchens and NGOs already reducing food waste with SmartServe.</p>
                <div className="hero-actions">
                    <Link to="/register" className="btn-primary">Create Free Account <FiArrowRight /></Link>
                    <Link to="/login" className="btn-secondary">Sign In</Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="landing-footer">
                <p>© 2026 SmartServe — Reducing food waste, one meal at a time. Built with ❤️</p>
            </footer>
        </div>
    );
}
