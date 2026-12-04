/**
 * Phase 4: Interactive Technical Domains Map
 * Renders a radial hub-and-spoke ecosystem map (desktop) / stacked domain grid (mobile),
 * interactive technology details, learning status filters, and single-source-of-truth
 * project connections reusing Phase 3 data/projects.json and existing modals.
 */
(function () {
    'use strict';

    const DEFAULT_FLAGS = {
        domainsMap: true,
        domainVisualization: true,
        domainFiltering: true,
        technologyDetails: true,
        projectConnections: true,
        learningStatus: true
    };

    const STATUS_META = {
        applied: {
            symbol: '●',
            label: 'Applied in Projects',
            shortLabel: 'Applied',
            badgeClass: 'dom-status--applied'
        },
        learning: {
            symbol: '◆',
            label: 'Currently Learning',
            shortLabel: 'Learning',
            badgeClass: 'dom-status--learning'
        },
        exploring: {
            symbol: '◌',
            label: 'Exploring',
            shortLabel: 'Exploring',
            badgeClass: 'dom-status--exploring'
        }
    };

    // Spoke coordinates on a 640x500 SVG canvas + percentage positions for accessible buttons
    const NODE_POSITIONS = [
        { x: 320, y: 66, left: '50%', top: '13%' },
        { x: 522, y: 158, left: '81.5%', top: '31.5%' },
        { x: 522, y: 342, left: '81.5%', top: '68.5%' },
        { x: 320, y: 434, left: '50%', top: '87%' },
        { x: 118, y: 342, left: '18.5%', top: '68.5%' },
        { x: 118, y: 158, left: '18.5%', top: '31.5%' }
    ];

    let domainsData = null;
    let projectsById = new Map();
    let activeDomainId = 'ai-ml';
    let activeTechName = null;
    let activeStatusFilter = 'all';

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

    function syncProjectsMap() {
        const list = Array.isArray(window.PROJECTS_DATA) ? window.PROJECTS_DATA : [];
        projectsById = new Map();
        list.forEach(p => {
            if (p && p.id) projectsById.set(p.id, p);
        });
    }

    function getStatusInfo(key) {
        return STATUS_META[key] || STATUS_META.exploring;
    }

    function domainMatchesFilter(domain, filterKey) {
        if (!filterKey || filterKey === 'all') return true;
        if (domain.learningStatus === filterKey) return true;
        return (domain.technologies || []).some(t => t.status === filterKey);
    }

    function renderFilterBar(domains, features) {
        const bar = document.getElementById('dom-filter-bar');
        if (!bar) return;

        if (!features.domainFiltering) {
            bar.classList.add('sig-feature-hidden');
            return;
        }
        bar.classList.remove('sig-feature-hidden');

        // Count unique technologies across domains by status
        const techStatusCounts = { applied: 0, learning: 0, exploring: 0 };
        const seenTech = new Set();
        domains.forEach(d => {
            (d.technologies || []).forEach(t => {
                const k = `${t.name}::${t.status}`;
                if (!seenTech.has(k)) {
                    seenTech.add(k);
                    if (techStatusCounts[t.status] !== undefined) {
                        techStatusCounts[t.status]++;
                    }
                }
            });
        });

        const options = [
            { key: 'all', symbol: '✦', label: `All Domains (${domains.length})` },
            { key: 'applied', symbol: STATUS_META.applied.symbol, label: `Applied in Projects (${techStatusCounts.applied})` },
            { key: 'learning', symbol: STATUS_META.learning.symbol, label: `Currently Learning (${techStatusCounts.learning})` },
            { key: 'exploring', symbol: STATUS_META.exploring.symbol, label: `Exploring (${techStatusCounts.exploring})` }
        ];

        bar.innerHTML = options.map(opt => {
            const isActive = activeStatusFilter === opt.key;
            return `
                <button type="button"
                    class="dom-filter-pill ${isActive ? 'active' : ''}"
                    data-dom-filter="${escapeHtml(opt.key)}"
                    aria-pressed="${isActive ? 'true' : 'false'}">
                    <span class="dom-status-symbol" aria-hidden="true">${opt.symbol}</span>
                    <span>${escapeHtml(opt.label)}</span>
                </button>
            `;
        }).join('');
    }

    function renderVisualization(domains, hub, features) {
        const stage = document.getElementById('dom-map-stage');
        if (!stage) return;

        stage.classList.toggle('dom-map-stage--list-only', !features.domainVisualization);

        const linesSvg = features.domainVisualization
            ? `<svg class="dom-lines-svg" viewBox="0 0 640 500" preserveAspectRatio="none" aria-hidden="true">
                ${domains.map((domain, idx) => {
                    const pos = NODE_POSITIONS[idx] || NODE_POSITIONS[0];
                    const isActive = domain.id === activeDomainId;
                    const matches = domainMatchesFilter(domain, activeStatusFilter);
                    return `<line
                        class="dom-connector-line ${isActive ? 'is-active' : ''} ${!matches ? 'is-dimmed' : ''}"
                        x1="320" y1="250" x2="${pos.x}" y2="${pos.y}" />`;
                }).join('')}
               </svg>`
            : '';

        const hubHtml = features.domainVisualization
            ? `<div class="dom-hub-node" aria-hidden="true">
                    <span class="dom-hub-name">${escapeHtml((hub && hub.title) || 'SUJAN S')}</span>
                    <span class="dom-hub-sub">${escapeHtml((hub && hub.subtitle) || 'AI & DATA SCIENCE')}</span>
               </div>`
            : '';

        const nodesHtml = domains.map((domain, idx) => {
            const pos = NODE_POSITIONS[idx] || NODE_POSITIONS[0];
            const isActive = domain.id === activeDomainId;
            const matches = domainMatchesFilter(domain, activeStatusFilter);
            const status = getStatusInfo(domain.learningStatus);
            const posStyle = features.domainVisualization
                ? `style="--node-left: ${pos.left}; --node-top: ${pos.top};"`
                : '';

            const statusBadgeHtml = features.learningStatus
                ? `<span class="dom-node-status ${status.badgeClass}">
                        <span aria-hidden="true">${status.symbol}</span> ${escapeHtml(status.shortLabel)}
                   </span>`
                : '';

            return `
                <button type="button"
                    role="tab"
                    id="dom-tab-${escapeHtml(domain.id)}"
                    class="dom-node ${isActive ? 'is-active' : ''} ${!matches ? 'is-dimmed' : ''}"
                    data-domain-id="${escapeHtml(domain.id)}"
                    aria-selected="${isActive ? 'true' : 'false'}"
                    aria-controls="dom-detail-panel"
                    ${posStyle}>
                    <div class="dom-node-top">
                        <span class="dom-node-num">/${escapeHtml(domain.number)}</span>
                        ${statusBadgeHtml}
                    </div>
                    <div class="dom-node-title">${escapeHtml(domain.shortName || domain.name)}</div>
                    <div class="dom-node-meta">${(domain.technologies || []).length} technologies</div>
                </button>
            `;
        }).join('');

        stage.innerHTML = `
            ${linesSvg}
            ${hubHtml}
            <div class="dom-nodes-layer" role="tablist" aria-label="Technical Domains">
                ${nodesHtml}
            </div>
        `;
    }

    function renderTechDetailBox(domain, tech, features) {
        if (!features.technologyDetails || !tech) return '';
        const status = getStatusInfo(tech.status);

        const linkedProjectButtons = [];
        if (features.projectConnections) {
            (tech.projectIds || []).forEach(pid => {
                const proj = projectsById.get(pid);
                if (!proj) return;
                linkedProjectButtons.push(`
                    <button type="button" class="dom-inline-project-btn" data-open-modal="${escapeHtml(proj.modalId)}">
                        <span>${escapeHtml(proj.name)}</span>
                        <span aria-hidden="true">↗</span>
                    </button>
                `);
            });
            if (tech.expoProject) {
                linkedProjectButtons.push(`
                    <button type="button" class="dom-inline-project-btn dom-inline-project-btn--expo" data-open-expo="0">
                        <span>GestureDrive X (Student Expo)</span>
                        <span aria-hidden="true">↗</span>
                    </button>
                `);
            }
        }

        const usedInHtml = features.projectConnections
            ? `<div class="dom-tech-used-in">
                    <span class="dom-tech-sub-label">Used in:</span>
                    ${linkedProjectButtons.length
                        ? `<div class="dom-tech-project-links">${linkedProjectButtons.join('')}</div>`
                        : `<span class="dom-tech-none">Studied through coursework / exploration (no live portfolio project linked yet)</span>`}
               </div>`
            : '';

        return `
            <div class="dom-tech-inspector" role="region" aria-label="Selected technology details">
                <div class="dom-tech-inspector-header">
                    <div>
                        <div class="dom-tech-inspector-kicker">${escapeHtml(tech.category)}</div>
                        <h4 class="dom-tech-inspector-title">${escapeHtml(tech.name)}</h4>
                    </div>
                    ${features.learningStatus ? `
                        <span class="dom-status-pill ${status.badgeClass}">
                            <span aria-hidden="true">${status.symbol}</span>
                            <span>${escapeHtml(status.label)}</span>
                        </span>
                    ` : ''}
                </div>
                <p class="dom-tech-inspector-desc">${escapeHtml(tech.description)}</p>
                ${usedInHtml}
            </div>
        `;
    }

    function renderDetailPanel(domains, features) {
        const panel = document.getElementById('dom-detail-panel');
        if (!panel) return;

        const domain = domains.find(d => d.id === activeDomainId) || domains[0];
        if (!domain) return;

        const status = getStatusInfo(domain.learningStatus);
        const techs = domain.technologies || [];

        let selectedTech = techs.find(t => t.name === activeTechName) || techs[0] || null;
        if (selectedTech) activeTechName = selectedTech.name;

        const techChipsHtml = features.technologyDetails && techs.length
            ? `<div class="dom-panel-block">
                    <div class="dom-panel-label">C. Technologies (select one for details)</div>
                    <div class="dom-tech-chips" role="group" aria-label="Technologies in ${escapeHtml(domain.name)}">
                        ${techs.map(t => {
                            const tStatus = getStatusInfo(t.status);
                            const isSelected = selectedTech && selectedTech.name === t.name;
                            const isDimmed = activeStatusFilter !== 'all' && t.status !== activeStatusFilter;
                            return `
                                <button type="button"
                                    class="dom-tech-chip ${isSelected ? 'is-selected' : ''} ${isDimmed ? 'is-dimmed' : ''}"
                                    data-tech-name="${escapeHtml(t.name)}"
                                    aria-pressed="${isSelected ? 'true' : 'false'}">
                                    ${features.learningStatus ? `<span class="dom-chip-dot ${tStatus.badgeClass}" aria-hidden="true">${tStatus.symbol}</span>` : ''}
                                    <span>${escapeHtml(t.name)}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                    ${renderTechDetailBox(domain, selectedTech, features)}
               </div>`
            : '';

        // Related Projects from single-source-of-truth window.PROJECTS_DATA
        let relatedProjectsHtml = '';
        if (features.projectConnections) {
            const cards = [];
            (domain.projectIds || []).forEach(pid => {
                const proj = projectsById.get(pid);
                if (!proj) return;
                cards.push(`
                    <div class="dom-project-card">
                        <div class="dom-project-card-top">
                            <strong>${escapeHtml(proj.name)}</strong>
                            <span class="dom-project-status">${escapeHtml(proj.status)}</span>
                        </div>
                        <p class="dom-project-summary">${escapeHtml(proj.summary)}</p>
                        <button type="button" class="dom-project-open-btn" data-open-modal="${escapeHtml(proj.modalId)}">
                            View Case Study <span aria-hidden="true">→</span>
                        </button>
                    </div>
                `);
            });

            if (domain.expoFeatured) {
                cards.push(`
                    <div class="dom-project-card">
                        <div class="dom-project-card-top">
                            <strong>GestureDrive X</strong>
                            <span class="dom-project-status">College Student Expo</span>
                        </div>
                        <p class="dom-project-summary">Webcam-based hand gesture control system demonstrated live with Need for Speed Heat using Python, OpenCV, and MediaPipe.</p>
                        <button type="button" class="dom-project-open-btn" data-open-expo="0">
                            View Expo Gallery <span aria-hidden="true">→</span>
                        </button>
                    </div>
                `);
            }

            if (cards.length) {
                relatedProjectsHtml = `
                    <div class="dom-panel-block">
                        <div class="dom-panel-label">D. Related Projects</div>
                        <div class="dom-projects-grid">${cards.join('')}</div>
                    </div>
                `;
            }
        }

        const learningBlockHtml = features.learningStatus
            ? `<div class="dom-context-card">
                    <div class="dom-panel-label">F. Learning Status</div>
                    <p>${escapeHtml(domain.learningNote)}</p>
               </div>`
            : '';

        panel.setAttribute('aria-labelledby', `dom-tab-${domain.id}`);
        panel.innerHTML = `
            <div class="dom-panel-header">
                <div>
                    <div class="dom-panel-kicker">DOMAIN ${escapeHtml(domain.number)}</div>
                    <h3 class="dom-panel-title">${escapeHtml(domain.name)}</h3>
                </div>
                ${features.learningStatus ? `
                    <span class="dom-status-pill ${status.badgeClass}">
                        <span aria-hidden="true">${status.symbol}</span>
                        <span>${escapeHtml(status.label)}</span>
                    </span>
                ` : ''}
            </div>

            <div class="dom-panel-block">
                <div class="dom-panel-label">B. Focus</div>
                <p class="dom-panel-focus">${escapeHtml(domain.focus)}</p>
            </div>

            ${techChipsHtml}

            ${relatedProjectsHtml}

            <div class="dom-context-grid">
                <div class="dom-context-card">
                    <div class="dom-panel-label">E. Experience Context</div>
                    <p>${escapeHtml(domain.experienceContext)}</p>
                </div>
                ${learningBlockHtml}
            </div>
        `;
    }

    function renderAll() {
        const section = document.getElementById('tab-domains');
        const navItem = document.querySelector('#main-nav a[href="#domains"]');
        const features = getFeatures();

        if (!features.domainsMap) {
            if (section) section.classList.add('sig-feature-hidden');
            if (navItem) navItem.classList.add('sig-feature-hidden');
            return;
        }

        if (section) section.classList.remove('sig-feature-hidden');
        if (navItem) navItem.classList.remove('sig-feature-hidden');

        if (!domainsData || !Array.isArray(domainsData.domains) || !domainsData.domains.length) {
            return;
        }

        syncProjectsMap();
        renderFilterBar(domainsData.domains, features);
        renderVisualization(domainsData.domains, domainsData.hub, features);
        renderDetailPanel(domainsData.domains, features);
    }

    function attachDelegatedEvents() {
        const section = document.getElementById('tab-domains');
        if (!section) return;

        section.addEventListener('click', (e) => {
            const filterBtn = e.target.closest('[data-dom-filter]');
            if (filterBtn && domainsData) {
                activeStatusFilter = filterBtn.getAttribute('data-dom-filter') || 'all';
                const matchingDomain = domainsData.domains.find(d => domainMatchesFilter(d, activeStatusFilter));
                if (matchingDomain && !domainMatchesFilter(domainsData.domains.find(d => d.id === activeDomainId) || matchingDomain, activeStatusFilter)) {
                    activeDomainId = matchingDomain.id;
                    activeTechName = null;
                }
                renderAll();
                return;
            }

            const domainBtn = e.target.closest('[data-domain-id]');
            if (domainBtn) {
                activeDomainId = domainBtn.getAttribute('data-domain-id');
                activeTechName = null;
                renderAll();
                return;
            }

            const techBtn = e.target.closest('[data-tech-name]');
            if (techBtn) {
                activeTechName = techBtn.getAttribute('data-tech-name');
                if (domainsData) {
                    renderDetailPanel(domainsData.domains, getFeatures());
                }
                return;
            }

            const modalBtn = e.target.closest('[data-open-modal]');
            if (modalBtn) {
                const modalId = modalBtn.getAttribute('data-open-modal');
                if (modalId && typeof window.openModal === 'function') {
                    window.openModal(modalId);
                }
                return;
            }

            const expoBtn = e.target.closest('[data-open-expo]');
            if (expoBtn) {
                const idx = parseInt(expoBtn.getAttribute('data-open-expo') || '0', 10);
                if (typeof window.openExpoLightbox === 'function') {
                    window.openExpoLightbox(idx);
                }
            }
        });

        // Keyboard arrow navigation across domain tabs
        section.addEventListener('keydown', (e) => {
            const tabBtn = e.target.closest('[role="tab"][data-domain-id]');
            if (!tabBtn || !domainsData) return;

            const tabs = Array.from(section.querySelectorAll('[role="tab"][data-domain-id]'));
            const currentIdx = tabs.indexOf(tabBtn);
            if (currentIdx === -1) return;

            let nextIdx = null;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                nextIdx = (currentIdx + 1) % tabs.length;
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
            } else if (e.key === 'Home') {
                nextIdx = 0;
            } else if (e.key === 'End') {
                nextIdx = tabs.length - 1;
            }

            if (nextIdx !== null) {
                e.preventDefault();
                const nextBtn = tabs[nextIdx];
                activeDomainId = nextBtn.getAttribute('data-domain-id');
                activeTechName = null;
                renderAll();
                const refreshedBtn = document.getElementById(`dom-tab-${activeDomainId}`);
                if (refreshedBtn) refreshedBtn.focus();
            }
        });
    }

    function renderFallbackNotice() {
        const panel = document.getElementById('dom-detail-panel');
        if (panel) {
            panel.innerHTML = `
                <div class="dom-panel-block">
                    <div class="dom-panel-label">Technical Domains</div>
                    <p class="dom-panel-focus">Domain data could not be loaded right now. Explore all six engineering projects and case studies directly in the Projects section below.</p>
                    <button type="button" class="dom-project-open-btn" onclick="window.navigateToSection('project')">Go to Projects →</button>
                </div>
            `;
        }
    }

    window.applyDomainsConfig = function () {
        renderAll();
    };

    function ensureProjectsLoaded() {
        if (Array.isArray(window.PROJECTS_DATA) && window.PROJECTS_DATA.length) {
            return Promise.resolve();
        }
        return fetch('data/projects.json')
            .then(res => (res.ok ? res.json() : null))
            .then(data => {
                if (Array.isArray(data) && !window.PROJECTS_DATA) {
                    window.PROJECTS_DATA = data;
                }
            })
            .catch(() => {});
    }

    function init() {
        attachDelegatedEvents();

        if (!window.fetch) {
            renderFallbackNotice();
            return;
        }

        Promise.all([
            fetch('data/domains.json').then(res => (res.ok ? res.json() : null)),
            ensureProjectsLoaded()
        ])
            .then(([domJson]) => {
                if (!domJson || !Array.isArray(domJson.domains) || !domJson.domains.length) {
                    renderFallbackNotice();
                    return;
                }
                domainsData = domJson;
                window.DOMAINS_DATA = domJson;
                renderAll();
            })
            .catch(() => {
                renderFallbackNotice();
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
