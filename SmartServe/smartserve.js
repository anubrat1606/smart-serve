// Counter animation for metrics
function animateCounter(element) {
    const target = parseInt(element.getAttribute('data-target'));
    const duration = 2500;
    const increment = target / (duration / 16);
    let current = 0;

    const updateCounter = () => {
        current += increment;
        if (current < target) {
            element.textContent = Math.floor(current);
            requestAnimationFrame(updateCounter);
        } else {
            element.textContent = target;
        }
    };

    updateCounter();
}

// Intersection Observer for metrics animation
const observerOptions = {
    threshold: 0.3,
    rootMargin: '0px'
};

const metricsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const metricValues = entry.target.querySelectorAll('.metric-value');
            metricValues.forEach((value, index) => {
                setTimeout(() => {
                    if (value.textContent === '0') {
                        animateCounter(value);
                    }
                }, index * 150);
            });
            metricsObserver.unobserve(entry.target);
        }
    });
}, observerOptions);

// Observe metrics section
const metricsSection = document.querySelector('.metrics');
if (metricsSection) {
    metricsObserver.observe(metricsSection);
}

// Animate elements on scroll
const fadeInObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll('.step-card, .benefit-item').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'all 0.6s ease';
    fadeInObserver.observe(el);
});

// Dashboard toggle
const seeDashboardBtn = document.getElementById('seeDashboardBtn');
const dashboardPreview = document.getElementById('dashboardPreview');

seeDashboardBtn.addEventListener('click', () => {
    dashboardPreview.classList.toggle('active');
    
    if (dashboardPreview.classList.contains('active')) {
        seeDashboardBtn.textContent = 'Hide Dashboard';
        // Smooth scroll to dashboard
        setTimeout(() => {
            dashboardPreview.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    } else {
        seeDashboardBtn.textContent = 'See Dashboard';
    }
});

// Modal functionality
const requestDemoBtn = document.getElementById('requestDemoBtn');
const demoModal = document.getElementById('demoModal');
const closeModal = document.getElementById('closeModal');
const demoForm = document.getElementById('demoForm');

requestDemoBtn.addEventListener('click', () => {
    demoModal.classList.add('active');
    document.body.style.overflow = 'hidden';
});

closeModal.addEventListener('click', () => {
    demoModal.classList.remove('active');
    document.body.style.overflow = 'auto';
});

// Close modal on outside click
demoModal.addEventListener('click', (e) => {
    if (e.target === demoModal) {
        demoModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
});

// Form submission
demoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('name').value,
        organization: document.getElementById('organization').value,
        email: document.getElementById('email').value,
        message: document.getElementById('message').value
    };
    
    console.log('Demo request submitted:', formData);
    
    // Show success message
    alert('Thank you! We will contact you shortly to schedule a consultation.');
    
    // Reset form and close modal
    demoForm.reset();
    demoModal.classList.remove('active');
    document.body.style.overflow = 'auto';
});

// Login/Signup buttons (placeholder functionality)
document.getElementById('loginBtn').addEventListener('click', () => {
    alert('Login functionality would redirect to authentication page');
});

document.getElementById('signupBtn').addEventListener('click', () => {
    alert('Sign up functionality would redirect to registration page');
});

// Smooth scroll for all anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// Navbar scroll effect
let lastScroll = 0;
const navbar = document.querySelector('.navbar');

window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (currentScroll > 100) {
        navbar.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.12)';
        navbar.style.background = 'rgba(255, 255, 255, 0.95)';
    } else {
        navbar.style.boxShadow = 'none';
        navbar.style.background = 'rgba(255, 255, 255, 0.8)';
    }
    
    lastScroll = currentScroll;
});

// Add smooth reveal animation to hero
window.addEventListener('load', () => {
    document.querySelector('.hero-title').style.animation = 'fadeInUp 1s ease forwards';
});

// Parallax effect for hero
document.addEventListener('mousemove', (e) => {
    const hero = document.querySelector('.hero');
    if (!hero) return;
    
    const mouseX = e.clientX / window.innerWidth;
    const mouseY = e.clientY / window.innerHeight;
    
    const moveX = (mouseX - 0.5) * 20;
    const moveY = (mouseY - 0.5) * 20;
    
    hero.style.backgroundPosition = `${50 + moveX}% ${50 + moveY}%`;
});
