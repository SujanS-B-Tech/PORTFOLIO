/**
 * Phase 2: Recruiter-First Hero & Signature Effects
 * Modular, config-driven enhancements that preserve all existing portfolio behavior.
 */
(function () {
    'use strict';

    /**
     * Master configuration object controlling every signature feature.
     * Set any feature flag to `false` to disable it cleanly.
     */
    const DEFAULT_CONFIG = {
        features: {
            typingEffect: true,
            availabilityBadge: true,
            heroMarquee: true,
            impactCounters: true,
            fieldNotes: true,
            sectionLabels: true,
            scrollReveal: true,
            scrollProgress: true,
            hireMeButton: true,
            contactMarquee: true,
            avatarFloating: true,
            projectCaseStudies: true,
            projectTechStack: true,
            projectContribution: true,
            projectFeatureList: true,
            projectStatus: true,
            domainsMap: true,
            domainVisualization: true,
            domainFiltering: true,
            technologyDetails: true,
            projectConnections: true,
            learningStatus: true,
            recruiterQuickView: true,
            recruiterProfile: true,
            recruiterTechnicalFocus: true,
            recruiterFeaturedProjects: true,
            recruiterAchievements: true,
            recruiterProfessionalLinks: true,
            recruiterContactActions: true,
            portfolioAssistant: true,
            assistantLauncher: true,
            assistantSuggestions: true,
            assistantProjectAnswers: true,
            assistantTechnologyAnswers: true,
            assistantAchievementAnswers: true,
            assistantNavigationActions: true,
            assistantTypingIndicator: true,
            gesturePlayground: true,
            gestureCamera: true,
            gestureDetection: true,
            gestureVisualDemo: true,
            gestureFallbackControls: true,
            gestureTechnologyInfo: true,
            gestureDriveConnection: true,
            vercelAnalytics: true
        },
        typing: {
            roles: [
                'AI Engineer',
                'Data Science Developer',
                'Computer Vision Builder',
                'Hackathon Team Lead'
            ],
            typeSpeedMs: 75,
            deleteSpeedMs: 42,
            pauseAfterTypeMs: 1850,
            pauseAfterDeleteMs: 360
        },
        counterDurationMs: 1100
    };

    window.PORTFOLIO_CONFIG = window.PORTFOLIO_CONFIG || DEFAULT_CONFIG;
    window.SIGNATURE_CONFIG = window.PORTFOLIO_CONFIG;

    const reducedMotionQuery = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : { matches: false };

    let typingTimerId = null;
    let toastTimerId = null;

    function isReducedMotion() {
        return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    }

    function getFeatures() {
        return (window.PORTFOLIO_CONFIG && window.PORTFOLIO_CONFIG.features) || DEFAULT_CONFIG.features;
    }

    /**
     * Toggle visibility of optional Phase 2 DOM elements from PORTFOLIO_CONFIG.features.
     */
    function applyFeatureFlags() {
        const f = getFeatures();

        const toggleEl = (selector, enabled) => {
            document.querySelectorAll(selector).forEach(el => {
                el.classList.toggle('sig-feature-hidden', !enabled);
            });
        };

        toggleEl('#sig-nav-availability, #sig-hero-availability', f.availabilityBadge);
        toggleEl('#sig-typing-row', f.typingEffect);
        toggleEl('#sig-hero-marquee', f.heroMarquee);
        toggleEl('#sig-impact-band', f.impactCounters);
        toggleEl('#sig-field-notes', f.fieldNotes);
        toggleEl('.sig-section-label', f.sectionLabels);
        toggleEl('#sig-scroll-progress', f.scrollProgress);
        toggleEl('#sig-hire-btn', f.hireMeButton);
        toggleEl('#sig-contact-marquee', f.contactMarquee);
        toggleEl('#tab-domains', f.domainsMap);
        toggleEl('#main-nav a[href="#domains"]', f.domainsMap);
        toggleEl('#tab-playground', f.gesturePlayground);
        toggleEl('#main-nav a[href="#playground"]', f.gesturePlayground);
        toggleEl('.sig-btn[onclick*="handlePlaygroundNav"]', f.gesturePlayground);

        document.querySelectorAll('[data-sig-avatar-float]').forEach(el => {
            el.classList.toggle('sig-avatar-float', Boolean(f.avatarFloating));
        });
    }

    /**
     * Smooth typing and deleting role rotator.
     */
    function initTypingEffect(rolesOverride) {
        const f = getFeatures();
        const textEl = document.getElementById('sig-typing-text');
        if (!textEl || !f.typingEffect) return;

        if (typingTimerId) {
            clearTimeout(typingTimerId);
            typingTimerId = null;
        }

        const cfg = window.PORTFOLIO_CONFIG.typing || DEFAULT_CONFIG.typing;
        const roles = Array.isArray(rolesOverride) && rolesOverride.length ? rolesOverride : cfg.roles;

        if (isReducedMotion()) {
            textEl.textContent = roles[0];
            return;
        }

        let roleIndex = 0;
        let charIndex = roles[0].length;
        let isDeleting = false;

        textEl.textContent = roles[0];

        function tick() {
            if (!getFeatures().typingEffect || isReducedMotion()) {
                textEl.textContent = roles[0];
                return;
            }

            const currentRole = roles[roleIndex];

            if (!isDeleting) {
                if (charIndex < currentRole.length) {
                    charIndex++;
                    textEl.textContent = currentRole.slice(0, charIndex);
                    typingTimerId = setTimeout(tick, cfg.typeSpeedMs);
                } else {
                    isDeleting = true;
                    typingTimerId = setTimeout(tick, cfg.pauseAfterTypeMs);
                }
            } else {
                if (charIndex > 0) {
                    charIndex--;
                    textEl.textContent = currentRole.slice(0, charIndex);
                    typingTimerId = setTimeout(tick, cfg.deleteSpeedMs);
                } else {
                    isDeleting = false;
                    roleIndex = (roleIndex + 1) % roles.length;
                    typingTimerId = setTimeout(tick, cfg.pauseAfterDeleteMs);
                }
            }
        }

        typingTimerId = setTimeout(() => {
            isDeleting = true;
            tick();
        }, cfg.pauseAfterTypeMs);
    }

    /**
     * Animate impact counters smoothly once when visible.
     */
    function initImpactCounters() {
        const f = getFeatures();
        const band = document.getElementById('sig-impact-band');
        if (!band || !f.impactCounters) return;

        const counters = band.querySelectorAll('.sig-counter-value[data-target]');
        if (!counters.length) return;

        const setFinalValues = () => {
            counters.forEach(el => {
                const target = el.getAttribute('data-target') || '0';
                const suffix = el.getAttribute('data-suffix') || '';
                el.textContent = `${target}${suffix}`;
                el.dataset.counted = 'true';
            });
        };

        if (isReducedMotion() || !('IntersectionObserver' in window)) {
            setFinalValues();
            return;
        }

        const duration = window.PORTFOLIO_CONFIG.counterDurationMs || DEFAULT_CONFIG.counterDurationMs;

        const animateAll = () => {
            if (band.dataset.counted === 'true') return;
            band.dataset.counted = 'true';

            const startTime = performance.now();

            function step(now) {
                const elapsed = now - startTime;
                const progress = Math.min(1, elapsed / duration);
                const eased = 1 - Math.pow(1 - progress, 3);

                counters.forEach(el => {
                    const targetNum = parseInt(el.getAttribute('data-target') || '0', 10);
                    const suffix = el.getAttribute('data-suffix') || '';
                    const val = Math.round(targetNum * eased);
                    el.textContent = `${val}${suffix}`;
                    if (progress >= 1) {
                        el.textContent = `${targetNum}${suffix}`;
                        el.dataset.counted = 'true';
                    }
                });

                if (progress < 1) {
                    requestAnimationFrame(step);
                }
            }

            requestAnimationFrame(step);
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateAll();
                    observer.unobserve(band);
                }
            });
        }, { threshold: 0.25 });

        observer.observe(band);
    }

    /**
     * Top scroll progress indicator + header scrolled backdrop.
     */
    function initScrollProgressAndHeader() {
        const f = getFeatures();
        const bar = document.getElementById('sig-scroll-progress');
        const header = document.querySelector('.ui-layer header');
        let rafPending = false;

        const update = () => {
            rafPending = false;
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;

            if (bar && f.scrollProgress) {
                const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
                const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
                bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
            }

            if (header) {
                header.classList.toggle('sig-header-scrolled', scrollTop > 36);
            }
        };

        window.addEventListener('scroll', () => {
            if (!rafPending) {
                rafPending = true;
                requestAnimationFrame(update);
            }
        }, { passive: true });

        window.addEventListener('resize', () => {
            if (!rafPending) {
                rafPending = true;
                requestAnimationFrame(update);
            }
        }, { passive: true });

        update();
    }

    /**
     * Subtle 20px slide-up + fade scroll reveal using IntersectionObserver.
     */
    function initScrollReveal() {
        const f = getFeatures();
        if (!f.scrollReveal || isReducedMotion() || !('IntersectionObserver' in window)) {
            document.documentElement.classList.remove('sig-js');
            return;
        }

        document.documentElement.classList.add('sig-js');

        const targets = document.querySelectorAll([
            '.sig-counter-card',
            '#tab-about .sig-about-left',
            '#tab-about .sig-about-right',
            '#tab-project .premium-header',
            '#tab-project .project-grid .glass-card',
            '#tab-events .premium-header',
            '#tab-events .timeline-item',
            '#tab-certifications .premium-header',
            '#tab-certifications .cert-controls-wrapper',
            '#tab-achievements .premium-header',
            '#tab-achievements .achievement-story-card',
            '#tab-contact .premium-project-layout > div'
        ].join(', '));

        targets.forEach(el => el.classList.add('sig-reveal'));

        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('sig-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.08,
            rootMargin: '0px 0px -24px 0px'
        });

        targets.forEach(el => revealObserver.observe(el));
    }

    /**
     * Accessible toast notification helper.
     */
    function showSignatureToast(message, actionLabel, actionHandler) {
        const toast = document.getElementById('sig-toast');
        if (!toast) return;

        const msgEl = toast.querySelector('.sig-toast-msg');
        const btnEl = toast.querySelector('.sig-toast-action');

        if (msgEl) msgEl.textContent = message;

        if (btnEl) {
            if (actionLabel && typeof actionHandler === 'function') {
                btnEl.textContent = actionLabel;
                btnEl.style.display = 'inline-flex';
                btnEl.onclick = () => {
                    hideSignatureToast();
                    actionHandler();
                };
            } else {
                btnEl.style.display = 'none';
                btnEl.onclick = null;
            }
        }

        toast.classList.add('sig-toast--visible');
        if (toastTimerId) clearTimeout(toastTimerId);
        toastTimerId = setTimeout(hideSignatureToast, 5000);
    }

    function hideSignatureToast() {
        const toast = document.getElementById('sig-toast');
        if (toast) toast.classList.remove('sig-toast--visible');
    }

    /**
     * Hero "Play With My Hand" navigation (Phase 7 Playground or graceful fallback).
     */
    window.handlePlaygroundNav = function () {
        const playgroundSection = document.getElementById('tab-playground') || document.getElementById('playground');
        if (playgroundSection && typeof window.navigateToSection === 'function') {
            window.navigateToSection('playground');
            return;
        }
        showSignatureToast(
            'Interactive GestureDrive X Playground launches in Phase 7. Preview the Student Expo showcase now.',
            'View Expo Demo',
            () => {
                if (typeof window.navigateToSection === 'function') {
                    window.navigateToSection('events');
                }
            }
        );
    };

    /**
     * Sticky "Hire Me" button action (Recruiter Quick View when available, else Contact).
     */
    function initHireMeButton() {
        const btn = document.getElementById('sig-hire-btn');
        if (!btn) return;

        btn.addEventListener('click', () => {
            if (typeof window.openRecruiterQuickView === 'function') {
                window.openRecruiterQuickView();
            } else if (typeof window.navigateToSection === 'function') {
                window.navigateToSection('contact');
            }
        });

        // Hide sticky button while any modal is open so it never overlaps modal controls
        if ('MutationObserver' in window) {
            const syncModalState = () => {
                const hasActiveModal = Boolean(document.querySelector('.modal-overlay.active'));
                document.body.classList.toggle('sig-modal-open', hasActiveModal);
            };
            const modalObserver = new MutationObserver(syncModalState);
            document.querySelectorAll('.modal-overlay').forEach(modal => {
                modalObserver.observe(modal, { attributes: true, attributeFilter: ['class'] });
            });
            syncModalState();
        }
    }

    /**
     * Optional hydration from data/profile.json (non-blocking, preserves fallback DOM).
     */
    function loadProfileData() {
        if (!window.fetch) return;
        fetch('data/profile.json')
            .then(res => (res.ok ? res.json() : null))
            .then(data => {
                if (!data) return;
                window.PROFILE_DATA = data;
                if (Array.isArray(data.typingRoles) && data.typingRoles.length) {
                    window.PORTFOLIO_CONFIG.typing.roles = data.typingRoles;
                    if (isReducedMotion()) {
                        const textEl = document.getElementById('sig-typing-text');
                        if (textEl) textEl.textContent = data.typingRoles[0];
                    }
                }
            })
            .catch(() => {
                // Graceful fallback to inline DOM defaults
            });
    }

    window.applySignatureConfig = function () {
        applyFeatureFlags();
        initTypingEffect();
        if (typeof window.applyProjectsConfig === 'function') {
            window.applyProjectsConfig();
        }
        if (typeof window.applyDomainsConfig === 'function') {
            window.applyDomainsConfig();
        }
        if (typeof window.applyRecruiterConfig === 'function') {
            window.applyRecruiterConfig();
        }
        if (typeof window.applyAssistantConfig === 'function') {
            window.applyAssistantConfig();
        }
        if (typeof window.applyPlaygroundConfig === 'function') {
            window.applyPlaygroundConfig();
        }
        initVercelAnalytics();
    };

    /**
     * Load official Vercel Web Analytics only when enabled in config and deployed outside localhost.
     */
    function initVercelAnalytics() {
        const f = getFeatures();
        if (!f.vercelAnalytics) return;

        window.va = window.va || function () {
            (window.vaq = window.vaq || []).push(arguments);
        };

        const host = window.location.hostname;
        if (!host || host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:') {
            return;
        }

        if (document.querySelector('script[src="/_vercel/insights/script.js"]')) return;
        const script = document.createElement('script');
        script.defer = true;
        script.src = '/_vercel/insights/script.js';
        document.head.appendChild(script);
    }

    /**
     * Accessible Contact section email copy button handler.
     */
    function initContactCopyButton() {
        const copyBtn = document.getElementById('p8-copy-email-btn');
        if (!copyBtn) return;

        copyBtn.addEventListener('click', () => {
            const email = copyBtn.getAttribute('data-copy-email') || 'sujannotagain@gmail.com';
            const notifyCopied = () => {
                copyBtn.textContent = 'Email Copied ✓';
                showSignatureToast(`Copied ${email} to clipboard.`);
                setTimeout(() => {
                    copyBtn.textContent = 'Copy Email Address';
                }, 2600);
            };

            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(email).then(notifyCopied).catch(() => {
                    fallbackCopy(email);
                    notifyCopied();
                });
            } else {
                fallbackCopy(email);
                notifyCopied();
            }
        });

        function fallbackCopy(text) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (e) { /* noop */ }
            document.body.removeChild(ta);
        }
    }

    function init() {
        applyFeatureFlags();
        initTypingEffect();
        initImpactCounters();
        initScrollProgressAndHeader();
        initScrollReveal();
        initHireMeButton();
        initContactCopyButton();
        initVercelAnalytics();
        loadProfileData();

        if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
            reducedMotionQuery.addEventListener('change', () => {
                initTypingEffect();
                if (isReducedMotion()) {
                    document.documentElement.classList.remove('sig-js');
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
