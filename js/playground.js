(function () {
    'use strict';

    var MEDIAPIPE_VERSION = '0.10.14';
    var MEDIAPIPE_BUNDLE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + MEDIAPIPE_VERSION + '/vision_bundle.mjs';
    var MEDIAPIPE_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + MEDIAPIPE_VERSION + '/wasm';
    var HAND_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

    var HAND_CONNECTIONS = [
        [0, 1], [1, 2], [2, 3], [3, 4],
        [0, 5], [5, 6], [6, 7], [7, 8],
        [5, 9], [9, 10], [10, 11], [11, 12],
        [9, 13], [13, 14], [14, 15], [15, 16],
        [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
    ];

    var GESTURE_LABELS = {
        NONE: 'None',
        OPEN_PALM: 'Open Palm',
        CLOSED_FIST: 'Closed Fist',
        THUMBS_UP: 'Thumbs Up',
        V_SIGN: 'V Sign',
        INDEX_POINT: 'Index Point'
    };

    var VISUAL_MODES = [
        { name: 'Cyan Orbit', primary: '#38bdf8', secondary: '#2563eb', glow: 'rgba(56, 189, 248, 0.35)' },
        { name: 'Emerald Grid', primary: '#34d399', secondary: '#059669', glow: 'rgba(52, 211, 153, 0.35)' },
        { name: 'Cobalt Prism', primary: '#818cf8', secondary: '#4f46e5', glow: 'rgba(129, 140, 248, 0.35)' }
    ];

    var PRIVACY_DEFAULT_COPY = 'Camera access is used only for real-time hand tracking in your browser. Video frames are processed locally and are not recorded or uploaded.';

    var state = {
        mounted: false,
        sessionToken: 0,
        stream: null,
        landmarker: null,
        landmarkerLoading: false,
        cameraActive: false,
        inferenceRafId: null,
        visualRafId: null,
        lastInferenceMs: 0,
        lastVideoTime: -1,
        holdCandidate: 'NONE',
        holdStartMs: 0,
        lastTriggerGesture: 'NONE',
        lastTriggerMs: 0,
        liveGesture: 'NONE',
        handConfidence: null,
        field: {
            active: false,
            paused: false,
            modeIndex: 0,
            inputSource: 'none', // 'none' | 'webcam' | 'manual'
            stateLabel: 'Standby',
            angle: 0,
            pointerX: 0.5,
            pointerY: 0.5,
            ripples: []
        },
        refs: {}
    };

    function getFeatures() {
        return (window.PORTFOLIO_CONFIG && window.PORTFOLIO_CONFIG.features) || {};
    }

    function isFeatureEnabled(key) {
        var f = getFeatures();
        return f[key] !== false;
    }

    function isReducedMotion() {
        return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function dist(a, b) {
        var dx = a.x - b.x;
        var dy = a.y - b.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    function isExtended(wrist, mcp, pip, tip) {
        return dist(wrist, tip) > dist(wrist, pip) * 1.15 && dist(mcp, tip) > dist(mcp, pip) * 1.06;
    }

    function isCurled(wrist, pip, tip) {
        return dist(wrist, tip) < dist(wrist, pip) * 1.08;
    }

    /**
     * Pure geometric classifier over 21 MediaPipe hand landmarks.
     * Returns { gesture: string, pointer: { x, y } | null }.
     */
    function classifyLandmarks(lm) {
        if (!Array.isArray(lm) || lm.length < 21) {
            return { gesture: 'NONE', pointer: null };
        }

        var wrist = lm[0];
        var palmScale = Math.max(0.05, dist(wrist, lm[9]));

        var idxExt = isExtended(wrist, lm[5], lm[6], lm[8]);
        var midExt = isExtended(wrist, lm[9], lm[10], lm[12]);
        var ringExt = isExtended(wrist, lm[13], lm[14], lm[16]);
        var pinkyExt = isExtended(wrist, lm[17], lm[18], lm[20]);

        var idxCurl = isCurled(wrist, lm[6], lm[8]);
        var midCurl = isCurled(wrist, lm[10], lm[12]);
        var ringCurl = isCurled(wrist, lm[14], lm[16]);
        var pinkyCurl = isCurled(wrist, lm[18], lm[20]);

        var thumbSpread = dist(lm[17], lm[4]) > dist(lm[17], lm[3]) * 1.15 &&
            dist(lm[5], lm[4]) > palmScale * 0.48;

        var thumbUp = lm[4].y < lm[3].y - palmScale * 0.1 &&
            lm[3].y < lm[2].y &&
            lm[4].y < lm[5].y - palmScale * 0.14 &&
            lm[4].y < wrist.y - palmScale * 0.25;

        // 1. Open Palm: all four main fingers extended + spread thumb
        if (idxExt && midExt && ringExt && pinkyExt && thumbSpread) {
            return { gesture: 'OPEN_PALM', pointer: null };
        }

        // 2. Thumbs Up: four fingers curled cleanly + clear upward thumb
        if (thumbUp && idxCurl && midCurl && ringCurl && pinkyCurl) {
            return { gesture: 'THUMBS_UP', pointer: null };
        }

        // 3. Closed Fist: all four fingers curled + thumb tucked near palm
        if (idxCurl && midCurl && ringCurl && pinkyCurl && !thumbUp && dist(lm[9], lm[4]) < palmScale * 0.78) {
            return { gesture: 'CLOSED_FIST', pointer: null };
        }

        // 4. V Sign: index & middle extended with clear spread, ring & pinky curled
        if (idxExt && midExt && ringCurl && pinkyCurl && dist(lm[8], lm[12]) > palmScale * 0.26) {
            return { gesture: 'V_SIGN', pointer: null };
        }

        // 5. Index Point: only index extended, others curled
        if (idxExt && midCurl && ringCurl && pinkyCurl) {
            return {
                gesture: 'INDEX_POINT',
                pointer: {
                    x: Math.min(1, Math.max(0, 1 - lm[8].x)),
                    y: Math.min(1, Math.max(0, lm[8].y))
                }
            };
        }

        return { gesture: 'NONE', pointer: null };
    }

    function setCameraStatus(chipState, label) {
        if (state.refs.camChip) state.refs.camChip.setAttribute('data-state', chipState);
        if (state.refs.camStatusText) state.refs.camStatusText.textContent = label;
    }

    function setFieldChip(chipState, label) {
        if (state.refs.fieldChip) state.refs.fieldChip.setAttribute('data-state', chipState);
        if (state.refs.fieldStateText) state.refs.fieldStateText.textContent = label;
    }

    function setOverlayMessage(title, copy, showButtons) {
        var r = state.refs;
        if (!r.overlay) return;
        if (r.overlayTitle) r.overlayTitle.textContent = title;
        if (r.privacyCopy) r.privacyCopy.textContent = copy;
        if (r.startBtn) r.startBtn.style.display = showButtons ? 'inline-flex' : 'none';
        if (r.declineBtn) r.declineBtn.style.display = showButtons ? 'inline-flex' : 'none';
        r.overlay.hidden = false;
    }

    function updateGestureCards(activeKey) {
        if (!state.refs.gestureCards) return;
        state.refs.gestureCards.forEach(function (card) {
            card.classList.toggle('is-detected', card.getAttribute('data-pg-card') === activeKey);
        });
    }

    function updateTelemetryUI() {
        var r = state.refs;
        var mode = VISUAL_MODES[state.field.modeIndex];

        if (r.gestureVal) {
            r.gestureVal.textContent = GESTURE_LABELS[state.liveGesture] || 'None';
        }
        if (r.confidenceVal) {
            if (typeof state.handConfidence === 'number') {
                r.confidenceVal.textContent = 'Hand Confidence: ' + Math.round(state.handConfidence * 100) + '%';
            } else {
                r.confidenceVal.textContent = 'Hand Confidence: —';
            }
        }
        if (r.sourcePill) {
            r.sourcePill.setAttribute('data-source', state.field.inputSource);
            if (state.field.inputSource === 'webcam') {
                r.sourcePill.textContent = 'Input: Live Webcam Tracking';
            } else if (state.field.inputSource === 'manual') {
                r.sourcePill.textContent = 'Input: Manual Interaction (Simulation)';
            } else {
                r.sourcePill.textContent = 'Waiting for Input';
            }
        }
        if (r.modePill && mode) {
            r.modePill.textContent = 'Mode: ' + mode.name;
        }
        updateGestureCards(state.liveGesture);
    }

    function triggerVisualReaction(gesture, source) {
        var f = state.field;
        f.inputSource = source;

        if (gesture === 'OPEN_PALM') {
            f.active = true;
            f.paused = false;
            f.stateLabel = 'Field Active';
            setFieldChip('detected', 'Field Active');
            f.ripples.push({ x: 0.5, y: 0.5, r: 12, alpha: 0.85 });
        } else if (gesture === 'CLOSED_FIST') {
            f.active = true;
            f.paused = true;
            f.stateLabel = 'Paused (Hold)';
            setFieldChip('loading', 'Paused (Hold)');
        } else if (gesture === 'THUMBS_UP') {
            f.active = true;
            f.paused = false;
            f.stateLabel = 'Confirmed';
            setFieldChip('detected', 'Confirmed');
            f.ripples.push({ x: 0.5, y: 0.5, r: 10, alpha: 1 });
            f.ripples.push({ x: 0.5, y: 0.5, r: 28, alpha: 0.7 });
        } else if (gesture === 'V_SIGN') {
            f.active = true;
            f.paused = false;
            f.modeIndex = (f.modeIndex + 1) % VISUAL_MODES.length;
            f.stateLabel = 'Mode: ' + VISUAL_MODES[f.modeIndex].name;
            setFieldChip('ready', VISUAL_MODES[f.modeIndex].name);
            f.ripples.push({ x: 0.5, y: 0.5, r: 14, alpha: 0.9 });
        } else if (gesture === 'INDEX_POINT') {
            f.active = true;
            f.paused = false;
            f.stateLabel = 'Pointer Tracking';
            setFieldChip('ready', 'Pointer Tracking');
        }

        updateTelemetryUI();
        drawVisualField();
        ensureVisualLoop();
    }

    function drawLandmarks(lmList) {
        var canvas = state.refs.landmarkCanvas;
        var video = state.refs.video;
        if (!canvas || !video) return;

        var w = video.videoWidth || 640;
        var h = video.videoHeight || 480;
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }

        var ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);

        if (!Array.isArray(lmList) || lmList.length === 0) return;

        lmList.forEach(function (landmarks, handIdx) {
            var lineColor = handIdx === 0 ? 'rgba(56, 189, 248, 0.85)' : 'rgba(148, 163, 184, 0.5)';
            var dotColor = handIdx === 0 ? '#7dd3fc' : '#94a3b8';

            ctx.lineWidth = handIdx === 0 ? 2.2 : 1.5;
            ctx.strokeStyle = lineColor;

            HAND_CONNECTIONS.forEach(function (pair) {
                var a = landmarks[pair[0]];
                var b = landmarks[pair[1]];
                if (!a || !b) return;
                ctx.beginPath();
                ctx.moveTo(a.x * w, a.y * h);
                ctx.lineTo(b.x * w, b.y * h);
                ctx.stroke();
            });

            ctx.fillStyle = dotColor;
            landmarks.forEach(function (pt, idx) {
                ctx.beginPath();
                ctx.arc(pt.x * w, pt.y * h, idx % 4 === 0 && idx > 0 ? 4.5 : 3, 0, Math.PI * 2);
                ctx.fill();
            });
        });
    }

    function drawVisualField() {
        var canvas = state.refs.fieldCanvas;
        if (!canvas || !isFeatureEnabled('gestureVisualDemo')) return;

        var ctx = canvas.getContext('2d');
        var w = canvas.width;
        var h = canvas.height;
        var mode = VISUAL_MODES[state.field.modeIndex];
        var cx = w * 0.5;
        var cy = h * 0.52;

        ctx.clearRect(0, 0, w, h);

        // Subtle technical grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
        for (var gx = 28; gx < w; gx += 32) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
        }
        for (var gy = 28; gy < h; gy += 32) {
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
        }

        // Core orbital rings
        var baseRadius = state.field.active ? 54 : 42;
        ctx.save();
        ctx.translate(cx, cy);

        ctx.beginPath();
        ctx.arc(0, 0, baseRadius + 16, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.rotate(state.field.angle);
        ctx.beginPath();
        for (var side = 0; side < 6; side++) {
            var theta = (side * Math.PI) / 3;
            var rx = Math.cos(theta) * baseRadius;
            var ry = Math.sin(theta) * baseRadius;
            if (side === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.strokeStyle = mode.primary;
        ctx.lineWidth = 2;
        ctx.fillStyle = state.field.active ? mode.glow : 'rgba(255, 255, 255, 0.03)';
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Central nucleus + state label
        ctx.beginPath();
        ctx.arc(cx, cy, state.field.active ? 10 : 6, 0, Math.PI * 2);
        ctx.fillStyle = state.field.paused ? '#facc15' : mode.primary;
        ctx.fill();

        // Ripples
        for (var i = state.field.ripples.length - 1; i >= 0; i--) {
            var rip = state.field.ripples[i];
            ctx.beginPath();
            ctx.arc(rip.x * w, rip.y * h, rip.r, 0, Math.PI * 2);
            ctx.strokeStyle = mode.primary;
            ctx.globalAlpha = rip.alpha;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        // Interactive pointer reticle
        var px = state.field.pointerX * w;
        var py = state.field.pointerY * h;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.strokeStyle = mode.primary;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
    }

    function ensureVisualLoop() {
        if (state.visualRafId) return;
        var shouldAnimate = function () {
            if (document.hidden || isReducedMotion() || !isFeatureEnabled('gestureVisualDemo')) return false;
            var hasRipples = state.field.ripples.length > 0;
            var isOrbiting = state.field.active && !state.field.paused && state.cameraActive;
            return hasRipples || isOrbiting;
        };

        if (!shouldAnimate()) return;

        var step = function () {
            state.visualRafId = null;
            if (state.field.active && !state.field.paused && state.cameraActive) {
                state.field.angle += 0.015;
            }
            for (var i = state.field.ripples.length - 1; i >= 0; i--) {
                state.field.ripples[i].r += 2.6;
                state.field.ripples[i].alpha -= 0.025;
                if (state.field.ripples[i].alpha <= 0) {
                    state.field.ripples.splice(i, 1);
                }
            }
            drawVisualField();
            if (shouldAnimate()) {
                state.visualRafId = requestAnimationFrame(step);
            }
        };

        state.visualRafId = requestAnimationFrame(step);
    }

    function processInferenceResult(result, now) {
        var landmarks = (result && Array.isArray(result.landmarks)) ? result.landmarks : [];
        var handednesses = (result && Array.isArray(result.handednesses)) ? result.handednesses : [];

        if (state.refs.multiHandNote) {
            state.refs.multiHandNote.hidden = landmarks.length <= 1;
        }

        drawLandmarks(landmarks);

        if (landmarks.length === 0) {
            state.liveGesture = 'NONE';
            state.handConfidence = null;
            state.holdCandidate = 'NONE';
            if (state.refs.handState) state.refs.handState.textContent = 'No Hand Detected';
            setCameraStatus('ready', 'No Hand Detected');
            updateTelemetryUI();
            return;
        }

        var primaryScore = handednesses[0] && handednesses[0][0] && typeof handednesses[0][0].score === 'number'
            ? handednesses[0][0].score
            : null;
        state.handConfidence = primaryScore;

        if (state.refs.handState) state.refs.handState.textContent = 'Hand Detected';
        setCameraStatus('detected', 'Hand Detected');

        var classified = classifyLandmarks(landmarks[0]);
        var g = classified.gesture;

        if (g === 'INDEX_POINT' && classified.pointer) {
            state.liveGesture = 'INDEX_POINT';
            state.field.pointerX = state.field.pointerX * 0.65 + classified.pointer.x * 0.35;
            state.field.pointerY = state.field.pointerY * 0.65 + classified.pointer.y * 0.35;
            triggerVisualReaction('INDEX_POINT', 'webcam');
            return;
        }

        if (g !== 'NONE') {
            if (g !== state.holdCandidate) {
                state.holdCandidate = g;
                state.holdStartMs = now;
            } else if (now - state.holdStartMs >= 220) {
                state.liveGesture = g;
                var sameCooldown = (g === state.lastTriggerGesture) && (now - state.lastTriggerMs < 900);
                if (!sameCooldown) {
                    state.lastTriggerGesture = g;
                    state.lastTriggerMs = now;
                    triggerVisualReaction(g, 'webcam');
                } else {
                    updateTelemetryUI();
                }
            }
        } else {
            state.holdCandidate = 'NONE';
            state.liveGesture = 'NONE';
            updateTelemetryUI();
        }
    }

    function scheduleInferenceLoop(token) {
        if (state.inferenceRafId) {
            cancelAnimationFrame(state.inferenceRafId);
            state.inferenceRafId = null;
        }

        var tick = function (now) {
            state.inferenceRafId = null;
            if (!state.cameraActive || token !== state.sessionToken) return;

            if (state.stream) {
                var tracks = state.stream.getVideoTracks();
                if (tracks.length > 0 && tracks.every(function (t) { return t.readyState === 'ended'; })) {
                    stopCamera('Camera disconnected during use. You can restart when reconnected.', true);
                    return;
                }
            }

            if (!document.hidden && state.landmarker && isFeatureEnabled('gestureDetection')) {
                var video = state.refs.video;
                if (video && video.readyState >= 2 && video.currentTime !== state.lastVideoTime && now - state.lastInferenceMs >= 66) {
                    state.lastInferenceMs = now;
                    state.lastVideoTime = video.currentTime;
                    try {
                        var result = state.landmarker.detectForVideo(video, now);
                        processInferenceResult(result, now);
                    } catch (err) {
                        // Ignore transient single-frame timestamp errors safely
                    }
                }
            }

            if (state.cameraActive && token === state.sessionToken) {
                state.inferenceRafId = requestAnimationFrame(tick);
            }
        };

        state.inferenceRafId = requestAnimationFrame(tick);
    }

    async function loadHandLandmarker(token) {
        if (!isFeatureEnabled('gestureDetection')) return null;
        if (state.landmarker) return state.landmarker;

        state.landmarkerLoading = true;
        if (state.refs.modelStatus) state.refs.modelStatus.textContent = 'Loading MediaPipe CDN...';
        setCameraStatus('loading', 'Loading Hand Tracker');

        try {
            var visionMod = await import(MEDIAPIPE_BUNDLE_URL);
            if (token !== state.sessionToken) return null;

            var fileset = await visionMod.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
            if (token !== state.sessionToken) return null;

            try {
                state.landmarker = await visionMod.HandLandmarker.createFromOptions(fileset, {
                    baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
                    runningMode: 'VIDEO',
                    numHands: 2
                });
            } catch (gpuErr) {
                state.landmarker = await visionMod.HandLandmarker.createFromOptions(fileset, {
                    baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' },
                    runningMode: 'VIDEO',
                    numHands: 2
                });
            }

            if (token !== state.sessionToken) return null;
            if (state.refs.modelStatus) state.refs.modelStatus.textContent = 'MediaPipe v' + MEDIAPIPE_VERSION + ' Ready';
            return state.landmarker;
        } catch (err) {
            if (token === state.sessionToken && state.refs.modelStatus) {
                state.refs.modelStatus.textContent = 'Model / CDN Load Failed';
            }
            throw err;
        } finally {
            state.landmarkerLoading = false;
        }
    }

    function releaseTracks(stream) {
        if (!stream || typeof stream.getTracks !== 'function') return;
        stream.getTracks().forEach(function (track) {
            try { track.stop(); } catch (e) { /* noop */ }
        });
    }

    function stopCamera(reasonText, isError) {
        state.sessionToken += 1;
        state.cameraActive = false;
        state.lastVideoTime = -1;
        state.holdCandidate = 'NONE';
        state.liveGesture = 'NONE';
        state.handConfidence = null;

        if (state.inferenceRafId) {
            cancelAnimationFrame(state.inferenceRafId);
            state.inferenceRafId = null;
        }
        if (state.visualRafId) {
            cancelAnimationFrame(state.visualRafId);
            state.visualRafId = null;
        }

        if (state.stream) {
            releaseTracks(state.stream);
            state.stream = null;
        }

        if (state.refs.video) {
            try { state.refs.video.pause(); } catch (e) { /* noop */ }
            state.refs.video.srcObject = null;
            state.refs.video.removeAttribute('src');
        }

        if (state.refs.stageWrap) state.refs.stageWrap.classList.remove('is-live');
        if (state.refs.landmarkCanvas) {
            var ctx = state.refs.landmarkCanvas.getContext('2d');
            if (ctx) ctx.clearRect(0, 0, state.refs.landmarkCanvas.width, state.refs.landmarkCanvas.height);
        }
        if (state.refs.stopBtn) state.refs.stopBtn.disabled = true;
        if (state.refs.multiHandNote) state.refs.multiHandNote.hidden = true;

        if (isError) {
            setCameraStatus('error', 'Camera Error');
            if (state.refs.handState) state.refs.handState.textContent = 'Unavailable';
            setOverlayMessage('Camera Unavailable', reasonText || 'Could not access the webcam. Use Manual Simulation Controls below.', true);
        } else {
            setCameraStatus('idle', reasonText || 'Camera Off');
            if (state.refs.handState) state.refs.handState.textContent = 'Camera Off';
            setOverlayMessage('Optional Webcam Hand Tracking', PRIVACY_DEFAULT_COPY, isFeatureEnabled('gestureCamera'));
        }

        updateTelemetryUI();
        drawVisualField();
    }

    function mapCameraError(err) {
        var name = err && err.name ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
            return 'Camera permission was denied. Allow camera access in browser settings to retry, or use Manual Simulation Controls on the right.';
        }
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
            return 'No camera hardware was detected on this device. You can still test every visual interaction using Manual Simulation Controls.';
        }
        if (name === 'NotReadableError' || name === 'TrackStartError') {
            return 'Your camera appears to be in use by another application or blocked by hardware privacy settings.';
        }
        if (name === 'OverconstrainedError' || name === 'AbortError') {
            return 'Camera constraints could not be satisfied by this device.';
        }
        return 'Unable to start webcam or hand tracking model (' + (err && err.message ? err.message : 'unknown error') + '). Manual Simulation Controls remain available.';
    }

    async function startCamera() {
        if (!isFeatureEnabled('gesturePlayground') || !isFeatureEnabled('gestureCamera')) return;
        if (state.cameraActive) return;

        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
            stopCamera('This browser does not support navigator.mediaDevices.getUserMedia(). Use Manual Simulation Controls on the right.', true);
            return;
        }

        var token = ++state.sessionToken;
        setCameraStatus('loading', 'Waiting for Permission');
        if (state.refs.stopBtn) state.refs.stopBtn.disabled = false;
        setOverlayMessage('Waiting for Camera Permission', 'Accept the browser permission prompt to preview your local webcam feed, or click Stop Camera / Not Now.', false);

        var stream = null;
        try {
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 }, facingMode: 'user' },
                    audio: false
                });
            } catch (constraintErr) {
                if (constraintErr && constraintErr.name === 'OverconstrainedError') {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                } else {
                    throw constraintErr;
                }
            }

            // Cancellation check if user clicked Stop/Not Now during prompt
            if (token !== state.sessionToken) {
                releaseTracks(stream);
                return;
            }

            state.stream = stream;
            var video = state.refs.video;
            if (video) {
                video.srcObject = stream;
                await video.play().catch(function () { /* autoplay attribute handles playback */ });
            }

            stream.getVideoTracks().forEach(function (track) {
                track.addEventListener('ended', function () {
                    if (token === state.sessionToken && state.cameraActive) {
                        stopCamera('Camera disconnected during use. You can restart when reconnected.', true);
                    }
                });
            });

            if (token !== state.sessionToken) {
                releaseTracks(stream);
                return;
            }

            state.cameraActive = true;
            if (state.refs.stageWrap) state.refs.stageWrap.classList.add('is-live');
            if (state.refs.overlay) state.refs.overlay.hidden = true;

            if (isFeatureEnabled('gestureDetection')) {
                try {
                    await loadHandLandmarker(token);
                } catch (modelErr) {
                    stopCamera('Hand tracking model or CDN could not be loaded cleanly. Camera stream stopped for safety. Manual Simulation Controls remain active.', true);
                    return;
                }
            } else {
                if (state.refs.modelStatus) state.refs.modelStatus.textContent = 'Detection Disabled by Config';
            }

            if (token !== state.sessionToken) return;

            setCameraStatus('ready', isFeatureEnabled('gestureDetection') ? 'Ready — Show a Hand' : 'Camera Preview Active');
            if (state.refs.handState) state.refs.handState.textContent = isFeatureEnabled('gestureDetection') ? 'No Hand Detected' : 'Detection Paused';
            updateTelemetryUI();
            scheduleInferenceLoop(token);
            ensureVisualLoop();
        } catch (err) {
            if (stream) releaseTracks(stream);
            if (token === state.sessionToken) {
                stopCamera(mapCameraError(err), true);
            }
        }
    }

    function applyConfig() {
        if (!state.mounted) return;
        var pgEnabled = isFeatureEnabled('gesturePlayground');
        var camEnabled = pgEnabled && isFeatureEnabled('gestureCamera');

        if (!pgEnabled && state.cameraActive) {
            stopCamera('Camera Off', false);
        } else if (!camEnabled && state.cameraActive) {
            stopCamera('Camera Disabled by Config', false);
        }

        if (state.refs.startBtn) {
            state.refs.startBtn.disabled = !camEnabled;
            if (!camEnabled && state.refs.privacyCopy && !state.cameraActive) {
                state.refs.privacyCopy.textContent = 'Live camera activation is disabled in configuration. Explore the Neon Control Field via Manual Simulation Controls on the right.';
            } else if (camEnabled && state.refs.privacyCopy && !state.cameraActive && state.refs.camChip.getAttribute('data-state') !== 'error') {
                state.refs.privacyCopy.textContent = PRIVACY_DEFAULT_COPY;
            }
        }

        if (!isFeatureEnabled('gestureDetection') && state.refs.modelStatus) {
            state.refs.modelStatus.textContent = 'Detection Disabled by Config';
        } else if (state.refs.modelStatus && !state.landmarker && !state.landmarkerLoading) {
            state.refs.modelStatus.textContent = 'Idle (Loads on Start)';
        }

        if (state.refs.visualDemoWrap) {
            state.refs.visualDemoWrap.setAttribute('data-pg-hidden', isFeatureEnabled('gestureVisualDemo') ? 'false' : 'true');
        }
        if (state.refs.fallbackWrap) {
            state.refs.fallbackWrap.setAttribute('data-pg-hidden', isFeatureEnabled('gestureFallbackControls') ? 'false' : 'true');
        }
        if (state.refs.techInfoCard) {
            state.refs.techInfoCard.setAttribute('data-pg-hidden', isFeatureEnabled('gestureTechnologyInfo') ? 'false' : 'true');
        }
        if (state.refs.driveCard) {
            state.refs.driveCard.setAttribute('data-pg-hidden', isFeatureEnabled('gestureDriveConnection') ? 'false' : 'true');
        }
    }

    function initPlayground() {
        var root = document.getElementById('pg-root');
        if (!root || state.mounted) return;

        state.refs = {
            root: root,
            stageWrap: document.getElementById('pg-stage-wrap'),
            video: document.getElementById('pg-video'),
            landmarkCanvas: document.getElementById('pg-landmark-canvas'),
            overlay: document.getElementById('pg-consent-overlay'),
            overlayTitle: document.getElementById('pg-overlay-title'),
            privacyCopy: document.getElementById('pg-privacy-copy'),
            startBtn: document.getElementById('pg-start-btn'),
            declineBtn: document.getElementById('pg-decline-btn'),
            stopBtn: document.getElementById('pg-stop-btn'),
            camChip: document.getElementById('pg-cam-status-chip'),
            camStatusText: document.getElementById('pg-cam-status-text'),
            modelStatus: document.getElementById('pg-model-status'),
            multiHandNote: document.getElementById('pg-multi-hand-note'),
            fieldChip: document.getElementById('pg-field-state-chip'),
            fieldStateText: document.getElementById('pg-field-state-text'),
            handState: document.getElementById('pg-hand-state'),
            gestureVal: document.getElementById('pg-gesture-val'),
            confidenceVal: document.getElementById('pg-confidence-val'),
            visualDemoWrap: document.getElementById('pg-visual-demo-wrap'),
            fieldCanvas: document.getElementById('pg-field-canvas'),
            sourcePill: document.getElementById('pg-source-pill'),
            modePill: document.getElementById('pg-mode-pill'),
            fallbackWrap: document.getElementById('pg-fallback-wrap'),
            techInfoCard: document.getElementById('pg-tech-info-card'),
            driveCard: document.getElementById('pg-drive-card'),
            gestureCards: root.querySelectorAll('.pg-gesture-card')
        };

        if (state.refs.startBtn) {
            state.refs.startBtn.addEventListener('click', startCamera);
        }

        if (state.refs.declineBtn) {
            state.refs.declineBtn.addEventListener('click', function () {
                stopCamera('Camera Off', false);
                if (state.refs.overlay) {
                    setOverlayMessage(
                        'Manual Mode Active',
                        'No problem — camera remains off. You can interact with the Neon Control Field using the Manual Simulation Controls on the right anytime.',
                        true
                    );
                }
            });
        }

        if (state.refs.stopBtn) {
            state.refs.stopBtn.addEventListener('click', function () {
                stopCamera('Camera Off', false);
            });
        }

        // Manual fallback buttons (never represent themselves as webcam AI confidence)
        root.querySelectorAll('.pg-sim-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var gesture = btn.getAttribute('data-pg-sim');
                state.liveGesture = gesture;
                state.handConfidence = null;
                triggerVisualReaction(gesture, 'manual');
            });
        });

        // Mouse & touch pointer fallback directly inside Neon Control Field
        if (state.refs.fieldCanvas) {
            var handleManualPointer = function (clientX, clientY) {
                if (!isFeatureEnabled('gestureFallbackControls')) return;
                var rect = state.refs.fieldCanvas.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                state.field.pointerX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
                state.field.pointerY = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
                state.liveGesture = 'INDEX_POINT';
                state.handConfidence = null;
                triggerVisualReaction('INDEX_POINT', 'manual');
            };

            state.refs.fieldCanvas.addEventListener('mousemove', function (e) {
                if (!state.cameraActive) handleManualPointer(e.clientX, e.clientY);
            });
            state.refs.fieldCanvas.addEventListener('touchmove', function (e) {
                if (!state.cameraActive && e.touches && e.touches[0]) {
                    handleManualPointer(e.touches[0].clientX, e.touches[0].clientY);
                }
            }, { passive: true });
        }

        // Lifecycle safety: pause/cleanup on page visibility change or unload
        document.addEventListener('visibilitychange', function () {
            if (document.hidden && state.inferenceRafId) {
                cancelAnimationFrame(state.inferenceRafId);
                state.inferenceRafId = null;
            } else if (!document.hidden && state.cameraActive && !state.inferenceRafId) {
                scheduleInferenceLoop(state.sessionToken);
                ensureVisualLoop();
            }
        });

        window.addEventListener('pagehide', function () {
            if (state.stream || state.cameraActive) stopCamera('Camera Off', false);
        });
        window.addEventListener('beforeunload', function () {
            if (state.stream || state.cameraActive) stopCamera('Camera Off', false);
        });

        state.mounted = true;
        applyConfig();
        updateTelemetryUI();
        drawVisualField();
    }

    window.applyPlaygroundConfig = applyConfig;
    window.stopGesturePlaygroundCamera = stopCamera;
    window.PG_GESTURE_CLASSIFIER = classifyLandmarks;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPlayground);
    } else {
        initPlayground();
    }
})();
