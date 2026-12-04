/**
 * Phase 5: Recruiter Quick View
 * Accessible, single-screen candidate overview reusing data/profile.json,
 * data/projects.json, data/domains.json, and existing portfolio modals/navigation.
 */
(function () {
    'use strict';

    const DEFAULT_FLAGS = {
        recruiterQuickView: true,
        recruiterProfile: true,
        recruiterTechnicalFocus: true,
        recruiterFeaturedProjects: true,
        recruiterAchievements: true,
        recruiterProfessionalLinks: true,
        recruiterContactActions: true
    };

    const FEATURED_PROJECT_IDS = ['agroneon', 'sevasakshi', 'telehealth'];

    const PORTFOLIO_URL = 'https://portfolio-five-chi-sfn6zmbqal.vercel.app/';

    const STATUS_BADGE = {
        applied: { symbol: '●', label: 'Applied in Projects', cls: 'dom-status--applied' },
        learning: { symbol: '◆', label: 'Currently Learning', cls: 'dom-status--learning' },
        exploring: { symbol: '◌', label: 'Exploring', cls: 'dom-status--exploring' }
    };

    let profileData = null;
    let projectsData = null;
    let domainsData = null;
    let lastTriggerEl = null;
    let restoreFocusOnClose = true;

    function getFeatures() {
        const f = (window.PORTFOLIO_CONFIG && window.PORTFOLIO_CONFIG.features) || {};
        return Object.assign({}, DEFAULT_FLAGS, f);
    }

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getProfile() {
        return window.PROFILE_DATA || profileData || {
            name: 'Sujan S',
            role: 'AI & Data Science Developer',
            tagline: 'From ideas to working products — I build, learn, and innovate.',
            availability: {
                status: 'Open to Internships',
                support: 'Available for Remote Opportunities'
            },
            fieldNotes: {
                base: 'Coimbatore, Tamil Nadu, India',
                studying: '2nd Year, AI & Data Science Department — VSB College of Engineering and Technical Campus',
                team: 'TECH NEON'
            },
            links: {
                resume: 'https://drive.google.com/file/d/1yzV1KXLF7iByRRGxSNZ_l84FEN7-QnHS/view?usp=sharing',
                email: 'sujannotagain@gmail.com',
                github: 'https://github.com/SujanS-B-Tech',
                linkedin: 'https://www.linkedin.com/in/sujans-b-tech/',
                leetcode: 'https://leetcode.com/u/SujanS_B-Tech/'
            }
        };
    }

    function getProjects() {
        const list = window.PROJECTS_DATA || projectsData;
        return Array.isArray(list) ? list : [];
    }

    function getDomains() {
        const dom = window.DOMAINS_DATA || domainsData;
        return dom && Array.isArray(dom.domains) ? dom.domains : [];
    }

    function buildProfileSection(profile) {
        const fn = profile.fieldNotes || {};
        const avail = profile.availability || {};

        return `
            <section class="rqv-section" aria-labelledby="rqv-sec-profile">
                <div class="rqv-sec-head">
                    <h3 id="rqv-sec-profile" class="rqv-sec-title">Profile Snapshot</h3>
                </div>
                <div class="rqv-profile-card">
                    <div class="rqv-avatar-wrap">
                        <img src="assets/avatar.jpg" alt="Sujan S portrait" loading="lazy" decoding="async" width="768" height="991">
                    </div>
                    <dl class="rqv-snapshot-grid">
                        <div class="rqv-kv">
                            <dt>Name</dt>
                            <dd>${escapeHtml(profile.name || 'Sujan S')}</dd>
                        </div>
                        <div class="rqv-kv">
                            <dt>Education</dt>
                            <dd>2nd Year, AI &amp; Data Science</dd>
                        </div>
                        <div class="rqv-kv rqv-kv--wide">
                            <dt>Institution</dt>
                            <dd>VSB College of Engineering and Technical Campus</dd>
                        </div>
                        <div class="rqv-kv">
                            <dt>Location</dt>
                            <dd>${escapeHtml(fn.base || profile.location || 'Coimbatore, Tamil Nadu, India')}</dd>
                        </div>
                        <div class="rqv-kv">
                            <dt>Team</dt>
                            <dd>${escapeHtml(fn.team || 'TECH NEON')}</dd>
                        </div>
                        <div class="rqv-kv">
                            <dt>Opportunity</dt>
                            <dd>${escapeHtml(avail.status || 'Open to Internships')}</dd>
                        </div>
                        <div class="rqv-kv">
                            <dt>Work Preference</dt>
                            <dd>Remote</dd>
                        </div>
                    </dl>
                </div>
            </section>
        `;
    }

    function buildTechnicalFocusSection(domains) {
        if (!domains.length) return '';

        const cardsHtml = domains.map(domain => {
            const st = STATUS_BADGE[domain.learningStatus] || STATUS_BADGE.learning;
            const techs = (domain.technologies || []).slice(0, 4).map(t =>
                `<span class="rqv-tech-chip">${escapeHtml(t.name)}</span>`
            ).join('');

            return `
                <div class="rqv-domain-item">
                    <div class="rqv-domain-top">
                        <span class="rqv-domain-name">${escapeHtml(domain.shortName || domain.name)}</span>
                        <span class="dom-node-status ${st.cls}"><span aria-hidden="true">${st.symbol}</span> ${escapeHtml(st.label)}</span>
                    </div>
                    <div class="rqv-domain-techs">${techs}</div>
                </div>
            `;
        }).join('');

        return `
            <section class="rqv-section" aria-labelledby="rqv-sec-domains">
                <div class="rqv-sec-head">
                    <h3 id="rqv-sec-domains" class="rqv-sec-title">Technical Focus</h3>
                    <button type="button" class="rqv-link-btn" data-rqv-nav="domains">
                        View Technical Domains <span aria-hidden="true">→</span>
                    </button>
                </div>
                <div class="rqv-domains-grid">${cardsHtml}</div>
            </section>
        `;
    }

    function buildFeaturedProjectsSection(projects) {
        const picked = [];
        FEATURED_PROJECT_IDS.forEach(id => {
            const match = projects.find(p => p.id === id);
            if (match && picked.length < 3) picked.push(match);
        });
        if (!picked.length && projects.length) {
            projects.slice(0, 3).forEach(p => picked.push(p));
        }
        if (!picked.length) return '';

        const cardsHtml = picked.map(proj => `
            <article class="rqv-project-card">
                <div class="rqv-project-top">
                    <span class="rqv-project-cat">${escapeHtml(proj.category)}</span>
                    <span class="status-badge ${escapeHtml(proj.badgeClass || 'status-blue')} rqv-status-compact">${escapeHtml(proj.status)}</span>
                </div>
                <h4 class="rqv-project-title">${escapeHtml(proj.name)}</h4>
                <p class="rqv-project-summary">${escapeHtml(proj.summary)}</p>
                <div class="rqv-project-footer">
                    <button type="button" class="rqv-action-pill" data-rqv-modal="${escapeHtml(proj.modalId)}">
                        View Case Study <span aria-hidden="true">→</span>
                    </button>
                    ${proj.repositoryUrl ? `<a href="${escapeHtml(proj.repositoryUrl)}" target="_blank" rel="noopener noreferrer" class="rqv-repo-link">GitHub ↗</a>` : ''}
                </div>
            </article>
        `).join('');

        return `
            <section class="rqv-section" aria-labelledby="rqv-sec-projects">
                <div class="rqv-sec-head">
                    <h3 id="rqv-sec-projects" class="rqv-sec-title">Featured Projects (3)</h3>
                    <button type="button" class="rqv-link-btn" data-rqv-nav="project">
                        View All Projects <span aria-hidden="true">→</span>
                    </button>
                </div>
                <div class="rqv-projects-grid">${cardsHtml}</div>
            </section>
        `;
    }

    function buildAchievementsSection() {
        return `
            <section class="rqv-section" aria-labelledby="rqv-sec-proof">
                <div class="rqv-sec-head">
                    <h3 id="rqv-sec-proof" class="rqv-sec-title">Achievements &amp; Proof</h3>
                    <button type="button" class="rqv-link-btn" data-rqv-nav="achievements">
                        View Achievements <span aria-hidden="true">→</span>
                    </button>
                </div>
                <div class="rqv-proof-grid">
                    <div class="rqv-proof-item">
                        <div class="rqv-proof-val">35</div>
                        <div class="rqv-proof-label">Verified Credentials (Oxford, Google, Microsoft, IBM, Infosys, Vanderbilt, Udemy, GUVI/AWS)</div>
                        <button type="button" class="rqv-proof-btn" data-rqv-nav="certificate">View Credentials →</button>
                    </div>
                    <div class="rqv-proof-item">
                        <div class="rqv-proof-val">5/6</div>
                        <div class="rqv-proof-label">TCS CodeVita Season 14 Problems Solved in Python 3</div>
                        <button type="button" class="rqv-proof-btn" data-rqv-modal="modal-codevita-achievement">Inspect Evidence →</button>
                    </div>
                    <div class="rqv-proof-item">
                        <div class="rqv-proof-val">2</div>
                        <div class="rqv-proof-label">Completed Internships (Triarch AI &amp; ML; Nxtsync DSA)</div>
                        <button type="button" class="rqv-proof-btn" data-rqv-cert-filter="internships-completed">View Internships →</button>
                    </div>
                    <div class="rqv-proof-item">
                        <div class="rqv-proof-val">IBM</div>
                        <div class="rqv-proof-label">IBM SkillsBuild LinkedIn Engagement on Prompt Engineering Credential</div>
                        <button type="button" class="rqv-proof-btn" data-rqv-modal="modal-ibm-achievement">View Recognition →</button>
                    </div>
                </div>
            </section>
        `;
    }

    function buildLinksAndContactSection(profile, features) {
        const links = profile.links || {};
        const resumeUrl = links.resume || 'https://drive.google.com/file/d/1yzV1KXLF7iByRRGxSNZ_l84FEN7-QnHS/view?usp=sharing';
        const email = links.email || 'sujannotagain@gmail.com';
        const githubUrl = links.github || 'https://github.com/SujanS-B-Tech';
        const linkedinUrl = links.linkedin || 'https://www.linkedin.com/in/sujans-b-tech/';
        const leetcodeUrl = links.leetcode || 'https://leetcode.com/SujanS_B-Tech';

        const profLinksHtml = features.recruiterProfessionalLinks
            ? `<div class="rqv-links-col">
                    <h3 class="rqv-sec-title">Professional Links</h3>
                    <div class="rqv-links-list">
                        <a href="${escapeHtml(resumeUrl)}" target="_blank" rel="noopener noreferrer" class="rqv-ext-link rqv-ext-link--primary">Download Resume (PDF) ↗</a>
                        <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" class="rqv-ext-link">GitHub — SujanS-B-Tech ↗</a>
                        <a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer" class="rqv-ext-link">LinkedIn — sujans-b-tech ↗</a>
                        <a href="${escapeHtml(leetcodeUrl)}" target="_blank" rel="noopener noreferrer" class="rqv-ext-link">LeetCode — SujanS_B-Tech ↗</a>
                        <a href="${escapeHtml(PORTFOLIO_URL)}" target="_blank" rel="noopener noreferrer" class="rqv-ext-link">Portfolio Live URL ↗</a>
                    </div>
               </div>`
            : '';

        const whatsappHtml = links.whatsapp
            ? `<a href="https://wa.me/${escapeHtml(String(links.whatsapp).replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener noreferrer" class="rqv-ext-link">WhatsApp ↗</a>`
            : '';

        const contactHtml = features.recruiterContactActions
            ? `<div class="rqv-links-col">
                    <h3 class="rqv-sec-title">Contact Actions</h3>
                    <div class="rqv-links-list">
                        <a href="mailto:${escapeHtml(email)}" class="rqv-ext-link rqv-ext-link--primary">Email: ${escapeHtml(email)} ↗</a>
                        <button type="button" class="rqv-ext-link rqv-ext-btn" data-rqv-nav="contact">Open Contact Section →</button>
                        ${whatsappHtml}
                    </div>
               </div>`
            : '';

        if (!profLinksHtml && !contactHtml) return '';

        return `
            <section class="rqv-section rqv-bottom-grid" aria-label="Professional links and contact actions">
                ${profLinksHtml}
                ${contactHtml}
            </section>
        `;
    }

    function renderQuickView() {
        const container = document.getElementById('rqv-dynamic-body');
        if (!container) return;

        const features = getFeatures();
        const profile = getProfile();
        const projects = getProjects();
        const domains = getDomains();

        const parts = [];
        if (features.recruiterProfile) parts.push(buildProfileSection(profile));
        if (features.recruiterTechnicalFocus) parts.push(buildTechnicalFocusSection(domains));
        if (features.recruiterFeaturedProjects) parts.push(buildFeaturedProjectsSection(projects));
        if (features.recruiterAchievements) parts.push(buildAchievementsSection());
        if (features.recruiterProfessionalLinks || features.recruiterContactActions) {
            parts.push(buildLinksAndContactSection(profile, features));
        }

        container.innerHTML = parts.join('');
    }

    function applyEntryVisibility() {
        const enabled = Boolean(getFeatures().recruiterQuickView);
        ['rqv-header-btn', 'rqv-hero-btn'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('sig-feature-hidden', !enabled);
        });

        const modal = document.getElementById('modal-recruiter-quick-view');
        if (!enabled && modal && modal.classList.contains('active')) {
            closeRecruiterQuickView(false);
        }
    }

    function getFocusableInsideModal(modal) {
        return Array.from(modal.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )).filter(el => el.offsetParent !== null && getComputedStyle(el).display !== 'none');
    }

    function openRecruiterQuickView(triggerEl) {
        const features = getFeatures();
        if (!features.recruiterQuickView) {
            if (typeof window.navigateToSection === 'function') {
                window.navigateToSection('contact');
            }
            return;
        }

        const modal = document.getElementById('modal-recruiter-quick-view');
        if (!modal) return;

        lastTriggerEl = triggerEl || document.activeElement;
        restoreFocusOnClose = true;

        renderQuickView();

        if (typeof window.openModal === 'function') {
            window.openModal('modal-recruiter-quick-view');
        } else {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        const closeBtn = modal.querySelector('.modal-close');
        if (closeBtn) {
            requestAnimationFrame(() => closeBtn.focus());
        }
    }

    function closeRecruiterQuickView(shouldRestoreFocus = true) {
        restoreFocusOnClose = shouldRestoreFocus;
        const modal = document.getElementById('modal-recruiter-quick-view');
        if (!modal) return;

        if (typeof window.closeModal === 'function') {
            window.closeModal(null, 'modal-recruiter-quick-view');
        } else {
            modal.classList.remove('active');
            if (!document.querySelector('.modal-overlay.active')) {
                document.body.style.overflow = '';
            }
        }
    }

    function handleModalActions(e) {
        const modal = document.getElementById('modal-recruiter-quick-view');
        if (!modal) return;

        const navBtn = e.target.closest('[data-rqv-nav]');
        if (navBtn) {
            const target = navBtn.getAttribute('data-rqv-nav');
            closeRecruiterQuickView(false);
            if (target && typeof window.navigateToSection === 'function') {
                window.navigateToSection(target);
            }
            return;
        }

        const certFilterBtn = e.target.closest('[data-rqv-cert-filter]');
        if (certFilterBtn) {
            const filterVal = certFilterBtn.getAttribute('data-rqv-cert-filter');
            closeRecruiterQuickView(false);
            const targetFilterBtn = document.querySelector(`.cert-filter-btn[data-filter="${filterVal}"]`);
            if (targetFilterBtn) targetFilterBtn.click();
            if (typeof window.navigateToSection === 'function') {
                window.navigateToSection('certificate');
            }
            return;
        }

        const modalBtn = e.target.closest('[data-rqv-modal]');
        if (modalBtn) {
            const targetModalId = modalBtn.getAttribute('data-rqv-modal');
            closeRecruiterQuickView(false);
            if (targetModalId && typeof window.openModal === 'function') {
                window.openModal(targetModalId);
            }
        }
    }

    function setupFocusAndCloseReturn() {
        const modal = document.getElementById('modal-recruiter-quick-view');
        if (!modal) return;

        // Trap Tab focus cleanly inside the Quick View modal while open
        modal.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab' || !modal.classList.contains('active')) return;
            const focusable = getFocusableInsideModal(modal);
            if (!focusable.length) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });

        // Return focus to opener whenever Quick View transitions from active -> inactive
        if ('MutationObserver' in window) {
            let wasActive = modal.classList.contains('active');
            const obs = new MutationObserver(() => {
                const isActive = modal.classList.contains('active');
                if (wasActive && !isActive) {
                    if (restoreFocusOnClose && lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
                        lastTriggerEl.focus();
                    }
                    restoreFocusOnClose = true;
                }
                wasActive = isActive;
            });
            obs.observe(modal, { attributes: true, attributeFilter: ['class'] });
        }

        const bodyEl = document.getElementById('rqv-dynamic-body');
        if (bodyEl) {
            bodyEl.addEventListener('click', handleModalActions);
        }
    }

    function loadMissingData() {
        if (!window.fetch) return;
        const fetches = [];
        if (!window.PROFILE_DATA) {
            fetches.push(
                fetch('data/profile.json')
                    .then(r => (r.ok ? r.json() : null))
                    .then(d => { if (d) profileData = d; })
                    .catch(() => {})
            );
        }
        if (!window.PROJECTS_DATA) {
            fetches.push(
                fetch('data/projects.json')
                    .then(r => (r.ok ? r.json() : null))
                    .then(d => { if (Array.isArray(d)) projectsData = d; })
                    .catch(() => {})
            );
        }
        if (!window.DOMAINS_DATA) {
            fetches.push(
                fetch('data/domains.json')
                    .then(r => (r.ok ? r.json() : null))
                    .then(d => { if (d) domainsData = d; })
                    .catch(() => {})
            );
        }

        if (fetches.length) {
            Promise.all(fetches).then(() => {
                const modal = document.getElementById('modal-recruiter-quick-view');
                if (modal && modal.classList.contains('active')) {
                    renderQuickView();
                }
            });
        }
    }

    window.openRecruiterQuickView = openRecruiterQuickView;
    window.closeRecruiterQuickView = closeRecruiterQuickView;
    window.applyRecruiterConfig = function () {
        applyEntryVisibility();
        const modal = document.getElementById('modal-recruiter-quick-view');
        if (modal && modal.classList.contains('active')) {
            renderQuickView();
        }
    };

    function init() {
        applyEntryVisibility();
        setupFocusAndCloseReturn();
        loadMissingData();

        const headerBtn = document.getElementById('rqv-header-btn');
        if (headerBtn) {
            headerBtn.addEventListener('click', () => openRecruiterQuickView(headerBtn));
        }

        const heroBtn = document.getElementById('rqv-hero-btn');
        if (heroBtn) {
            heroBtn.addEventListener('click', () => openRecruiterQuickView(heroBtn));
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
