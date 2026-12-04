(function () {
    'use strict';

    var WELCOME_MESSAGE = "Hi! I'm Sujan's Portfolio Assistant. I can help you explore his projects, technical interests, achievements and internship availability. What would you like to know?";

    var SUGGESTIONS = [
        'Tell me about Sujan.',
        'Show me his best projects.',
        'What AI/ML technologies does he use?',
        'Explain AGRINEON AI.',
        'What hackathons has he participated in?',
        'Is he available for internships?',
        'Where can I find his resume?'
    ];

    var VERIFIED_EVENTS = [
        {
            id: 'xactitude-2026',
            title: 'XACTITUDE 2026 — 24-Hour National Hackathon',
            organizer: 'Kristu Jayanti (Deemed to be University), Bengaluru',
            date: 'Feb 10–11, 2026',
            result: '2nd Round Selection / Finalist Stage',
            project: 'Tele AI Health Assistant (AI Telehealth)',
            modalId: 'modal-xactitude-gallery',
            details: 'Participated in the 24-hour XACTITUDE 2026 Hackathon as a member of Team TECH NEON (AI Developer & Presentation Lead), developing Tele AI Health Assistant and reaching the 2nd Round / Finalist Stage.'
        },
        {
            id: 'odoo-nmit-2026',
            title: 'Odoo × NMIT Bangalore Hackathon 2026',
            organizer: 'Nitte Meenakshi Institute of Technology (NMIT), Bengaluru',
            date: '2026',
            result: 'Hackathon Participation',
            project: 'DayFlow HRMS',
            modalId: 'modal-odoo-gallery',
            details: 'Built DayFlow HRMS with Team Tech Neon during the 24-hour Odoo × NMIT Bangalore Hackathon 2026. Sujan served as Team Lead & PostgreSQL Database Developer (Hackathon Participation).'
        },
        {
            id: 'sih-internal-2026',
            title: 'Smart India Hackathon (SIH) Internal 2026',
            organizer: 'SIH 2026 Internal Hackathon (Team TECH NEON)',
            date: '2026',
            result: 'SIH 2026 Institutional Nominee',
            project: 'AGRINEON AI',
            modalId: 'modal-sih-gallery',
            details: 'Led Team TECH NEON during the Smart India Hackathon (SIH) 2026 internal round, architecting AGRINEON AI alongside SATYARANG and earning an SIH 2026 institutional nomination.'
        },
        {
            id: 'college-expo-gesturedrive',
            title: 'College Student Expo — GestureDrive X',
            organizer: 'Academic Technical Showcase',
            date: '2026',
            result: 'Technical Exhibition',
            project: 'GestureDrive X (Python • OpenCV • MediaPipe)',
            modalAction: { type: 'expo', index: 0, label: 'Open GestureDrive X Expo' },
            details: 'Showcased GestureDrive X at the College Student Expo — a webcam-based hand gesture control system built with Python, OpenCV, and MediaPipe enabling users to play Need for Speed Heat using natural hand movements.'
        }
    ];

    var VERIFIED_ACHIEVEMENTS = {
        codevita: {
            title: 'TCS CodeVita Season 14',
            summary: 'Solved and received accepted submissions for 5 out of 6 programming problems in TCS CodeVita Season 14 using Python 3.',
            modalId: 'modal-codevita-achievement'
        },
        ibm: {
            title: 'IBM SkillsBuild',
            summary: 'Earned verified IBM SkillsBuild Artificial Intelligence & Data Science credentials.',
            modalId: 'modal-ibm-achievement'
        },
        internships: [
            'Triarch Innovations: 14-day AI/ML Internship (Completed).',
            'Nxtsync: Data Structures & Algorithms (DSA) Internship (Completed).',
            'Verified offer/selection records in the Certificates section include CodeAlpha, YuvaIntern, and InAmigos.'
        ],
        certsSummary: '35 verified credentials across 8 categories (Oxford, Google, Microsoft, IBM SkillsBuild, Infosys, Vanderbilt, Udemy, GUVI/AWS, and Unstop), searchable and filterable in the Certificates section.'
    };

    var ALLOWED_SECTIONS = {
        home: 'Hero Section',
        about: 'About Section',
        domains: 'Technical Domains Map',
        project: 'Projects Section',
        events: 'Hackathons & Events',
        certificate: 'Certificates (35)',
        achievements: 'Achievements',
        contact: 'Contact Section'
    };

    var ALLOWED_MODALS = {
        'modal-agroneon': 'AGRINEON AI Case Study',
        'modal-dayflow': 'DayFlow HRMS Case Study',
        'modal-saferoute': 'SafeRoute AI Case Study',
        'modal-telehealth': 'AI Telehealth Case Study',
        'modal-sevasakshi': 'SEVASAKSHI Case Study',
        'modal-satyarang': 'SATYARANG Case Study',
        'modal-codevita-achievement': 'TCS CodeVita Details',
        'modal-ibm-achievement': 'IBM SkillsBuild Details',
        'modal-xactitude-gallery': 'XACTITUDE 2026 Gallery',
        'modal-odoo-gallery': 'Odoo × NMIT Gallery',
        'modal-sih-gallery': 'SIH Internal Gallery'
    };

    var ALLOWED_HOSTS = ['github.com', 'drive.google.com', 'www.linkedin.com', 'linkedin.com', 'leetcode.com'];

    var state = {
        mounted: false,
        isOpen: false,
        isMinimized: false,
        isTyping: false,
        tooltipShown: false,
        tooltipDismissed: false,
        messages: [],
        profile: null,
        projects: null,
        domains: null,
        dataLoaded: false,
        typingTimer: null,
        tooltipTimer: null,
        lastTriggerEl: null,
        refs: {}
    };

    function getFeatures() {
        var cfg = window.PORTFOLIO_CONFIG && window.PORTFOLIO_CONFIG.features;
        return cfg || {};
    }

    function isFeatureEnabled(key) {
        var features = getFeatures();
        return features[key] !== false;
    }

    function sanitizePlaceholderText(text) {
        if (!text || typeof text !== 'string') return '';
        return text
            .replace(/\s*\[ADD VERIFIED[^\]]*\]\.?/gi, '')
            .replace(/\s{2,}/g, ' ')
            .trim();
    }

    function hasVerificationGapPlaceholder(text) {
        return typeof text === 'string' && /\[ADD VERIFIED[^\]]*\]/i.test(text);
    }

    function isSafeExternalUrl(url) {
        if (!url || typeof url !== 'string') return false;
        try {
            var parsed = new URL(url, window.location.origin);
            if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
            return ALLOWED_HOSTS.indexOf(parsed.hostname) !== -1;
        } catch (err) {
            return false;
        }
    }

    function loadDataSources() {
        if (window.PROFILE_DATA) state.profile = window.PROFILE_DATA;
        if (window.PROJECTS_DATA) state.projects = window.PROJECTS_DATA;
        if (window.DOMAINS_DATA) state.domains = window.DOMAINS_DATA;

        var pending = [];
        if (!state.profile && typeof fetch === 'function') {
            pending.push(
                fetch('data/profile.json')
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .then(function (d) { if (d) { state.profile = d; window.PROFILE_DATA = d; } })
                    .catch(function () { /* non-blocking */ })
            );
        }
        if (!state.projects && typeof fetch === 'function') {
            pending.push(
                fetch('data/projects.json')
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .then(function (d) { if (d) { state.projects = d; window.PROJECTS_DATA = d; } })
                    .catch(function () { /* non-blocking */ })
            );
        }
        if (!state.domains && typeof fetch === 'function') {
            pending.push(
                fetch('data/domains.json')
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .then(function (d) { if (d) { state.domains = d; window.DOMAINS_DATA = d; } })
                    .catch(function () { /* non-blocking */ })
            );
        }

        if (pending.length === 0) {
            state.dataLoaded = true;
            return Promise.resolve();
        }
        return Promise.all(pending).then(function () {
            state.dataLoaded = true;
        });
    }

    function getCounterValue(counters, id, fallback) {
        if (Array.isArray(counters)) {
            for (var i = 0; i < counters.length; i++) {
                if (counters[i] && counters[i].id === id) {
                    return counters[i].display || String(counters[i].value);
                }
            }
        } else if (counters && typeof counters === 'object' && counters[id] != null) {
            return String(counters[id]);
        }
        return fallback;
    }

    function getProfile() {
        var live = window.PROFILE_DATA || state.profile || {};
        var fn = live.fieldNotes || {};
        var av = live.availability || {};
        var links = live.links || {};
        var counters = live.counters;

        return {
            name: live.name || 'Sujan S',
            role: live.role || 'AI & Data Science Developer',
            location: live.location || fn.base || 'Coimbatore, Tamil Nadu, India',
            education: fn.studying || live.education || '2nd Year, AI & Data Science Department — VSB College of Engineering and Technical Campus',
            team: fn.team || live.team || 'TECH NEON',
            focus: fn.focus || live.focus || 'AI/ML, Data Science, Full Stack Development',
            availabilityStatus: fn.status || ((av.status || 'Open to Internships') + (av.support ? ' (' + av.support + ')' : '')),
            credentialsCount: getCounterValue(counters, 'credentials', '35'),
            projectsCount: getCounterValue(counters, 'projects', '6'),
            eventsCount: getCounterValue(counters, 'events', '4'),
            codevitaProblems: getCounterValue(counters, 'codevita', '5/6'),
            internshipsCompleted: getCounterValue(counters, 'internships', '2'),
            links: {
                resume: links.resume || 'https://drive.google.com/file/d/1yzV1KXLF7iByRRGxSNZ_l84FEN7-QnHS/view?usp=sharing',
                email: links.email || 'sujannotagain@gmail.com',
                github: links.github || 'https://github.com/SujanS-B-Tech',
                linkedin: links.linkedin || 'https://www.linkedin.com/in/sujans-b-tech/',
                leetcode: links.leetcode || 'https://leetcode.com/u/SujanS_B-Tech/'
            }
        };
    }

    function getProjects() {
        var source = window.PROJECTS_DATA || state.projects;
        if (Array.isArray(source)) return source;
        if (source && Array.isArray(source.projects)) return source.projects;
        return [];
    }

    function getDomains() {
        var source = window.DOMAINS_DATA || state.domains;
        if (Array.isArray(source)) return source;
        if (source && Array.isArray(source.domains)) return source.domains;
        return [];
    }

    function findProjectByQuery(norm) {
        var projects = getProjects();
        var matchMap = [
            { id: 'agroneon', keys: ['agrineon', 'agroneon', 'agri neon', 'agriculture', 'crop advisory', 'farmer', 'mandi'] },
            { id: 'dayflow', keys: ['dayflow', 'hrms', 'hr management', 'payroll', 'leave management'] },
            { id: 'saferoute', keys: ['saferoute', 'safe route', 'safety routing', 'safe navigation'] },
            { id: 'telehealth', keys: ['telehealth', 'ai telehealth', 'tele ai', 'symptom triage', 'healthcare'] },
            { id: 'sevasakshi', keys: ['sevasakshi', 'civic', 'public service', 'grievance'] },
            { id: 'satyarang', keys: ['satyarang', 'sentiment', 'narrative'] }
        ];

        for (var i = 0; i < matchMap.length; i++) {
            var entry = matchMap[i];
            for (var j = 0; j < entry.keys.length; j++) {
                if (norm.indexOf(entry.keys[j]) !== -1) {
                    for (var p = 0; p < projects.length; p++) {
                        if (projects[p].id === entry.id) return projects[p];
                    }
                    return { id: entry.id, name: entry.id.toUpperCase() };
                }
            }
        }
        return null;
    }

    function buildProjectActions(proj) {
        if (!isFeatureEnabled('assistantNavigationActions') || !proj) return [];
        var actions = [];
        if (proj.modalId && ALLOWED_MODALS[proj.modalId]) {
            actions.push({ type: 'modal', modalId: proj.modalId, label: 'Open ' + proj.name + ' Case Study' });
        }
        if (proj.repositoryUrl && isSafeExternalUrl(proj.repositoryUrl)) {
            actions.push({ type: 'external', url: proj.repositoryUrl, label: 'Source Code' });
        }
        return actions;
    }

    function formatProjectAnswer(proj, norm) {
        if (!isFeatureEnabled('assistantProjectAnswers')) {
            return {
                text: 'Detailed project breakdown answers are currently turned off in configuration. You can browse all 6 project cards directly in the Projects section.',
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'section', section: 'project', label: 'View Projects Section' }]
                    : []
            };
        }

        if (!proj || !proj.overview) {
            return {
                text: 'Sujan has 6 documented projects on this portfolio: AGRINEON AI, DayFlow HRMS, SafeRoute AI, AI Telehealth, SEVASAKSHI, and SATYARANG.',
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'section', section: 'project', label: 'Explore Projects' }]
                    : []
            };
        }

        var lines = [];
        lines.push(proj.name + ' — ' + proj.subtitle + ' (' + proj.status + ').');

        var wantsContribution = /\b(role|contribution|did sujan do|built by sujan|worked on|his part|responsibility|individual)\b/.test(norm);
        var rawDetails = proj.contribution ? proj.contribution.details : '';
        var hadGap = hasVerificationGapPlaceholder(rawDetails);
        var contributionText = sanitizePlaceholderText(rawDetails);

        if (wantsContribution) {
            if (contributionText) {
                lines.push("Sujan's Role (" + (proj.contribution.scope || 'Team Role') + '): ' + contributionText);
            }
            if (!contributionText || hadGap) {
                lines.push("I don't have a verified breakdown of Sujan's further individual coding modules for " + proj.name + ' beyond what is documented above. You can inspect the problem, solution, and stack in its case study.');
            }
        } else {
            if (proj.problem) lines.push('Problem: ' + proj.problem);
            if (proj.solution) lines.push('Solution: ' + proj.solution);
            if (contributionText) {
                lines.push("Sujan's Role (" + proj.contribution.scope + '): ' + contributionText);
            } else if (proj.contribution && proj.contribution.cardIndicator) {
                lines.push('Team/Project Scope: ' + proj.contribution.cardIndicator + '.');
            }
        }

        var techList = [];
        if (Array.isArray(proj.techGroups)) {
            proj.techGroups.forEach(function (grp) {
                if (Array.isArray(grp.items)) {
                    grp.items.forEach(function (item) {
                        var clean = sanitizePlaceholderText(item);
                        if (clean && techList.indexOf(clean) === -1) techList.push(clean);
                    });
                }
            });
        }
        if (techList.length === 0 && Array.isArray(proj.cardTech)) {
            proj.cardTech.forEach(function (item) {
                var clean = sanitizePlaceholderText(item);
                if (clean && techList.indexOf(clean) === -1) techList.push(clean);
            });
        }
        if (techList.length > 0) {
            lines.push('Verified Stack: ' + techList.join(', ') + '.');
        }
        if (proj.conceptOnly) {
            lines.push('Note: Marked as a concept/prototype project; no invented live deployment URL.');
        }

        return {
            text: lines.join('\n\n'),
            actions: buildProjectActions(proj)
        };
    }

    function formatAllProjectsOverview(norm) {
        if (!isFeatureEnabled('assistantProjectAnswers')) {
            return {
                text: 'Project answer cards are disabled in configuration. Open the Projects section to explore the full case studies.',
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'section', section: 'project', label: 'Go to Projects' }]
                    : []
            };
        }

        var projects = getProjects();
        var wantsBest = /\b(best|top|featured|highlight|strongest|recommended|showcase)\b/.test(norm);
        var list = projects.length ? projects : [
            { id: 'agroneon', name: 'AGRINEON AI', status: 'SIH 2026 — Nominated', summary: 'Explainable AI crop advisory, disease diagnostics, and farm economics.', modalId: 'modal-agroneon' },
            { id: 'dayflow', name: 'DayFlow HRMS', status: 'Hackathon Participation', summary: 'Dual-role HRMS unifying check-in/out attendance, leave approvals, and payroll workflows.', modalId: 'modal-dayflow' },
            { id: 'saferoute', name: 'SafeRoute AI', status: 'Concept / Prototype', summary: 'Safety-aware commuter routing prototype.', modalId: 'modal-saferoute' },
            { id: 'telehealth', name: 'AI Telehealth', status: 'XACTITUDE 2026 Finalist', summary: 'Multilingual symptom triage & remote consultation prototype.', modalId: 'modal-telehealth' },
            { id: 'sevasakshi', name: 'SEVASAKSHI', status: 'Civic AI Concept', summary: 'Civic service transparency and issue tracking platform.', modalId: 'modal-sevasakshi' },
            { id: 'satyarang', name: 'SATYARANG', status: 'NLP Prototype', summary: 'AI narrative & sentiment signal analysis concept.', modalId: 'modal-satyarang' }
        ];

        var lines = [];
        lines.push(wantsBest
            ? "Here are Sujan's flagship projects (starting with competition & team highlights):"
            : 'Sujan has 6 portfolio projects:');

        list.forEach(function (p, idx) {
            lines.push((idx + 1) + '. ' + p.name + ' (' + p.status + ') — ' + p.summary);
        });
        lines.push('Ask about any project by name (e.g., "Explain AGRINEON AI") or open its case study directly below.');

        var actions = [];
        if (isFeatureEnabled('assistantNavigationActions')) {
            actions.push({ type: 'section', section: 'project', label: 'View All Projects' });
            actions.push({ type: 'modal', modalId: 'modal-agroneon', label: 'AGRINEON AI Case Study' });
            actions.push({ type: 'modal', modalId: 'modal-dayflow', label: 'DayFlow HRMS Case Study' });
            actions.push({ type: 'rqv', label: 'Open Recruiter Quick View' });
        }

        return { text: lines.join('\n'), actions: actions };
    }

    function formatTechnologyAnswer(norm) {
        if (!isFeatureEnabled('assistantTechnologyAnswers')) {
            return {
                text: 'Technology detail answers are disabled in configuration. Please explore the interactive Technical Domains Map directly.',
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'section', section: 'domains', label: 'Open Technical Domains' }]
                    : []
            };
        }

        var domains = getDomains();
        var wantsAiMl = /(\bai\b|\bml\b|artificial intelligence|machine learning|nlp|deep learning|scikit|pandas|numpy|tensorflow|generative ai)/.test(norm);
        var wantsCv = /(computer vision|opencv|mediapipe|\bcv\b|gesturedrive|gesture)/.test(norm);
        var wantsBackendDb = /(postgres|postgresql|database|sql|sqlalchemy|backend|fastapi|node|flask|redis|jwt|rest api)/.test(norm);
        var wantsCloud = /(cloud|vercel|aws|docker|git|deploy|cloud engineering)/.test(norm);
        var wantsFullStack = /(full stack|fullstack|frontend|react|html|css|javascript|tailwind)/.test(norm);

        var matchedDomains = [];
        domains.forEach(function (d) {
            if (wantsAiMl && (d.id === 'ai-ml' || d.id === 'data-science')) matchedDomains.push(d);
            else if (wantsCv && d.id === 'computer-vision') matchedDomains.push(d);
            else if (wantsBackendDb && d.id === 'databases-backend') matchedDomains.push(d);
            else if (wantsCloud && d.id === 'cloud-engineering') matchedDomains.push(d);
            else if (wantsFullStack && d.id === 'full-stack') matchedDomains.push(d);
        });

        if (matchedDomains.length > 0) {
            var lines = [];
            matchedDomains.forEach(function (d) {
                var techNames = (d.technologies || []).map(function (t) {
                    return t.name + ' (' + t.status + ')';
                });
                lines.push(d.name + ' [' + d.learningLabel + ']: ' + d.focus);
                lines.push('Technologies: ' + techNames.join(', ') + '.');
                if (d.experienceContext) lines.push(d.experienceContext);
            });
            var actions = [];
            if (isFeatureEnabled('assistantNavigationActions')) {
                actions.push({ type: 'section', section: 'domains', label: 'Explore Domains Map' });
                if (wantsCv) {
                    actions.push({ type: 'expo', index: 0, label: 'View GestureDrive X' });
                }
            }
            return { text: lines.join('\n\n'), actions: actions };
        }

        if (domains.length > 0) {
            var summaryLines = ["Sujan organizes his technical work across 6 interactive domains (clearly distinguishing Applied in Projects, Learning, and Exploring):"];
            domains.forEach(function (d) {
                var names = (d.technologies || []).map(function (t) { return t.name; }).slice(0, 5).join(', ');
                summaryLines.push('• ' + d.name + ' (' + d.learningLabel + '): ' + names);
            });
            return {
                text: summaryLines.join('\n'),
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'section', section: 'domains', label: 'Open Technical Domains Map' }]
                    : []
            };
        }

        return {
            text: 'Sujan works across AI/ML & Data Science (Python, TensorFlow, Scikit-learn, Pandas, NumPy), Full-Stack Web (HTML5, CSS3, JavaScript, React.js, FastAPI, REST APIs), Databases (PostgreSQL, SQL, SQLAlchemy, Redis), Computer Vision (OpenCV, MediaPipe), and Cloud/Tooling (Git, GitHub, Vercel, Docker fundamentals).',
            actions: isFeatureEnabled('assistantNavigationActions')
                ? [{ type: 'section', section: 'domains', label: 'Open Technical Domains Map' }]
                : []
        };
    }

    function formatAchievementAnswer(norm) {
        if (!isFeatureEnabled('assistantAchievementAnswers')) {
            return {
                text: 'Achievement and event detail answers are turned off in configuration. Please check the Events, Achievements, and Certificates sections directly.',
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'section', section: 'achievements', label: 'View Achievements' }]
                    : []
            };
        }

        var wantsCodevita = /(codevita|tcs|competitive programming|5\/6|5 out of 6)/.test(norm);
        var wantsIbm = /(ibm|skillsbuild)/.test(norm);
        var wantsCerts = /(cert|certificate|certificates|credential|credentials|badge|oxford|google|microsoft|infosys|vanderbilt|guvi|udemy|unstop)/.test(norm);
        var wantsHackathon = /(hackathon|hackathons|event|events|xactitude|odoo|nmit|sih|smart india|expo|competition)/.test(norm);
        var wantsInternshipExp = /(past internship|completed internship|internship experience|work experience|triarch|nxtsync|codealpha|yuvaintern|inamigos|internships)/.test(norm);

        var actions = [];
        if (wantsCodevita) {
            if (isFeatureEnabled('assistantNavigationActions')) {
                actions.push({ type: 'modal', modalId: VERIFIED_ACHIEVEMENTS.codevita.modalId, label: 'View TCS CodeVita Card' });
                actions.push({ type: 'section', section: 'achievements', label: 'Achievements Section' });
            }
            return {
                text: VERIFIED_ACHIEVEMENTS.codevita.title + ': ' + VERIFIED_ACHIEVEMENTS.codevita.summary,
                actions: actions
            };
        }

        if (wantsIbm) {
            if (isFeatureEnabled('assistantNavigationActions')) {
                actions.push({ type: 'modal', modalId: VERIFIED_ACHIEVEMENTS.ibm.modalId, label: 'View IBM SkillsBuild Card' });
                actions.push({ type: 'section', section: 'certificate', label: 'View 35 Certificates' });
            }
            return {
                text: VERIFIED_ACHIEVEMENTS.ibm.title + ': ' + VERIFIED_ACHIEVEMENTS.ibm.summary,
                actions: actions
            };
        }

        if (wantsCerts) {
            if (isFeatureEnabled('assistantNavigationActions')) {
                actions.push({ type: 'section', section: 'certificate', label: 'Browse All 35 Certificates' });
            }
            return {
                text: 'Certificates & Credentials: ' + VERIFIED_ACHIEVEMENTS.certsSummary,
                actions: actions
            };
        }

        if (wantsHackathon) {
            var evLines = ['Sujan has participated in 4 documented hackathons & technical events with Team TECH NEON:'];
            VERIFIED_EVENTS.forEach(function (ev, i) {
                evLines.push((i + 1) + '. ' + ev.title + ' (' + ev.date + ') — ' + ev.result + ' | Project: ' + ev.project);
            });
            evLines.push('Note: At Odoo × NMIT Bangalore Hackathon 2026 (DayFlow HRMS), Sujan served as Team Lead & PostgreSQL Database Developer (Hackathon Participation). At XACTITUDE 2026, Team TECH NEON reached the 2nd Round Selection / Finalist Stage with Tele AI Health Assistant.');
            if (isFeatureEnabled('assistantNavigationActions')) {
                actions.push({ type: 'section', section: 'events', label: 'View Hackathons & Events' });
                actions.push({ type: 'modal', modalId: 'modal-xactitude-gallery', label: 'XACTITUDE 2026' });
                actions.push({ type: 'modal', modalId: 'modal-odoo-gallery', label: 'Odoo × NMIT 2026' });
            }
            return { text: evLines.join('\n'), actions: actions };
        }

        if (wantsInternshipExp) {
            if (isFeatureEnabled('assistantNavigationActions')) {
                actions.push({ type: 'section', section: 'certificate', label: 'View Internship Certificates' });
                actions.push({ type: 'rqv', label: 'Open Recruiter Quick View' });
            }
            return {
                text: 'Completed Internships & Selections:\n• ' + VERIFIED_ACHIEVEMENTS.internships.join('\n• '),
                actions: actions
            };
        }

        if (isFeatureEnabled('assistantNavigationActions')) {
            actions.push({ type: 'section', section: 'achievements', label: 'View Achievements' });
            actions.push({ type: 'section', section: 'events', label: 'View Events' });
            actions.push({ type: 'section', section: 'certificate', label: 'View 35 Certificates' });
        }
        return {
            text: [
                'Key Verified Achievements:',
                '• ' + VERIFIED_ACHIEVEMENTS.codevita.title + ' — ' + VERIFIED_ACHIEVEMENTS.codevita.summary,
                '• XACTITUDE 2026 — 2nd Round Selection / Finalist Stage (24-Hour Hackathon, Bengaluru) with Tele AI Health Assistant.',
                '• SIH Internal 2026 — Institutional Nominee with AGRINEON AI.',
                '• 2 Completed Internships (Triarch 14-day AI/ML internship & Nxtsync DSA internship) and 35 verified credentials across 8 categories.'
            ].join('\n'),
            actions: actions
        };
    }

    function formatProfileAnswer() {
        var profile = getProfile();
        var actions = [];
        if (isFeatureEnabled('assistantNavigationActions')) {
            actions.push({ type: 'section', section: 'about', label: 'Go to About Section' });
            actions.push({ type: 'rqv', label: 'Open Recruiter Quick View' });
            if (profile.links && isSafeExternalUrl(profile.links.resume)) {
                actions.push({ type: 'external', url: profile.links.resume, label: 'Open Resume PDF' });
            }
        }
        return {
            text: [
                profile.name + ' is an ' + profile.role + ' based in ' + profile.location + '.',
                'Education: ' + profile.education + '.',
                'Core Focus: ' + profile.focus + ', building practical products with Team ' + profile.team + '.',
                'Quick Highlights: ' + profile.projectsCount + ' portfolio projects, ' + profile.eventsCount + ' hackathons & technical events (SIH 2026 Institutional Nominee & XACTITUDE 2026 Finalist), ' + profile.codevitaProblems + ' solved in TCS CodeVita Season 14 (Python 3), ' + profile.internshipsCompleted + ' completed internships, and ' + profile.credentialsCount + ' verified credentials.'
            ].join('\n\n'),
            actions: actions
        };
    }

    function formatAvailabilityAnswer() {
        var profile = getProfile();
        var actions = [];
        if (isFeatureEnabled('assistantNavigationActions')) {
            actions.push({ type: 'section', section: 'contact', label: 'Contact Sujan' });
            actions.push({ type: 'rqv', label: 'Open Recruiter Quick View' });
            if (profile.links && isSafeExternalUrl(profile.links.resume)) {
                actions.push({ type: 'external', url: profile.links.resume, label: 'View Resume' });
            }
        }
        return {
            text: [
                'Availability: Yes — Sujan is ' + profile.availabilityStatus + '.',
                'Target Roles: AI/ML Intern, Data Science Intern, Computer Vision Builder, and Full-Stack / Backend Developer Internships.',
                'Location & Education: Based in ' + profile.location + ' (' + profile.education + ').',
                'Direct Email: ' + profile.links.email + '.'
            ].join('\n\n'),
            actions: actions
        };
    }

    function formatResumeOrContactAnswer(norm) {
        var profile = getProfile();
        var links = profile.links || {};
        var actions = [];
        var wantsResume = /(resume|\bcv\b|curriculum vitae|pdf)/.test(norm);

        if (isFeatureEnabled('assistantNavigationActions')) {
            if (wantsResume && isSafeExternalUrl(links.resume)) {
                actions.push({ type: 'external', url: links.resume, label: 'Open Resume (Google Drive)' });
            }
            actions.push({ type: 'section', section: 'contact', label: 'Go to Contact Section' });
            if (isSafeExternalUrl(links.github)) actions.push({ type: 'external', url: links.github, label: 'GitHub' });
            if (isSafeExternalUrl(links.linkedin)) actions.push({ type: 'external', url: links.linkedin, label: 'LinkedIn' });
        }

        if (wantsResume) {
            return {
                text: "You can open Sujan's verified resume directly via Google Drive using the button below, or via the Hero CTA, About section, and Recruiter Quick View.",
                actions: actions
            };
        }

        return {
            text: [
                'Contact & Profiles for ' + profile.name + ':',
                '• Email: ' + links.email,
                '• Location: ' + profile.location,
                '• GitHub, LinkedIn, LeetCode, and Resume links are available directly in the Contact section and Recruiter Quick View.'
            ].join('\n'),
            actions: actions
        };
    }

    function formatNavigationAnswer(norm) {
        var target = null;
        if (/(recruiter quick view|quick view|recruiter summary|executive summary)/.test(norm)) {
            return {
                text: "Opening guidance: You can launch the Recruiter Quick View overlay anytime to scan Sujan's key highlights, skills, projects, and internship readiness in one place.",
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'rqv', label: 'Open Recruiter Quick View' }]
                    : []
            };
        }
        if (/(domain|domains|skill map|technical map)/.test(norm)) target = 'domains';
        else if (/(project|projects|case study|case studies)/.test(norm)) target = 'project';
        else if (/(event|events|hackathon|hackathons|expo)/.test(norm)) target = 'events';
        else if (/(cert|certificate|certificates|credential)/.test(norm)) target = 'certificate';
        else if (/(achievement|achievements|codevita|ibm)/.test(norm)) target = 'achievements';
        else if (/(contact|email|hire|message)/.test(norm)) target = 'contact';
        else if (/(about|bio|education)/.test(norm)) target = 'about';
        else if (/(home|top|hero)/.test(norm)) target = 'home';

        if (target && ALLOWED_SECTIONS[target]) {
            return {
                text: 'You can jump directly to the ' + ALLOWED_SECTIONS[target] + ' using the action button below.',
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'section', section: target, label: 'Go to ' + ALLOWED_SECTIONS[target] }]
                    : []
            };
        }
        return null;
    }

    function generateGroundedResponse(rawInput) {
        var cleaned = String(rawInput || '').trim();
        if (!cleaned) {
            return {
                text: "Please type a question about Sujan's projects, technical domains, hackathons, achievements, or internship availability.",
                actions: []
            };
        }

        if (cleaned.length > 600) {
            cleaned = cleaned.slice(0, 600);
        }

        var norm = cleaned.toLowerCase().replace(/\s+/g, ' ').trim();

        // Neutralize raw HTML/script test strings before topic matching
        if (/<script|<img|onerror=|javascript:/i.test(cleaned)) {
            return {
                text: "Inputs are rendered safely as plain text. Ask a question about Sujan's projects, technical domains, hackathons, or internship availability.",
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'rqv', label: 'Open Recruiter Quick View' }]
                    : []
            };
        }

        // Explicit greetings
        if (/^(hi|hello|hey|good morning|good afternoon|good evening|namaste|yo)[!.\s]*$/.test(norm)) {
            return {
                text: "Hello! Ask me about Sujan's background, his 6 projects (like AGRINEON AI or DayFlow HRMS), technical domains, TCS CodeVita & hackathons, or internship availability.",
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'rqv', label: 'Open Recruiter Quick View' }]
                    : []
            };
        }

        // Off-topic / unverifiable queries
        if (/\b(weather|stock|bitcoin|crypto|cricket|movie|recipe|politics|president|salary expectation|cgpa|gpa|grade|phone number|home address|date of birth|age|password|secret|api key)\b/.test(norm)) {
            return {
                text: "I only answer questions grounded in verified information on Sujan's portfolio (projects, technical domains, hackathons, internships, certificates, and public contact/resume links). I don't have verified information on that topic in this portfolio.",
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [{ type: 'section', section: 'contact', label: 'Contact Sujan Directly' }]
                    : []
            };
        }

        // Specific project match
        var matchedProj = findProjectByQuery(norm);
        if (matchedProj) {
            return formatProjectAnswer(matchedProj, norm);
        }

        // Team Tech Neon query
        if (/(tech neon|hackathon team|his team)/.test(norm)) {
            return {
                text: 'Team TECH NEON is the engineering team Sujan collaborates and competes with in hackathons — including XACTITUDE 2026 (Tele AI Health Assistant, 2nd Round Selection / Finalist Stage), SIH Internal 2026 (AGRINEON AI Institutional Nominee), and Odoo × NMIT Bangalore Hackathon 2026 (Team Lead & PostgreSQL Database Developer on DayFlow HRMS).',
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [
                        { type: 'section', section: 'events', label: 'View Team Events' },
                        { type: 'modal', modalId: 'modal-agroneon', label: 'AGRINEON AI' },
                        { type: 'modal', modalId: 'modal-dayflow', label: 'DayFlow HRMS' }
                    ]
                    : []
            };
        }

        // GestureDrive X specifically
        if (/(gesturedrive|gesture drive)/.test(norm)) {
            var ev = VERIFIED_EVENTS[3];
            return {
                text: ev.title + ': ' + ev.details,
                actions: isFeatureEnabled('assistantNavigationActions')
                    ? [
                        { type: 'expo', index: 0, label: 'Open GestureDrive X Expo' },
                        { type: 'section', section: 'events', label: 'View Events Section' }
                    ]
                    : []
            };
        }

        // Specific technologies & domains (checked before generic achievement/experience regex)
        if (/(computer vision|opencv|mediapipe|postgres|postgresql|sqlalchemy|fastapi|scikit|pandas|numpy|tensorflow|\bai\b|\bml\b|machine learning|data science|tech|stack|skills|skill|domains|domain|language|languages|framework|frameworks|react|cloud|backend|database)/.test(norm)) {
            return formatTechnologyAnswer(norm);
        }

        // Availability / Internship hiring intent
        if (/(available|availability|open to|hire|hiring|looking for internship|remote internship|can he join|available for internships)/.test(norm)) {
            return formatAvailabilityAnswer();
        }

        // Resume / Contact / Links
        if (/(resume|\bcv\b|curriculum|contact|email|gmail|github|linkedin|leetcode|reach him|connect)/.test(norm)) {
            return formatResumeOrContactAnswer(norm);
        }

        // Hackathons, Achievements, Certs, Past Internships
        if (/(hackathon|hackathons|event|events|achievement|achievements|codevita|tcs|ibm|skillsbuild|cert|certificate|certificates|credential|xactitude|odoo|nmit|sih|triarch|nxtsync|codealpha|award|awards|past internship|completed internship|internships)/.test(norm)) {
            return formatAchievementAnswer(norm);
        }

        // All projects / best projects
        if (/(projects|project|best work|case stud|portfolio work|built|what has he built|show me his)/.test(norm)) {
            return formatAllProjectsOverview(norm);
        }

        // Profile / About Sujan
        if (/(who is sujan|about sujan|tell me about|sujan|introduce|background|education|college|study|coimbatore|vsb|profile|overview)/.test(norm)) {
            return formatProfileAnswer();
        }

        // Navigation intents
        if (/(go to|navigate|scroll|open|jump to|where is)/.test(norm)) {
            var navResp = formatNavigationAnswer(norm);
            if (navResp) return navResp;
        }

        // Honest fallback
        return {
            text: "I don't have verified information on that specific question in Sujan's portfolio. I can help with his background, his 6 projects (AGRINEON AI, DayFlow HRMS, SafeRoute AI, AI Telehealth, SEVASAKSHI, SATYARANG), technical domains, hackathons & 35 credentials, or internship availability.",
            actions: isFeatureEnabled('assistantNavigationActions')
                ? [
                    { type: 'rqv', label: 'Open Recruiter Quick View' },
                    { type: 'section', section: 'project', label: 'Explore Projects' }
                ]
                : []
        };
    }

    function executeAction(action) {
        if (!isFeatureEnabled('assistantNavigationActions') || !action) return;

        if (action.type === 'section' && action.section && ALLOWED_SECTIONS[action.section]) {
            if (typeof window.navigateToSection === 'function') {
                window.navigateToSection(action.section, true, true);
            } else {
                var target = document.getElementById('tab-' + action.section) || document.getElementById(action.section);
                if (target) target.scrollIntoView({ behavior: 'smooth' });
            }
            if (window.innerWidth <= 767) {
                closePanel();
            }
            return;
        }

        if (action.type === 'modal' && action.modalId && ALLOWED_MODALS[action.modalId]) {
            if (typeof window.openModal === 'function') {
                window.openModal(action.modalId);
            }
            return;
        }

        if (action.type === 'expo') {
            if (typeof window.openExpoLightbox === 'function') {
                window.openExpoLightbox(typeof action.index === 'number' ? action.index : 0);
            }
            return;
        }

        if (action.type === 'rqv') {
            if (typeof window.openRecruiterQuickView === 'function') {
                window.openRecruiterQuickView();
            }
            return;
        }

        if (action.type === 'external' && isSafeExternalUrl(action.url)) {
            window.open(action.url, '_blank', 'noopener,noreferrer');
        }
    }

    function renderMessageNode(msg) {
        var wrapper = document.createElement('div');
        wrapper.className = 'ast-msg ' + (msg.sender === 'user' ? 'ast-msg--user' : 'ast-msg--bot');

        var bubble = document.createElement('div');
        bubble.className = 'ast-bubble';

        var paragraphs = String(msg.text || '').split(/\n+/);
        paragraphs.forEach(function (para) {
            if (!para.trim()) return;
            var p = document.createElement('p');
            p.className = 'ast-bubble-line';
            p.textContent = para;
            bubble.appendChild(p);
        });

        wrapper.appendChild(bubble);

        if (msg.sender === 'bot' && Array.isArray(msg.actions) && msg.actions.length > 0 && isFeatureEnabled('assistantNavigationActions')) {
            var actionsRow = document.createElement('div');
            actionsRow.className = 'ast-actions';
            msg.actions.forEach(function (act) {
                if (act.type === 'external' && isSafeExternalUrl(act.url)) {
                    var link = document.createElement('a');
                    link.className = 'ast-action-btn ast-action-btn--ext';
                    link.href = act.url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = act.label + ' ↗';
                    actionsRow.appendChild(link);
                } else {
                    var btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'ast-action-btn';
                    btn.textContent = act.label;
                    btn.addEventListener('click', function () {
                        executeAction(act);
                    });
                    actionsRow.appendChild(btn);
                }
            });
            wrapper.appendChild(actionsRow);
        }

        return wrapper;
    }

    function renderMessages() {
        var list = state.refs.messages;
        if (!list) return;
        list.innerHTML = '';

        state.messages.forEach(function (msg) {
            list.appendChild(renderMessageNode(msg));
        });

        if (state.isTyping && isFeatureEnabled('assistantTypingIndicator')) {
            var typing = document.createElement('div');
            typing.className = 'ast-msg ast-msg--bot ast-msg--typing';
            typing.setAttribute('aria-label', 'Portfolio Assistant is preparing a response');
            typing.innerHTML = '<div class="ast-bubble ast-typing-bubble"><span class="ast-typing-dot"></span><span class="ast-typing-dot"></span><span class="ast-typing-dot"></span></div>';
            list.appendChild(typing);
        }

        list.scrollTop = list.scrollHeight;
    }

    function addBotMessage(text, actions) {
        state.messages.push({
            id: 'bot-' + Date.now() + '-' + state.messages.length,
            sender: 'bot',
            text: text,
            actions: actions || []
        });
        renderMessages();
    }

    function sendUserQuery(rawText) {
        var trimmed = String(rawText || '').trim();
        if (!trimmed) return;

        dismissTooltip();
        if (state.isMinimized) {
            state.isMinimized = false;
            updatePanelState();
        }

        state.messages.push({
            id: 'user-' + Date.now() + '-' + state.messages.length,
            sender: 'user',
            text: trimmed
        });

        if (state.refs.input) {
            state.refs.input.value = '';
            autoResizeTextarea();
        }

        if (state.typingTimer) {
            clearTimeout(state.typingTimer);
            state.typingTimer = null;
        }

        var useTyping = isFeatureEnabled('assistantTypingIndicator') &&
            !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        if (useTyping) {
            state.isTyping = true;
            renderMessages();
            state.typingTimer = setTimeout(function () {
                state.isTyping = false;
                var reply = generateGroundedResponse(trimmed);
                addBotMessage(reply.text, reply.actions);
            }, 260);
        } else {
            state.isTyping = false;
            var reply = generateGroundedResponse(trimmed);
            addBotMessage(reply.text, reply.actions);
        }
    }

    function resetConversation() {
        if (state.typingTimer) {
            clearTimeout(state.typingTimer);
            state.typingTimer = null;
        }
        state.isTyping = false;
        state.messages = [{
            id: 'welcome',
            sender: 'bot',
            text: WELCOME_MESSAGE,
            actions: []
        }];
        renderMessages();
    }

    function autoResizeTextarea() {
        var ta = state.refs.input;
        if (!ta) return;
        ta.style.height = 'auto';
        var next = Math.min(ta.scrollHeight, 96);
        ta.style.height = Math.max(next, 38) + 'px';
    }

    function dismissTooltip() {
        state.tooltipDismissed = true;
        if (state.tooltipTimer) {
            clearTimeout(state.tooltipTimer);
            state.tooltipTimer = null;
        }
        if (state.refs.tooltip) {
            state.refs.tooltip.classList.remove('visible');
        }
    }

    function maybeShowTooltip() {
        if (state.tooltipShown || state.tooltipDismissed || state.isOpen) return;
        if (!isFeatureEnabled('portfolioAssistant') || !isFeatureEnabled('assistantLauncher')) return;
        state.tooltipShown = true;
        if (state.refs.tooltip) {
            state.refs.tooltip.classList.add('visible');
            state.tooltipTimer = setTimeout(function () {
                if (state.refs.tooltip) state.refs.tooltip.classList.remove('visible');
            }, 5000);
        }
    }

    function updatePanelState() {
        var panel = state.refs.panel;
        var launcher = state.refs.launcherBtn;
        var root = state.refs.root;
        if (!panel || !launcher || !root) return;

        root.classList.toggle('is-open', state.isOpen);
        root.classList.toggle('is-minimized', state.isOpen && state.isMinimized);

        panel.classList.toggle('active', state.isOpen);
        panel.classList.toggle('minimized', state.isOpen && state.isMinimized);
        panel.setAttribute('aria-hidden', state.isOpen ? 'false' : 'true');

        launcher.setAttribute('aria-expanded', state.isOpen ? 'true' : 'false');
        if (state.refs.minBtn) {
            state.refs.minBtn.setAttribute('aria-label', state.isMinimized ? 'Restore Portfolio Assistant' : 'Minimize Portfolio Assistant');
            state.refs.minBtn.setAttribute('title', state.isMinimized ? 'Restore' : 'Minimize');
        }
    }

    function openPanel() {
        if (!isFeatureEnabled('portfolioAssistant')) return;
        loadDataSources();
        dismissTooltip();
        state.lastTriggerEl = document.activeElement;
        state.isOpen = true;
        state.isMinimized = false;
        updatePanelState();
        renderMessages();
        if (state.refs.input && !state.isMinimized) {
            state.refs.input.focus();
            setTimeout(function () {
                if (state.refs.input && state.isOpen && !state.isMinimized) {
                    state.refs.input.focus();
                }
            }, 40);
        }
    }

    function closePanel() {
        if (!state.isOpen) return;
        state.isOpen = false;
        state.isMinimized = false;
        updatePanelState();
        if (state.refs.launcherBtn && isFeatureEnabled('assistantLauncher')) {
            state.refs.launcherBtn.focus();
        }
    }

    function toggleMinimize() {
        if (!state.isOpen) return;
        state.isMinimized = !state.isMinimized;
        updatePanelState();
        if (!state.isMinimized && state.refs.input) {
            state.refs.input.focus();
        }
    }

    function applyConfig() {
        if (!state.mounted || !state.refs.root) return;

        var enabled = isFeatureEnabled('portfolioAssistant');
        var showLauncher = enabled && isFeatureEnabled('assistantLauncher');
        var showSuggestions = enabled && isFeatureEnabled('assistantSuggestions');

        state.refs.root.hidden = !enabled;
        if (!enabled && state.isOpen) {
            state.isOpen = false;
            state.isMinimized = false;
            updatePanelState();
        }

        if (state.refs.launcherWrap) {
            state.refs.launcherWrap.hidden = !showLauncher;
        }
        if (state.refs.chipsWrap) {
            state.refs.chipsWrap.hidden = !showSuggestions;
        }

        renderMessages();
    }

    function mountAssistant() {
        if (state.mounted) return;
        var root = document.getElementById('ast-root');
        if (!root) return;

        root.innerHTML = [
            '<div class="ast-launcher-wrap" id="ast-launcher-wrap">',
            '  <div class="ast-tooltip" id="ast-tooltip" role="status">',
            '    <span>Explore my work. Ask about my projects, technologies and experience.</span>',
            '    <button type="button" class="ast-tooltip-close" id="ast-tooltip-close" aria-label="Dismiss tip">&times;</button>',
            '  </div>',
            '  <button type="button" id="ast-launcher-btn" class="ast-launcher-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="ast-panel" aria-label="Ask My Portfolio — Open Portfolio Assistant">',
            '    <span class="ast-launcher-icon" aria-hidden="true">',
            '      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
            '    </span>',
            '    <span class="ast-launcher-label">Ask My Portfolio</span>',
            '  </button>',
            '</div>',
            '<section id="ast-panel" class="ast-panel" role="dialog" aria-modal="false" aria-labelledby="ast-panel-title" aria-hidden="true">',
            '  <div class="ast-header">',
            '    <div class="ast-header-titles">',
            '      <div class="ast-status-row">',
            '        <span class="ast-kicker" id="ast-panel-title">PORTFOLIO ASSISTANT</span>',
            '        <span class="ast-status-pill">Portfolio Guide &bull; Local Search</span>',
            '      </div>',
            '      <p class="ast-subtitle">Your guide to Sujan&#39;s work and technical journey.</p>',
            '    </div>',
            '    <div class="ast-header-controls">',
            '      <button type="button" id="ast-clear-btn" class="ast-ctrl-btn" aria-label="Clear conversation" title="Clear chat">',
            '        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14H6L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
            '      </button>',
            '      <button type="button" id="ast-min-btn" class="ast-ctrl-btn" aria-label="Minimize Portfolio Assistant" title="Minimize">&mdash;</button>',
            '      <button type="button" id="ast-close-btn" class="ast-ctrl-btn" aria-label="Close Portfolio Assistant" title="Close">&times;</button>',
            '    </div>',
            '  </div>',
            '  <div class="ast-body" id="ast-body">',
            '    <div class="ast-messages" id="ast-messages" role="log" aria-live="polite" aria-relevant="additions"></div>',
            '    <div class="ast-chips-wrap" id="ast-chips-wrap" aria-label="Suggested questions">',
            '      <div class="ast-chips" id="ast-chips"></div>',
            '    </div>',
            '  </div>',
                      '  <form class="ast-input-bar" id="ast-form" novalidate>',
            '    <label class="ast-sr-only" for="ast-input">Ask Portfolio Assistant</label>',
            '    <textarea id="ast-input" class="ast-input" rows="1" placeholder="Ask about projects, skills or achievements..." maxlength="600"></textarea>',
            '    <button type="submit" id="ast-send-btn" class="ast-send-btn" aria-label="Send message">',
            '      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>',
            '    </button>',
            '  </form>',
            '</section>'
        ].join('\n');

        state.refs = {
            root: root,
            launcherWrap: document.getElementById('ast-launcher-wrap'),
            launcherBtn: document.getElementById('ast-launcher-btn'),
            tooltip: document.getElementById('ast-tooltip'),
            tooltipClose: document.getElementById('ast-tooltip-close'),
            panel: document.getElementById('ast-panel'),
            clearBtn: document.getElementById('ast-clear-btn'),
            minBtn: document.getElementById('ast-min-btn'),
            closeBtn: document.getElementById('ast-close-btn'),
            messages: document.getElementById('ast-messages'),
            chipsWrap: document.getElementById('ast-chips-wrap'),
            chips: document.getElementById('ast-chips'),
            form: document.getElementById('ast-form'),
            input: document.getElementById('ast-input'),
            sendBtn: document.getElementById('ast-send-btn')
        };

        SUGGESTIONS.forEach(function (questionText) {
            var chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'ast-chip';
            chip.textContent = questionText;
            chip.addEventListener('click', function () {
                sendUserQuery(questionText);
            });
            state.refs.chips.appendChild(chip);
        });

        state.refs.launcherBtn.addEventListener('click', function () {
            if (state.isOpen && !state.isMinimized) {
                closePanel();
            } else {
                openPanel();
            }
        });

        state.refs.tooltipClose.addEventListener('click', function (e) {
            e.stopPropagation();
            dismissTooltip();
        });

        state.refs.closeBtn.addEventListener('click', closePanel);
        state.refs.minBtn.addEventListener('click', toggleMinimize);
        state.refs.clearBtn.addEventListener('click', resetConversation);

        state.refs.form.addEventListener('submit', function (e) {
            e.preventDefault();
            sendUserQuery(state.refs.input.value);
        });

        state.refs.input.addEventListener('input', autoResizeTextarea);
        state.refs.input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendUserQuery(state.refs.input.value);
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && state.isOpen) {
                var openModalOverlay = document.querySelector('.modal-overlay.active');
                if (!openModalOverlay) {
                    closePanel();
                }
            }
        });

        var onFirstScroll = function () {
            if (window.scrollY > 360) {
                window.removeEventListener('scroll', onFirstScroll);
                maybeShowTooltip();
            }
        };
        window.addEventListener('scroll', onFirstScroll, { passive: true });

        state.mounted = true;
        resetConversation();
        applyConfig();
        loadDataSources();
    }

    window.applyAssistantConfig = applyConfig;
    window.openPortfolioAssistant = openPanel;
    window.closePortfolioAssistant = closePanel;
    window.askPortfolioAssistant = function (q) {
        if (!state.mounted) mountAssistant();
        openPanel();
        sendUserQuery(q);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountAssistant);
    } else {
        mountAssistant();
    }
})();
