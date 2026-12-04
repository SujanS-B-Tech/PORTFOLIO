/**
 * Phase 3: Project Cards Become Mini Case Studies
 * Single source of truth hydrated from data/projects.json,
 * controlled via window.PORTFOLIO_CONFIG.features.
 */
(function () {
    'use strict';

    const DEFAULT_FLAGS = {
        projectCaseStudies: true,
        projectTechStack: true,
        projectContribution: true,
        projectFeatureList: true,
        projectStatus: true
    };

    const originalCardsHtml = new Map();
    const originalModalsHtml = new Map();
    const originalHeaderHtml = new Map();
    let activeFilter = 'all';
    let loadedProjects = null;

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

    function snapshotOriginals() {
        document.querySelectorAll('#tab-project .project-grid .glass-card[data-project-id]').forEach(card => {
            const id = card.getAttribute('data-project-id');
            const info = card.querySelector('.card-info');
            if (id && info && !originalCardsHtml.has(id)) {
                originalCardsHtml.set(id, info.innerHTML);
            }
        });

        ['modal-agroneon', 'modal-dayflow', 'modal-saferoute', 'modal-telehealth', 'modal-sevasakshi', 'modal-satyarang'].forEach(modalId => {
            const modal = document.getElementById(modalId);
            if (!modal) return;
            const body = modal.querySelector('.modal-body');
            const header = modal.querySelector('.modal-header');
            if (body && !originalModalsHtml.has(modalId)) {
                originalModalsHtml.set(modalId, body.innerHTML);
            }
            if (header && !originalHeaderHtml.has(modalId)) {
                originalHeaderHtml.set(modalId, header.innerHTML);
            }
        });
    }

    function restoreOriginals() {
        originalCardsHtml.forEach((html, id) => {
            const card = document.querySelector(`#tab-project .project-grid .glass-card[data-project-id="${id}"]`);
            const info = card && card.querySelector('.card-info');
            if (info) info.innerHTML = html;
        });

        originalModalsHtml.forEach((html, modalId) => {
            const modal = document.getElementById(modalId);
            const body = modal && modal.querySelector('.modal-body');
            if (body) body.innerHTML = html;
        });

        originalHeaderHtml.forEach((html, modalId) => {
            const modal = document.getElementById(modalId);
            const header = modal && modal.querySelector('.modal-header');
            if (header) header.innerHTML = html;
        });
    }

    /**
     * Render each project card as a scannable mini case study.
     */
    function renderCards(projects, features) {
        projects.forEach(project => {
            const card = document.querySelector(`#tab-project .project-grid .glass-card[data-project-id="${project.id}"]`);
            if (!card) return;

            card.setAttribute('data-filter-tags', (project.filterTags || []).join(' '));

            const exploreBtn = card.querySelector('.hover-overlay .explore-btn');
            if (exploreBtn) {
                exploreBtn.textContent = features.projectCaseStudies ? 'View Case Study ↗' : 'View Details ↗';
            }

            const info = card.querySelector('.card-info');
            if (!info) return;

            const statusHtml = features.projectStatus && project.status
                ? `<span class="status-badge ${escapeHtml(project.badgeClass || 'status-blue')} p3-status-badge">${escapeHtml(project.status)}</span>`
                : '';

            const categoryHtml = project.category
                ? `<span class="p3-card-category">${escapeHtml(project.category)}</span>`
                : '';

            const techBadges = (project.cardTech || []).slice(0, 4).map(tech =>
                `<span class="glass-badge">${escapeHtml(tech)}</span>`
            ).join('');

            const techBlockHtml = features.projectTechStack && techBadges
                ? `<div class="p3-card-section p3-tech-block">
                        <div class="p3-mini-label">Tech Stack</div>
                        <div class="badge-container p3-card-badges">${techBadges}</div>
                   </div>`
                : '';

            const roleText = project.contribution && project.contribution.cardIndicator
                ? project.contribution.cardIndicator
                : '';

            const contribHtml = features.projectContribution && roleText
                ? `<div class="p3-card-section p3-contrib-block">
                        <div class="p3-mini-label">Role</div>
                        <div class="p3-card-role">${escapeHtml(roleText)}</div>
                   </div>`
                : '';

            const demoActionHtml = project.demoUrl
                ? `<a href="${escapeHtml(project.demoUrl)}" target="_blank" rel="noopener noreferrer" class="btn-action" onclick="event.stopPropagation()">Live Demo ↗</a>`
                : '';

            const repoActionHtml = project.repositoryUrl
                ? `<a href="${escapeHtml(project.repositoryUrl)}" target="_blank" rel="noopener noreferrer" class="btn-action" onclick="event.stopPropagation()">Source Code ↗</a>`
                : '';

            info.innerHTML = `
                <div class="p3-card-meta">
                    ${statusHtml}
                    ${categoryHtml}
                </div>
                <h3 class="card-title">${escapeHtml(project.name)}</h3>
                <p class="card-desc p3-card-summary">${escapeHtml(project.summary)}</p>
                ${techBlockHtml}
                ${contribHtml}
                <div class="project-actions p3-card-actions">
                    <button type="button" class="btn-action btn-primary-action" onclick="event.stopPropagation(); openModal('${escapeHtml(project.modalId)}')">View Case Study</button>
                    ${demoActionHtml}
                    ${repoActionHtml}
                </div>
            `;
        });
    }

    /**
     * Render each existing project modal into a structured A–H case study.
     */
    function renderModals(projects, features) {
        projects.forEach(project => {
            const modal = document.getElementById(project.modalId);
            if (!modal) return;

            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');

            const header = modal.querySelector('.modal-header');
            if (header) {
                const statusBadgeHtml = features.projectStatus && project.status
                    ? `<span class="status-badge ${escapeHtml(project.badgeClass || 'status-blue')}">${escapeHtml(project.status)}</span>`
                    : '';
                const categoryPillHtml = project.category
                    ? `<span class="p3-modal-category">${escapeHtml(project.category)}</span>`
                    : '';

                header.innerHTML = `
                    <div class="p3-modal-meta-row">
                        ${statusBadgeHtml}
                        ${categoryPillHtml}
                    </div>
                    <h2 class="modal-title">${escapeHtml(project.name)}</h2>
                    <h3 class="modal-subtitle">${escapeHtml(project.subtitle)}</h3>
                `;
            }

            const body = modal.querySelector('.modal-body');
            if (!body) return;

            const visualHtml = project.image
                ? `<figure class="p3-case-visual">
                        <img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.imageAlt || project.name)}" loading="lazy" decoding="async" width="${Number(project.imageWidth) || 1200}" height="${Number(project.imageHeight) || 675}">
                        ${project.imageCaption ? `<figcaption class="p3-case-caption">${escapeHtml(project.imageCaption)}</figcaption>` : ''}
                   </figure>`
                : '';

            const overviewHtml = `
                <section class="p3-case-block" aria-label="Project Overview">
                    <h4 class="p3-case-heading">A. Project Overview</h4>
                    <p>${escapeHtml(project.overview)}</p>
                    <div class="p3-overview-meta">
                        <span class="p3-meta-chip"><strong>Category:</strong> ${escapeHtml(project.category)}</span>
                        ${features.projectStatus ? `<span class="p3-meta-chip"><strong>Status:</strong> ${escapeHtml(project.statusType || project.status)}</span>` : ''}
                    </div>
                </section>
            `;

            const problemSolutionHtml = `
                <div class="p3-ps-grid">
                    <section class="p3-ps-card p3-ps-card--problem" aria-label="The Problem">
                        <h4 class="p3-case-heading">B. The Problem</h4>
                        <p>${escapeHtml(project.problem)}</p>
                    </section>
                    <section class="p3-ps-card p3-ps-card--solution" aria-label="The Solution">
                        <h4 class="p3-case-heading">C. The Solution</h4>
                        <p>${escapeHtml(project.solution)}</p>
                    </section>
                </div>
            `;

            const contribHtml = features.projectContribution && project.contribution
                ? `<section class="p3-case-block p3-contrib-block" aria-label="My Contribution">
                        <h4 class="p3-case-heading">D. My Contribution</h4>
                        <div class="p3-contrib-scope">${escapeHtml(project.contribution.scope)}</div>
                        <p>${escapeHtml(project.contribution.details)}</p>
                   </section>`
                : '';

            const techGroupsHtml = (project.techGroups || []).map(group => {
                const items = (group.items || []).map(item =>
                    `<span class="glass-badge p3-tech-chip">${escapeHtml(item)}</span>`
                ).join('');
                return `
                    <div class="p3-tech-group">
                        <div class="p3-tech-group-label">${escapeHtml(group.group)}</div>
                        <div class="p3-tech-chips">${items}</div>
                    </div>
                `;
            }).join('');

            const techStackHtml = features.projectTechStack && techGroupsHtml
                ? `<section class="p3-case-block p3-tech-block" aria-label="Technology Stack">
                        <h4 class="p3-case-heading">E. Technology Stack</h4>
                        <div class="p3-tech-grid">${techGroupsHtml}</div>
                   </section>`
                : '';

            const featuresItemsHtml = (project.features || []).map(feat =>
                `<li>${escapeHtml(feat)}</li>`
            ).join('');

            const featuresHtml = features.projectFeatureList && featuresItemsHtml
                ? `<section class="p3-case-block p3-features-block" aria-label="Key Features">
                        <h4 class="p3-case-heading">F. Key Features</h4>
                        <ul class="p3-feature-list">${featuresItemsHtml}</ul>
                   </section>`
                : '';

            const statusBlockHtml = features.projectStatus
                ? `<section class="p3-case-block p3-status-block" aria-label="Project Status">
                        <h4 class="p3-case-heading">G. Project Status</h4>
                        <div class="p3-status-card">
                            <span class="status-badge ${escapeHtml(project.badgeClass || 'status-blue')}">${escapeHtml(project.status)}</span>
                            <span class="p3-status-detail">${escapeHtml(project.statusType || project.status)}</span>
                        </div>
                   </section>`
                : '';

            const conceptBtnHtml = project.conceptOnly
                ? `<button type="button" class="btn-action btn-primary-action" onclick="this.closest('.modal-content').scrollTo({ top: 0, behavior: 'smooth' })">View Concept</button>`
                : '';

            const demoBtnHtml = project.demoUrl
                ? `<a href="${escapeHtml(project.demoUrl)}" target="_blank" rel="noopener noreferrer" class="btn-action btn-primary-action">View Live Demo ↗</a>`
                : '';

            const repoBtnHtml = project.repositoryUrl
                ? `<a href="${escapeHtml(project.repositoryUrl)}" target="_blank" rel="noopener noreferrer" class="btn-action">Source Code (GitHub) ↗</a>`
                : '';

            const linksHtml = `
                <section class="p3-case-block p3-links-block" aria-label="Project Links">
                    <h4 class="p3-case-heading">H. Project Links</h4>
                    <div class="project-actions p3-modal-actions">
                        ${conceptBtnHtml}
                        ${demoBtnHtml}
                        ${repoBtnHtml}
                    </div>
                </section>
            `;

            body.innerHTML = `
                <div class="p3-case-study">
                    ${visualHtml}
                    ${overviewHtml}
                    ${problemSolutionHtml}
                    ${contribHtml}
                    ${techStackHtml}
                    ${featuresHtml}
                    ${statusBlockHtml}
                    ${linksHtml}
                </div>
            `;
        });
    }

    /**
     * Domain / tech filter chips above the project grid.
     */
    function applyFilter(filterKey) {
        activeFilter = filterKey || 'all';
        const cards = document.querySelectorAll('#tab-project .project-grid .glass-card[data-project-id]');
        cards.forEach(card => {
            const tags = (card.getAttribute('data-filter-tags') || '').split(/\s+/).filter(Boolean);
            const show = activeFilter === 'all' || tags.includes(activeFilter);
            card.style.display = show ? '' : 'none';
        });

        document.querySelectorAll('#p3-project-filters .p3-filter-btn').forEach(btn => {
            const isActive = (btn.getAttribute('data-project-filter') || 'all') === activeFilter;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
    }

    function initFilters() {
        const container = document.getElementById('p3-project-filters');
        if (!container) return;

        container.querySelectorAll('.p3-filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                applyFilter(btn.getAttribute('data-project-filter') || 'all');
            });
        });
    }

    function initCardKeyboardAccess() {
        document.querySelectorAll('#tab-project .project-grid .glass-card[data-project-id]').forEach(card => {
            if (!card.hasAttribute('tabindex')) {
                card.setAttribute('tabindex', '0');
            }
            card.addEventListener('keydown', (e) => {
                if (e.target !== card) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    card.click();
                }
            });
        });
    }

    function renderAll() {
        if (!loadedProjects || !loadedProjects.length) return;
        const features = getFeatures();

        if (!features.projectCaseStudies) {
            restoreOriginals();
            // Still respect sub-flags on cards if desired, or keep clean original fallback
            applyFilter('all');
            const filterRow = document.getElementById('p3-project-filters');
            if (filterRow) filterRow.classList.add('sig-feature-hidden');
            return;
        }

        const filterRow = document.getElementById('p3-project-filters');
        if (filterRow) filterRow.classList.remove('sig-feature-hidden');

        renderCards(loadedProjects, features);
        renderModals(loadedProjects, features);
        applyFilter(activeFilter);
    }

    window.applyProjectsConfig = function () {
        renderAll();
    };

    function init() {
        snapshotOriginals();
        initFilters();
        initCardKeyboardAccess();

        if (!window.fetch) return;
        fetch('data/projects.json')
            .then(res => (res.ok ? res.json() : null))
            .then(data => {
                if (!Array.isArray(data) || !data.length) return;
                loadedProjects = data;
                window.PROJECTS_DATA = data;
                renderAll();
            })
            .catch(() => {
                // Graceful fallback: keep original static HTML intact
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
