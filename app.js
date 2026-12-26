(function () {
    'use strict';

    // Botón desplegable «Ver lista de cartones» y filtro por tipo (guardado en localStorage)
    const CARDS_FILTER_STORAGE = 'bingo_cards_filter_v1';
    const btnToggleCards = document.getElementById('btn-toggle-cards');
    const cardsListPanel = document.getElementById('cards-list-panel');
    const cardsTypeFilter = document.getElementById('cards-type-filter');
    const cardsFilterCount = document.getElementById('cards-filter-count');
    const cardsGridItems = Array.from(document.querySelectorAll('#cards-selector-grid > li'));

    function applyCardsTypeFilter(selectedType, shouldAnnounce) {
        if (!cardsTypeFilter || cardsGridItems.length === 0) {
            return;
        }
        const validOptions = Array.from(cardsTypeFilter.options).map(function (o) { return o.value; });
        const target = validOptions.indexOf(selectedType) !== -1 ? selectedType : 'todos';
        cardsTypeFilter.value = target;

        let visibleCount = 0;
        cardsGridItems.forEach(function (li) {
            const itemTipo = li.dataset.cardTipo || '90';
            const show = (target === 'todos' || itemTipo === target);
            li.hidden = !show;
            if (show) {
                visibleCount++;
            }
        });

        const msg = visibleCount === 1
            ? 'Mostrando 1 cartón.'
            : 'Mostrando ' + visibleCount + ' cartones.';
        if (cardsFilterCount) {
            cardsFilterCount.textContent = msg;
        }
        if (shouldAnnounce) {
            const optText = cardsTypeFilter.options[cardsTypeFilter.selectedIndex]
                ? cardsTypeFilter.options[cardsTypeFilter.selectedIndex].text
                : '';
            announce('Filtro aplicado: ' + optText + '. ' + msg);
        }
    }

    if (cardsTypeFilter) {
        let savedFilter = 'todos';
        try {
            savedFilter = window.localStorage.getItem(CARDS_FILTER_STORAGE) || 'todos';
        } catch (err) {
            savedFilter = 'todos';
        }
        applyCardsTypeFilter(savedFilter, false);

        cardsTypeFilter.addEventListener('change', function () {
            const chosen = cardsTypeFilter.value;
            try {
                window.localStorage.setItem(CARDS_FILTER_STORAGE, chosen);
            } catch (err) {
                // Ignorar
            }
            applyCardsTypeFilter(chosen, true);
        });
    }

    if (btnToggleCards && cardsListPanel) {
        const originalCardsLabel = btnToggleCards.textContent.trim();
        btnToggleCards.addEventListener('click', function () {
            const isOpen = !cardsListPanel.hidden;
            cardsListPanel.hidden = isOpen;
            btnToggleCards.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
            btnToggleCards.textContent = isOpen
                ? originalCardsLabel
                : originalCardsLabel.replace(/^Ver/, 'Ocultar');
        });
    }

    // Selector de modalidad (90 bolas / 80 bolas 4x4 / 80 bolas 4x5) en formularios manual y de edición
    Array.from(document.querySelectorAll('[data-tipo-toggle]')).forEach(function (selectEl) {
        const prefix = selectEl.dataset.tipoToggle;
        const fila4Wrap = document.getElementById(prefix + '-fila4-wrap');
        const fila4Input = document.getElementById(prefix + '-fila4');
        const helpEl = document.getElementById(prefix + '-help-text');
        const f1 = document.getElementById(prefix + '-fila1');
        const f2 = document.getElementById(prefix + '-fila2');
        const f3 = document.getElementById(prefix + '-fila3');

        function updateTipoFields() {
            const val = selectEl.value;
            const has4Rows = (val === '80' || val === '80_5');
            if (fila4Wrap) {
                fila4Wrap.hidden = !has4Rows;
            }
            if (fila4Input) {
                fila4Input.required = has4Rows;
            }
            if (helpEl) {
                if (val === '80') {
                    helpEl.textContent = 'Introduce exactamente 4 números por fila (del 1 al 80), separados por comas o espacios, uno por columna (1-20, 21-40, 41-60, 61-80).';
                } else if (val === '80_5') {
                    helpEl.textContent = 'Introduce exactamente 5 números por fila (del 1 al 80), separados por comas o espacios, sin repetir números en el cartón (4 filas × 5 números = 20 números).';
                } else {
                    helpEl.textContent = 'Introduce exactamente 5 números por fila (del 1 al 90), separados por comas o espacios, sin repetir números ni repetir columna en la misma fila.';
                }
            }
            if (prefix === 'manual' && f1 && f2 && f3) {
                if (val === '80') {
                    f1.placeholder = 'Ej. 3, 24, 45, 62';
                    f2.placeholder = 'Ej. 8, 29, 51, 70';
                    f3.placeholder = 'Ej. 14, 33, 55, 74';
                    if (fila4Input) { fila4Input.placeholder = 'Ej. 19, 39, 59, 79'; }
                } else if (val === '80_5') {
                    f1.placeholder = 'Ej. 3, 18, 34, 52, 71';
                    f2.placeholder = 'Ej. 7, 22, 40, 58, 74';
                    f3.placeholder = 'Ej. 11, 27, 45, 63, 77';
                    if (fila4Input) { fila4Input.placeholder = 'Ej. 15, 31, 49, 68, 80'; }
                } else {
                    f1.placeholder = 'Ej. 3, 21, 45, 62, 80';
                    f2.placeholder = 'Ej. 11, 34, 52, 70, 84';
                    f3.placeholder = 'Ej. 8, 29, 48, 67, 90';
                }
            }
        }

        selectEl.addEventListener('change', updateTipoFields);
        updateTipoFields();
    });

    // Botón desplegable «Herramientas» en la pantalla principal
    const btnToggleTools = document.getElementById('btn-toggle-tools');
    const toolsPanel = document.getElementById('tools-panel');
    if (btnToggleTools && toolsPanel) {
        btnToggleTools.addEventListener('click', function () {
            const isOpen = !toolsPanel.hidden;
            toolsPanel.hidden = isOpen;
            btnToggleTools.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        });
    }

    // Diálogo de Ayuda (funciona en pantalla inicial y durante la partida)
    const helpDialog = document.getElementById('help-dialog');
    const closeHelpBtn = document.getElementById('btn-close-help');
    const openHelpBtns = Array.from(document.querySelectorAll('[data-open-help]'));
    let lastHelpTrigger = null;

    function openHelpDialog(trigger) {
        if (!helpDialog) {
            return;
        }
        lastHelpTrigger = trigger || null;
        if (typeof helpDialog.showModal === 'function') {
            helpDialog.showModal();
        } else {
            helpDialog.setAttribute('open', 'open');
        }
        if (closeHelpBtn) {
            closeHelpBtn.focus();
        }
    }

    function closeHelpDialog() {
        if (!helpDialog) {
            return;
        }
        if (typeof helpDialog.close === 'function') {
            helpDialog.close();
        } else {
            helpDialog.removeAttribute('open');
        }
        if (lastHelpTrigger) {
            lastHelpTrigger.focus();
        }
    }

    openHelpBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            openHelpDialog(btn);
        });
    });

    if (closeHelpBtn) {
        closeHelpBtn.addEventListener('click', closeHelpDialog);
    }

    if (helpDialog) {
        helpDialog.addEventListener('cancel', function () {
            if (lastHelpTrigger) {
                window.setTimeout(function () { lastHelpTrigger.focus(); }, 0);
            }
        });
    }

    // Preferencias globales de accesibilidad, verbalización y sonido (se configuran en la pantalla principal)
    const PREFS_KEY = 'bingo_accesible_prefs_v1';
    const srAnnouncer = document.getElementById('sr-announcer');
    const accessibilityCheckbox = document.getElementById('opt-accessibility');
    const accessibilitySuboptions = document.getElementById('accessibility-suboptions');
    const verbositySelect = document.getElementById('verbosity-mode');
    const sayDistanceCheckbox = document.getElementById('opt-say-distance');
    const soundCheckbox = document.getElementById('sound-enabled');
    const btnTestSound = document.getElementById('btn-test-sound');

    let audioCtx = null;
    let announceTimer = null;
    let announceToggle = false;

    const prefs = {
        accessibility: true,
        verbosity: 'breve', // 'breve' | 'detallada'
        sayDistance: true,
        sound: true
    };

    function loadPrefs() {
        try {
            const raw = window.localStorage.getItem(PREFS_KEY);
            if (!raw) {
                return;
            }
            const parsed = JSON.parse(raw);
            if (typeof parsed.accessibility === 'boolean') {
                prefs.accessibility = parsed.accessibility;
            }
            if (parsed.verbosity === 'breve' || parsed.verbosity === 'detallada') {
                prefs.verbosity = parsed.verbosity;
            }
            if (typeof parsed.sayDistance === 'boolean') {
                prefs.sayDistance = parsed.sayDistance;
            }
            if (typeof parsed.sound === 'boolean') {
                prefs.sound = parsed.sound;
            }
        } catch (err) {
            // Ignorar errores de almacenamiento
        }
    }

    function savePrefs() {
        try {
            window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch (err) {
            // Ignorar errores de almacenamiento
        }
    }

    function syncPrefsUI() {
        if (accessibilityCheckbox) {
            accessibilityCheckbox.checked = prefs.accessibility;
        }
        if (accessibilitySuboptions) {
            accessibilitySuboptions.hidden = !prefs.accessibility;
        }
        if (verbositySelect) {
            verbositySelect.value = prefs.verbosity;
        }
        if (sayDistanceCheckbox) {
            sayDistanceCheckbox.checked = prefs.sayDistance;
        }
        if (soundCheckbox) {
            soundCheckbox.checked = prefs.sound;
        }
    }

    function getAudioContext() {
        if (!prefs.sound) {
            return null;
        }
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            return null;
        }
        if (!audioCtx) {
            audioCtx = new AudioContextClass();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    }

    function playTone(freq, startOffset, duration, type, volume) {
        const ctx = getAudioContext();
        if (!ctx) {
            return;
        }
        const now = ctx.currentTime + startOffset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume || 0.22, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    function playHitSound() {
        playTone(587.33, 0, 0.14, 'triangle', 0.25);
        playTone(880.0, 0.11, 0.22, 'triangle', 0.28);
    }

    function playMissSound() {
        playTone(220.0, 0, 0.12, 'sine', 0.12);
    }

    function playLineaSound() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach(function (n, idx) {
            playTone(n, idx * 0.11, 0.26, 'triangle', 0.28);
        });
    }

    function playBingoSound() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51];
        notes.forEach(function (n, idx) {
            playTone(n, idx * 0.12, idx === notes.length - 1 ? 0.55 : 0.22, 'triangle', 0.3);
        });
    }

    // Única función de anuncio para lector de pantalla:
    // Usa role="alert" + texto alternado para interrumpir inmediatamente al lector (incluso si se repite "No.")
    function announce(message, delayMs) {
        if (!srAnnouncer) {
            return;
        }
        if (announceTimer) {
            window.clearTimeout(announceTimer);
            announceTimer = null;
        }
        srAnnouncer.innerHTML = '';
        announceToggle = !announceToggle;
        const text = announceToggle ? message : (message + '\u200B');
        const wait = typeof delayMs === 'number' ? delayMs : 120;

        announceTimer = window.setTimeout(function () {
            const alertNode = document.createElement('span');
            alertNode.setAttribute('role', 'alert');
            alertNode.textContent = text;
            srAnnouncer.appendChild(alertNode);
            announceTimer = null;
        }, wait);
    }

    loadPrefs();
    syncPrefsUI();

    if (accessibilityCheckbox) {
        accessibilityCheckbox.addEventListener('change', function () {
            prefs.accessibility = accessibilityCheckbox.checked;
            savePrefs();
            syncPrefsUI();
            announce(prefs.accessibility ? 'Modo accesibilidad activado.' : 'Modo accesibilidad desactivado.');
        });
    }

    if (verbositySelect) {
        verbositySelect.addEventListener('change', function () {
            prefs.verbosity = verbositySelect.value === 'detallada' ? 'detallada' : 'breve';
            savePrefs();
            announce('Verbalización cambiada a modo ' + prefs.verbosity + '.');
        });
    }

    if (sayDistanceCheckbox) {
        sayDistanceCheckbox.addEventListener('change', function () {
            prefs.sayDistance = sayDistanceCheckbox.checked;
            savePrefs();
            announce(prefs.sayDistance ? 'Aviso de distancia a línea y bingo activado.' : 'Aviso de distancia a línea y bingo desactivado.');
        });
    }

    if (soundCheckbox) {
        soundCheckbox.addEventListener('change', function () {
            prefs.sound = soundCheckbox.checked;
            savePrefs();
            announce(prefs.sound ? 'Sonido activado.' : 'Sonido desactivado.');
        });
    }

    if (btnTestSound) {
        btnTestSound.addEventListener('click', function () {
            if (!prefs.sound) {
                announce('El sonido está desactivado.');
                return;
            }
            playHitSound();
            announce('Sonido de aviso reproducido.');
        });
    }

    // Gestión local de la clave API de Gemini (solo en este navegador)
    const GEMINI_KEY_STORAGE = 'bingo_gemini_api_key';
    const geminiKeyInput = document.getElementById('gemini-api-key');
    const geminiKeyStatus = document.getElementById('gemini-key-status');
    const btnToggleGeminiKey = document.getElementById('btn-toggle-gemini-key');
    const btnSaveGeminiKey = document.getElementById('btn-save-gemini-key');
    const btnClearGeminiKey = document.getElementById('btn-clear-gemini-key');

    function refreshGeminiKeyUI() {
        if (!geminiKeyStatus) {
            return;
        }
        let saved = '';
        try {
            saved = window.localStorage.getItem(GEMINI_KEY_STORAGE) || '';
        } catch (err) {
            saved = '';
        }
        if (geminiKeyInput) {
            geminiKeyInput.value = saved;
        }
        if (saved.length > 0) {
            const tail = saved.length > 4 ? saved.slice(-4) : '****';
            geminiKeyStatus.textContent = 'Clave guardada en este dispositivo (terminada en …' + tail + ').';
            geminiKeyStatus.className = 'gemini-key-status is-saved';
        } else {
            geminiKeyStatus.textContent = 'No hay clave guardada todavía.';
            geminiKeyStatus.className = 'gemini-key-status';
        }
    }

    if (geminiKeyInput && geminiKeyStatus) {
        refreshGeminiKeyUI();

        if (btnToggleGeminiKey) {
            btnToggleGeminiKey.addEventListener('click', function () {
                const isPass = geminiKeyInput.type === 'password';
                geminiKeyInput.type = isPass ? 'text' : 'password';
                btnToggleGeminiKey.textContent = isPass ? 'Ocultar clave' : 'Mostrar clave';
            });
        }

        if (btnSaveGeminiKey) {
            btnSaveGeminiKey.addEventListener('click', function () {
                const val = geminiKeyInput.value.trim();
                if (!val) {
                    geminiKeyStatus.textContent = 'Introduce una clave API antes de guardar.';
                    geminiKeyStatus.className = 'gemini-key-status is-warn';
                    announce('Introduce una clave API antes de guardar.');
                    geminiKeyInput.focus();
                    return;
                }
                try {
                    window.localStorage.setItem(GEMINI_KEY_STORAGE, val);
                    refreshGeminiKeyUI();
                    announce('Clave API de Gemini guardada en este dispositivo.');
                } catch (err) {
                    geminiKeyStatus.textContent = 'No se pudo guardar la clave en el navegador.';
                    geminiKeyStatus.className = 'gemini-key-status is-warn';
                    announce('No se pudo guardar la clave en el navegador.');
                }
            });
        }

        if (btnClearGeminiKey) {
            btnClearGeminiKey.addEventListener('click', function () {
                try {
                    window.localStorage.removeItem(GEMINI_KEY_STORAGE);
                } catch (err) {
                    // Ignorar
                }
                geminiKeyInput.type = 'password';
                if (btnToggleGeminiKey) {
                    btnToggleGeminiKey.textContent = 'Mostrar clave';
                }
                refreshGeminiKeyUI();
                announce('Clave API de Gemini borrada de este dispositivo.');
            });
        }
    }

    // =========================================================================
    // CACHÉ DE AUDIOS DEL BOMBO EN SEGUNDO PLANO (Cache Storage API)
    // =========================================================================
    const AUDIO_CACHE_NAME = 'bingo-audios-v1';
    const TOTAL_AUDIO_FILES = 90;
    const audioCacheStatusEl = document.getElementById('audio-cache-status');
    const btnClearAudioCache = document.getElementById('btn-clear-audio-cache');
    const audioObjectUrls = new Map();
    const decodedAudioBuffers = new Map();
    let bomboAudioCtx = null;
    let audioPreloadAborted = false;

    function getBomboAudioContext() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            return null;
        }
        if (!bomboAudioCtx) {
            bomboAudioCtx = new AudioContextClass();
        }
        return bomboAudioCtx;
    }

    // Desbloquea el AudioContext dentro del gesto de clic del usuario (imprescindible en iOS/iPhone)
    function unlockBomboAudioContext() {
        const ctx = getBomboAudioContext();
        if (!ctx) {
            return;
        }
        try {
            if (ctx.state === 'suspended') {
                ctx.resume();
            }
            const silentBuffer = ctx.createBuffer(1, 1, 22050);
            const source = ctx.createBufferSource();
            source.buffer = silentBuffer;
            source.connect(ctx.destination);
            source.start(0);
        } catch (err) {
            // Ignorar si ya está desbloqueado
        }
    }

    async function getCachedAudioArrayBuffer(num) {
        const url = getAudioUrl(num);
        if ('caches' in window) {
            try {
                const cache = await window.caches.open(AUDIO_CACHE_NAME);
                let resp = await cache.match(url);
                if (!resp) {
                    const fetched = await window.fetch(url);
                    if (fetched && fetched.ok) {
                        await cache.put(url, fetched.clone());
                        resp = fetched;
                    }
                }
                if (resp) {
                    return await resp.arrayBuffer();
                }
            } catch (err) {
                // Fallback a fetch directo
            }
        }
        const direct = await window.fetch(url);
        if (!direct.ok) {
            throw new Error('HTTP ' + direct.status);
        }
        return await direct.arrayBuffer();
    }

    function getAudioUrl(num) {
        return 'audios/' + num + '.m4a';
    }

    function updateAudioCacheStatus(text) {
        if (audioCacheStatusEl) {
            audioCacheStatusEl.textContent = text;
        }
    }

    async function preloadAudiosInBackground() {
        if (!('caches' in window)) {
            updateAudioCacheStatus('Caché de audios no disponible en este navegador (se reproducirán en línea).');
            return;
        }
        try {
            const cache = await window.caches.open(AUDIO_CACHE_NAME);
            const missing = [];
            let cachedCount = 0;

            for (let n = 1; n <= TOTAL_AUDIO_FILES; n++) {
                const match = await cache.match(getAudioUrl(n));
                if (match) {
                    cachedCount++;
                } else {
                    missing.push(n);
                }
            }

            if (missing.length === 0) {
                updateAudioCacheStatus('Caché de audios del bombo: ' + cachedCount + ' de ' + TOTAL_AUDIO_FILES + ' listos.');
                return;
            }

            updateAudioCacheStatus('Cargando audios en segundo plano: ' + cachedCount + ' de ' + TOTAL_AUDIO_FILES + '…');

            const batchSize = 4;
            for (let i = 0; i < missing.length; i += batchSize) {
                if (audioPreloadAborted) {
                    return;
                }
                const batch = missing.slice(i, i + batchSize);
                await Promise.all(batch.map(async function (num) {
                    if (audioPreloadAborted) {
                        return;
                    }
                    const url = getAudioUrl(num);
                    try {
                        const resp = await window.fetch(url);
                        if (resp && resp.ok && !audioPreloadAborted) {
                            await cache.put(url, resp.clone());
                            cachedCount++;
                        }
                    } catch (err) {
                        // Reintentar en la siguiente sesión
                    }
                }));
                if (!audioPreloadAborted) {
                    updateAudioCacheStatus(
                        cachedCount >= TOTAL_AUDIO_FILES
                            ? 'Caché de audios del bombo: ' + TOTAL_AUDIO_FILES + ' de ' + TOTAL_AUDIO_FILES + ' listos.'
                            : 'Cargando audios en segundo plano: ' + cachedCount + ' de ' + TOTAL_AUDIO_FILES + '…'
                    );
                }
            }
        } catch (err) {
            updateAudioCacheStatus('Caché de audios: no se pudo consultar.');
        }
    }

    async function getCachedAudioSrc(num) {
        if (audioObjectUrls.has(num)) {
            return audioObjectUrls.get(num);
        }
        const url = getAudioUrl(num);
        if ('caches' in window) {
            try {
                const cache = await window.caches.open(AUDIO_CACHE_NAME);
                let resp = await cache.match(url);
                if (!resp) {
                    const fetched = await window.fetch(url);
                    if (fetched && fetched.ok) {
                        await cache.put(url, fetched.clone());
                        resp = fetched;
                    }
                }
                if (resp) {
                    const blob = await resp.blob();
                    const objUrl = URL.createObjectURL(blob);
                    audioObjectUrls.set(num, objUrl);
                    return objUrl;
                }
            } catch (err) {
                // Fallback a URL directa
            }
        }
        return url;
    }

    if (btnClearAudioCache) {
        btnClearAudioCache.addEventListener('click', async function () {
            audioPreloadAborted = true;
            audioObjectUrls.forEach(function (objUrl) {
                try { URL.revokeObjectURL(objUrl); } catch (err) { /* ignorar */ }
            });
            audioObjectUrls.clear();
            decodedAudioBuffers.clear();

            if ('caches' in window) {
                try {
                    await window.caches.delete(AUDIO_CACHE_NAME);
                    updateAudioCacheStatus('Caché de audios borrada (0 de ' + TOTAL_AUDIO_FILES + ').');
                    announce('Caché de audios borrada.');
                } catch (err) {
                    updateAudioCacheStatus('No se pudo borrar la caché de audios.');
                    announce('No se pudo borrar la caché de audios.');
                }
            } else {
                updateAudioCacheStatus('Este navegador no usa caché local de audios.');
                announce('Este navegador no usa caché local de audios.');
            }
        });
    }

    // Iniciar precarga en segundo plano en inicio y en la pantalla del bombo (sin bloquear la carga)
    if (audioCacheStatusEl || document.getElementById('bombo-app')) {
        window.setTimeout(function () {
            if (!audioPreloadAborted) {
                preloadAudiosInBackground();
            }
        }, 700);
    }

    // =========================================================================
    // BOMBO / CANTADOR AUTOMÁTICO DE NÚMEROS (independiente o integrado en partida)
    // =========================================================================
    const bomboApp = document.getElementById('bombo-app');
    const bingoAppRoot = document.getElementById('bingo-app');
    let stopBomboExternal = null;

    if (bomboApp) {
        const BOMBO_SPEED_KEY = 'bingo_bombo_speed_v1';
        const bomboMaxSelect = document.getElementById('bombo-max-balls');
        const bomboSpeedSelect = document.getElementById('bombo-speed');
        const btnBomboStart = document.getElementById('btn-bombo-start');
        const btnBomboPause = document.getElementById('btn-bombo-pause');
        const btnBomboStop = document.getElementById('btn-bombo-stop');
        const btnBomboToggleCalled = document.getElementById('btn-bombo-toggle-called');
        const bomboCurrentBall = document.getElementById('bombo-current-ball');
        const bomboStateText = document.getElementById('bombo-state-text');
        const bomboCounter = document.getElementById('bombo-counter');
        const bomboCalledPanel = document.getElementById('bombo-called-panel');
        const bomboSortedList = document.getElementById('bombo-sorted-list');
        const bomboRecentList = document.getElementById('bombo-recent-list');
        const bomboBoard = document.getElementById('bombo-board');
        const bomboLinkHome = document.getElementById('link-home');

        const fixedMaxAttr = Number(bomboApp.dataset.bomboFixedMax || 0);
        let bomboMax = fixedMaxAttr > 0 ? fixedMaxAttr : 90;
        let bomboPool = [];
        let bomboCalled = [];
        let bomboRunning = false;
        let bomboPaused = false;
        let bomboTimer = null;
        let currentSourceNode = null;
        let sharedFallbackAudio = null;
        let runSessionId = 0;

        // Restaurar velocidad guardada
        if (bomboSpeedSelect) {
            try {
                const savedSpeed = window.localStorage.getItem(BOMBO_SPEED_KEY);
                if (savedSpeed && Array.from(bomboSpeedSelect.options).some(function (o) { return o.value === savedSpeed; })) {
                    bomboSpeedSelect.value = savedSpeed;
                }
            } catch (err) { /* ignorar */ }

            bomboSpeedSelect.addEventListener('change', function () {
                try {
                    window.localStorage.setItem(BOMBO_SPEED_KEY, bomboSpeedSelect.value);
                } catch (err) { /* ignorar */ }
                const v = bomboSpeedSelect.value;
                const label = v === '1' ? '1 segundo' : (v.replace('.', ',') + ' segundos');
                announce('Pausa entre números ajustada a ' + label + '.');
            });
        }

        function shuffleArray(arr) {
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = arr[i];
                arr[i] = arr[j];
                arr[j] = tmp;
            }
            return arr;
        }

        function stopCurrentAudio() {
            if (currentSourceNode) {
                try {
                    currentSourceNode.onended = null;
                    currentSourceNode.stop(0);
                } catch (err) { /* ignorar */ }
                currentSourceNode = null;
            }
            if (sharedFallbackAudio) {
                try {
                    sharedFallbackAudio.pause();
                    sharedFallbackAudio.currentTime = 0;
                } catch (err) { /* ignorar */ }
            }
        }

        stopBomboExternal = function () {
            bomboRunning = false;
            runSessionId++;
            if (bomboTimer) {
                window.clearTimeout(bomboTimer);
                bomboTimer = null;
            }
            stopCurrentAudio();
        };

        function renderBomboBoard() {
            if (!bomboBoard) {
                return;
            }
            const calledSet = new Set(bomboCalled);
            bomboBoard.innerHTML = '';
            for (let n = 1; n <= bomboMax; n++) {
                const cell = document.createElement('span');
                cell.className = 'bombo-board-cell' + (calledSet.has(n) ? ' is-called' : '');
                cell.textContent = String(n);
                bomboBoard.appendChild(cell);
            }
        }

        function updateBomboUI() {
            const calledCount = bomboCalled.length;
            const remaining = Math.max(0, bomboMax - calledCount);

            if (bomboCurrentBall) {
                bomboCurrentBall.textContent = calledCount > 0 ? String(bomboCalled[calledCount - 1]) : '—';
            }
            if (bomboCounter) {
                bomboCounter.textContent = 'Cantados: ' + calledCount + ' de ' + bomboMax + ' · Quedan: ' + remaining;
            }
            if (bomboStateText) {
                if (bomboRunning) {
                    bomboStateText.textContent = 'Cantando números automáticamente…';
                } else if (bomboPaused) {
                    bomboStateText.textContent = 'En pausa. Pulsa «Reanudar» para continuar.';
                } else if (calledCount === bomboMax && calledCount > 0) {
                    bomboStateText.textContent = '¡Se han cantado todas las bolas (' + bomboMax + ')!';
                } else {
                    bomboStateText.textContent = 'Listo para empezar. Pulsa «Empezar a cantar».';
                }
            }

            if (btnBomboStart) {
                btnBomboStart.disabled = bomboRunning || (calledCount >= bomboMax && calledCount > 0);
                btnBomboStart.textContent = bomboPaused ? 'Reanudar' : 'Empezar a cantar';
            }
            if (btnBomboPause) {
                btnBomboPause.disabled = !bomboRunning;
            }
            if (btnBomboStop) {
                btnBomboStop.disabled = (!bomboRunning && !bomboPaused && calledCount === 0);
            }
            if (bomboMaxSelect) {
                bomboMaxSelect.disabled = (bomboRunning || bomboPaused || calledCount > 0);
            }

            if (btnBomboToggleCalled && bomboCalledPanel) {
                const isOpen = !bomboCalledPanel.hidden;
                btnBomboToggleCalled.textContent = (isOpen ? 'Ocultar' : 'Ver') + ' números cantados (' + calledCount + ')';
            }

            if (bomboSortedList) {
                if (calledCount === 0) {
                    bomboSortedList.textContent = 'Todavía no se ha cantado ningún número.';
                } else {
                    const sorted = bomboCalled.slice().sort(function (a, b) { return a - b; });
                    bomboSortedList.textContent = sorted.join(', ');
                }
            }
            if (bomboRecentList) {
                if (calledCount === 0) {
                    bomboRecentList.textContent = 'Todavía no se ha cantado ningún número.';
                } else {
                    bomboRecentList.textContent = bomboCalled.slice().reverse().join(', ');
                }
            }

            renderBomboBoard();
        }

        // Reproducción mediante Web Audio API (desbloqueada en el clic -> nunca se corta en iPhone/iOS)
        function playBomboNumberAudio(num, sessionId) {
            return new Promise(async function (resolve) {
                if (sessionId !== runSessionId || !bomboRunning) {
                    resolve();
                    return;
                }

                const ctx = getBomboAudioContext();
                if (ctx) {
                    try {
                        if (ctx.state === 'suspended') {
                            await ctx.resume();
                        }
                        let buffer = decodedAudioBuffers.get(num);
                        if (!buffer) {
                            const arrayBuf = await getCachedAudioArrayBuffer(num);
                            if (sessionId !== runSessionId || !bomboRunning) {
                                resolve();
                                return;
                            }
                            buffer = await new Promise(function (resDecode, rejDecode) {
                                const p = ctx.decodeAudioData(arrayBuf.slice(0), resDecode, rejDecode);
                                if (p && typeof p.then === 'function') {
                                    p.then(resDecode, rejDecode);
                                }
                            });
                            decodedAudioBuffers.set(num, buffer);
                        }

                        if (sessionId !== runSessionId || !bomboRunning) {
                            resolve();
                            return;
                        }

                        stopCurrentAudio();
                        const source = ctx.createBufferSource();
                        source.buffer = buffer;
                        source.connect(ctx.destination);
                        currentSourceNode = source;

                        let done = false;
                        function finishWebAudio() {
                            if (done) {
                                return;
                            }
                            done = true;
                            window.clearTimeout(safetyTimer);
                            if (currentSourceNode === source) {
                                currentSourceNode = null;
                            }
                            resolve();
                        }

                        const durationMs = Math.ceil((buffer.duration || 2) * 1000) + 1500;
                        const safetyTimer = window.setTimeout(finishWebAudio, durationMs);
                        source.onended = finishWebAudio;
                        source.start(0);
                        return;
                    } catch (err) {
                        // Si falla Web Audio por cualquier motivo, intentar fallback con un único <audio>
                    }
                }

                // Fallback: reutilizar siempre el mismo elemento <audio>
                try {
                    const src = await getCachedAudioSrc(num);
                    if (sessionId !== runSessionId || !bomboRunning) {
                        resolve();
                        return;
                    }
                    stopCurrentAudio();
                    if (!sharedFallbackAudio) {
                        sharedFallbackAudio = new window.Audio();
                    }
                    const audio = sharedFallbackAudio;
                    let done = false;

                    function finishFallback() {
                        if (done) {
                            return;
                        }
                        done = true;
                        window.clearTimeout(safetyTimer);
                        audio.removeEventListener('ended', finishFallback);
                        audio.removeEventListener('error', finishFallback);
                        resolve();
                    }

                    const safetyTimer = window.setTimeout(finishFallback, 6000);
                    audio.addEventListener('ended', finishFallback);
                    audio.addEventListener('error', finishFallback);
                    audio.src = src;
                    const playPromise = audio.play();
                    if (playPromise && typeof playPromise.catch === 'function') {
                        playPromise.catch(finishFallback);
                    }
                } catch (err) {
                    resolve();
                }
            });
        }

        async function drawNextBomboBall(sessionId) {
            if (sessionId !== runSessionId || !bomboRunning) {
                return;
            }
            if (bomboPool.length === 0) {
                bomboRunning = false;
                bomboPaused = false;
                updateBomboUI();
                announce('Se han cantado todos los números.');
                return;
            }

            const nextNum = bomboPool.pop();
            bomboCalled.push(nextNum);
            updateBomboUI();

            await playBomboNumberAudio(nextNum, sessionId);

            if (sessionId !== runSessionId || !bomboRunning) {
                return;
            }
            if (bomboPool.length === 0) {
                bomboRunning = false;
                bomboPaused = false;
                updateBomboUI();
                announce('Se han cantado todos los números.');
                return;
            }

            const delaySec = bomboSpeedSelect ? Number(bomboSpeedSelect.value) || 4 : 4;
            bomboTimer = window.setTimeout(function () {
                drawNextBomboBall(sessionId);
            }, delaySec * 1000);
        }

        if (bomboMaxSelect) {
            bomboMaxSelect.addEventListener('change', function () {
                bomboMax = Number(bomboMaxSelect.value) === 80 ? 80 : 90;
                updateBomboUI();
            });
        }

        if (btnBomboStart) {
            btnBomboStart.addEventListener('click', function () {
                if (bomboRunning) {
                    return;
                }
                // Desbloquear audio inmediatamente en el gesto del usuario (clave en iPhone/iPad)
                unlockBomboAudioContext();

                if (!bomboPaused && bomboCalled.length === 0) {
                    if (fixedMaxAttr > 0) {
                        bomboMax = fixedMaxAttr;
                    } else {
                        bomboMax = bomboMaxSelect && Number(bomboMaxSelect.value) === 80 ? 80 : 90;
                    }
                    bomboPool = [];
                    for (let n = 1; n <= bomboMax; n++) {
                        bomboPool.push(n);
                    }
                    shuffleArray(bomboPool);
                }
                bomboRunning = true;
                bomboPaused = false;
                runSessionId++;
                const currentSession = runSessionId;
                updateBomboUI();
                drawNextBomboBall(currentSession);
            });
        }

        if (btnBomboPause) {
            btnBomboPause.addEventListener('click', function () {
                if (!bomboRunning) {
                    return;
                }
                bomboRunning = false;
                bomboPaused = true;
                runSessionId++;
                if (bomboTimer) {
                    window.clearTimeout(bomboTimer);
                    bomboTimer = null;
                }
                stopCurrentAudio();
                updateBomboUI();
                announce('Bombo en pausa.');
            });
        }

        if (btnBomboStop) {
            btnBomboStop.addEventListener('click', function () {
                if (bomboCalled.length > 0) {
                    const confirmed = window.confirm('¿Seguro que quieres parar y reiniciar la partida del bombo?');
                    if (!confirmed) {
                        return;
                    }
                }
                bomboRunning = false;
                bomboPaused = false;
                runSessionId++;
                if (bomboTimer) {
                    window.clearTimeout(bomboTimer);
                    bomboTimer = null;
                }
                stopCurrentAudio();
                bomboPool = [];
                bomboCalled = [];
                updateBomboUI();
                announce('Partida del bombo reiniciada.');
            });
        }

        if (btnBomboToggleCalled && bomboCalledPanel) {
            btnBomboToggleCalled.addEventListener('click', function () {
                const isOpen = !bomboCalledPanel.hidden;
                bomboCalledPanel.hidden = isOpen;
                btnBomboToggleCalled.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
                updateBomboUI();
            });
        }

        if (bomboLinkHome && !bingoAppRoot) {
            bomboLinkHome.addEventListener('click', function (event) {
                if (bomboCalled.length > 0 || bomboRunning) {
                    event.preventDefault();
                    const confirmed = window.confirm('¿Seguro que quieres salir del bombo y volver al inicio? Se perderá la partida actual.');
                    if (!confirmed) {
                        return;
                    }
                    if (stopBomboExternal) {
                        stopBomboExternal();
                    }
                    window.location.href = bomboLinkHome.getAttribute('href') || 'index.php';
                }
            });
        }

        updateBomboUI();
    }

    const root = bingoAppRoot;
    if (!root) {
        return;
    }

    const cartonId = Number(root.dataset.cartonId);
    const cartonBadge = root.dataset.cartonBadge || '';
    const cartonTema = root.dataset.cartonTema || 'azul-rojo';
    const cardTipo = root.dataset.tipo || '90';
    const maxBola = Number(root.dataset.maxBola) || 90;
    const numRows = Number(root.dataset.rows) || 3;
    const numCols = Number(root.dataset.cols) || 9;
    let colHeaders = [];
    try {
        colHeaders = JSON.parse(root.dataset.colHeaders || '[]');
    } catch (err) {
        colHeaders = [];
    }

    const STORAGE_KEY = 'bingo_accesible_carton_' + cartonId;

    const gameControlsTop = document.getElementById('game-controls-top');
    const form = document.getElementById('call-form');
    const input = document.getElementById('numero-cantado');
    const statusBanner = document.getElementById('status-banner');
    const prizeBanner = document.getElementById('prize-banner');
    const cardWrapper = document.getElementById('card-wrapper');

    const countMarkedEl = document.getElementById('stat-marked');
    const countRemainingEl = document.getElementById('stat-remaining');
    const linesStatusEl = document.getElementById('stat-lines');
    const historyListEl = document.getElementById('history-list');
    const historyEmptyEl = document.getElementById('history-empty');

    const linkHome = document.getElementById('link-home');
    const btnUndo = document.getElementById('btn-undo');
    const btnReadMissing = document.getElementById('btn-read-missing');
    const btnCopyImage = document.getElementById('btn-copy-image');
    const btnDownloadImage = document.getElementById('btn-download-image');
    const btnShowBig = document.getElementById('btn-show-big');
    const btnShowBigPrize = document.getElementById('btn-show-big-prize');
    const prizeVerifyWrap = document.getElementById('prize-verify-wrap');
    const bigCardDialog = document.getElementById('big-card-dialog');
    const btnCloseBig = document.getElementById('btn-close-big');
    const bigCardStatus = document.getElementById('big-card-status');
    const bigCardImg = document.getElementById('big-card-img');
    const bigCardNumbers = document.getElementById('big-card-numbers');
    let lastBigTrigger = null;

    const cellButtons = Array.from(document.querySelectorAll('.cell-btn'));
    const cellMap = new Map();
    const rowCells = Array.from({ length: numRows }, function () { return []; });
    const gridMatrix = Array.from({ length: numRows }, function () {
        return Array(numCols).fill(null);
    });

    cellButtons.forEach(function (btn) {
        const num = Number(btn.dataset.num);
        const row = Number(btn.dataset.row);
        const col = Number(btn.dataset.col);
        cellMap.set(num, btn);
        if (rowCells[row]) {
            rowCells[row].push(num);
        }
        if (gridMatrix[row]) {
            gridMatrix[row][col] = num;
        }
    });

    // Estado de la partida
    let markedNumbers = new Set();
    let calledHistory = []; // Lista de objetos { num: number, hit: boolean }
    let lineClaimed = false; // Solo se puede cantar línea una vez
    let firstLineRow = null; // Índice (0, 1 o 2) de la fila con la que se hizo línea
    let bingoAnnounced = false;
    let statusHideTimer = null;

    function setStatusBanner(message, variant, autoHideMs) {
        if (!statusBanner || !prefs.accessibility) {
            return;
        }
        if (statusHideTimer) {
            window.clearTimeout(statusHideTimer);
            statusHideTimer = null;
        }
        statusBanner.hidden = false;
        statusBanner.textContent = message;
        statusBanner.className = 'status-banner' + (variant ? ' is-' + variant : '');

        if (autoHideMs && autoHideMs > 0) {
            statusHideTimer = window.setTimeout(function () {
                statusBanner.textContent = '';
                statusBanner.hidden = true;
                statusHideTimer = null;
            }, autoHideMs);
        }
    }

    function saveState() {
        try {
            const payload = {
                marked: Array.from(markedNumbers),
                history: calledHistory,
                lineClaimed: lineClaimed,
                firstLineRow: firstLineRow,
                bingoAnnounced: bingoAnnounced
            };
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch (err) {
            // Ignorar errores de almacenamiento
        }
    }

    function loadState() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return;
            }
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.marked)) {
                parsed.marked.forEach(function (n) {
                    if (cellMap.has(Number(n))) {
                        markedNumbers.add(Number(n));
                    }
                });
            }
            if (Array.isArray(parsed.history)) {
                calledHistory = parsed.history;
            }
            lineClaimed = Boolean(parsed.lineClaimed);
            firstLineRow = typeof parsed.firstLineRow === 'number' ? parsed.firstLineRow : null;
            bingoAnnounced = Boolean(parsed.bingoAnnounced);

            // Compatibilidad con estados guardados anteriormente
            if (!lineClaimed && Array.isArray(parsed.announcedLines) && parsed.announcedLines.length > 0) {
                lineClaimed = true;
                firstLineRow = Number(parsed.announcedLines[0]);
            }
        } catch (err) {
            // Ignorar datos corruptos
        }
    }

    function getCompletedRows() {
        const completed = [];
        rowCells.forEach(function (nums, rowIndex) {
            const allMarked = nums.length > 0 && nums.every(function (n) {
                return markedNumbers.has(n);
            });
            if (allMarked) {
                completed.push(rowIndex);
            }
        });
        return completed;
    }

    function getBestLineInfo() {
        if (lineClaimed) {
            return { missing: 0, rows: [] };
        }
        let minMissing = Infinity;
        let bestRows = [];
        rowCells.forEach(function (nums, rowIdx) {
            if (nums.length === 0) {
                return;
            }
            let missing = 0;
            nums.forEach(function (n) {
                if (!markedNumbers.has(n)) {
                    missing++;
                }
            });
            if (missing < minMissing) {
                minMissing = missing;
                bestRows = [rowIdx];
            } else if (missing === minMissing) {
                bestRows.push(rowIdx);
            }
        });
        if (!Number.isFinite(minMissing)) {
            minMissing = 0;
        }
        return { missing: minMissing, rows: bestRows };
    }

    function formatBestRowsLabel(rows) {
        if (rows.length === 1) {
            return 'fila ' + (rows[0] + 1);
        }
        if (rows.length > 1 && rows.length < numRows) {
            const labels = rows.map(function (r) { return String(r + 1); });
            return 'filas ' + labels.slice(0, -1).join(', ') + ' y ' + labels[labels.length - 1];
        }
        return '';
    }

    function getRemainingToBingo() {
        return cellMap.size - markedNumbers.size;
    }

    function getMissingNumbersSorted() {
        const missing = [];
        cellMap.forEach(function (_btn, num) {
            if (!markedNumbers.has(num)) {
                missing.push(num);
            }
        });
        missing.sort(function (a, b) { return a - b; });
        return missing;
    }

    function formatNumbersConjunction(nums) {
        if (nums.length === 0) {
            return '';
        }
        if (nums.length === 1) {
            return String(nums[0]);
        }
        if (nums.length === 2) {
            return nums[0] + ' y ' + nums[1];
        }
        return nums.slice(0, -1).join(', ') + ' y ' + nums[nums.length - 1];
    }

    function buildDistancePhrase(justClaimedLine) {
        const toBingo = getRemainingToBingo();
        if (toBingo === 0) {
            return '';
        }

        let bingoPart;
        if (toBingo <= 2) {
            const missingAll = getMissingNumbersSorted();
            bingoPart = formatNumbersConjunction(missingAll) + ' para bingo';
        } else {
            bingoPart = toBingo + ' a bingo';
        }

        if (justClaimedLine || lineClaimed) {
            return bingoPart;
        }

        const bestLine = getBestLineInfo();
        const rowLabel = formatBestRowsLabel(bestLine.rows);
        let linePart;

        if (bestLine.missing === 1) {
            const lineMissingNums = [];
            bestLine.rows.forEach(function (r) {
                rowCells[r].forEach(function (n) {
                    if (!markedNumbers.has(n)) {
                        lineMissingNums.push(n);
                    }
                });
            });
            linePart = formatNumbersConjunction(lineMissingNums) + ' para línea' + (rowLabel ? ' en ' + rowLabel : '');
        } else {
            linePart = rowLabel
                ? bestLine.missing + ' a línea en ' + rowLabel
                : bestLine.missing + ' a línea';
        }

        return linePart + ', ' + bingoPart;
    }

    function updateUI(recentNum) {
        cellButtons.forEach(function (btn) {
            const num = Number(btn.dataset.num);
            const row = Number(btn.dataset.row) + 1;
            const isMarked = markedNumbers.has(num);

            btn.classList.toggle('is-marked', isMarked);
            btn.setAttribute('aria-pressed', isMarked ? 'true' : 'false');
            btn.setAttribute(
                'aria-label',
                'Número ' + num + ', fila ' + row + ', ' + (isMarked ? 'marcado' : 'sin marcar')
            );

            btn.classList.remove('is-recent');
            if (recentNum === num && isMarked) {
                void btn.offsetWidth;
                btn.classList.add('is-recent');
            }
        });

        const completedRows = getCompletedRows();
        const isBingo = markedNumbers.size === cellMap.size;

        for (let rowIdx = 0; rowIdx < numRows; rowIdx++) {
            const tr = document.getElementById('fila-' + (rowIdx + 1));
            if (tr) {
                const isFirstLine = lineClaimed && firstLineRow === rowIdx;
                tr.classList.toggle('row-linea', isFirstLine);
            }
        }

        if (cardWrapper) {
            cardWrapper.classList.toggle('bingo-completo', isBingo);
        }

        // Banner visual de premio (sin aria-live para no duplicar con #sr-announcer)
        if (prizeBanner) {
            if (isBingo) {
                const msg = '¡BINGO! Cartón ' + cartonId + ' completo.';
                prizeBanner.textContent = msg;
                prizeBanner.setAttribute('aria-label', msg);
                prizeBanner.className = 'prize-banner visible is-bingo';
            } else if (lineClaimed && firstLineRow !== null) {
                const msg = '¡LÍNEA! Completada en la fila ' + (firstLineRow + 1) + '.';
                prizeBanner.textContent = msg;
                prizeBanner.setAttribute('aria-label', msg);
                prizeBanner.className = 'prize-banner visible is-linea';
            } else {
                prizeBanner.textContent = '';
                prizeBanner.removeAttribute('aria-label');
                prizeBanner.className = 'prize-banner';
            }
        }

        if (prizeVerifyWrap) {
            prizeVerifyWrap.hidden = !(isBingo || (lineClaimed && firstLineRow !== null));
        }

        // Estadísticas
        const total = cellMap.size;
        const markedCount = markedNumbers.size;
        const toBingo = getRemainingToBingo();
        const bestLine = getBestLineInfo();

        if (countMarkedEl) {
            countMarkedEl.textContent = markedCount + ' de ' + total;
        }
        if (countRemainingEl) {
            if (isBingo) {
                countRemainingEl.textContent = '¡Cartón completo!';
            } else if (lineClaimed) {
                countRemainingEl.textContent = toBingo + ' a bingo';
            } else {
                const rowLabel = formatBestRowsLabel(bestLine.rows);
                countRemainingEl.textContent =
                    bestLine.missing + ' a línea' + (rowLabel ? ' (' + rowLabel + ')' : '') + ' · ' + toBingo + ' a bingo';
            }
        }
        if (linesStatusEl) {
            if (isBingo) {
                linesStatusEl.textContent = '¡Bingo!';
            } else if (lineClaimed && firstLineRow !== null) {
                linesStatusEl.textContent = 'Línea cantada (Fila ' + (firstLineRow + 1) + ')';
            } else {
                linesStatusEl.textContent = 'Sin línea todavía';
            }
        }

        // Historial
        if (historyListEl && historyEmptyEl) {
            historyListEl.innerHTML = '';
            if (calledHistory.length === 0) {
                historyEmptyEl.style.display = 'block';
            } else {
                historyEmptyEl.style.display = 'none';
                calledHistory.slice().reverse().forEach(function (entry) {
                    const li = document.createElement('li');
                    li.className = 'history-chip' + (entry.hit ? ' is-hit' : '');
                    li.textContent = String(entry.num);
                    li.setAttribute(
                        'aria-label',
                        entry.num + (entry.hit ? ', en el cartón' : ', no está en el cartón')
                    );
                    historyListEl.appendChild(li);
                });
            }
        }

        if (btnUndo) {
            btnUndo.disabled = calledHistory.length === 0;
        }
    }

    function evaluateHitAndAnnounce(num, row) {
        const completedRows = getCompletedRows();
        const isBingo = markedNumbers.size === cellMap.size;
        let justClaimedLine = false;

        if (!lineClaimed && completedRows.length > 0) {
            lineClaimed = true;
            firstLineRow = completedRows[0];
            justClaimedLine = true;
        }

        updateUI(num);
        saveState();

        const distance = prefs.sayDistance ? buildDistancePhrase(justClaimedLine) : '';

        if (isBingo && !bingoAnnounced) {
            bingoAnnounced = true;
            saveState();
            playBingoSound();
            if (prefs.accessibility) {
                const speech = prefs.verbosity === 'breve'
                    ? 'Sí. ¡Bingo! Cartón completo.'
                    : 'Sí, tienes el ' + num + ' en la fila ' + row + '. ¡Bingo! Has completado el cartón ' + cartonId + '.';
                setStatusBanner(speech, 'hit');
                announce(speech);
            }
            return;
        }

        if (justClaimedLine) {
            playLineaSound();
            if (prefs.accessibility) {
                const speech = prefs.verbosity === 'breve'
                    ? 'Sí. ¡Línea.!' + (distance ? ' ' + distance + '.' : '')
                    : 'Sí, tienes el ' + num + ' en la fila ' + row + '. ¡Línea.! En la fila ' + (firstLineRow + 1) + '.' + (distance ? ' ' + distance + '.' : '');
                setStatusBanner(speech, 'hit');
                announce(speech);
            }
            return;
        }

        playHitSound();
        if (prefs.accessibility) {
            let speech;
            if (prefs.verbosity === 'breve') {
                speech = distance ? 'Sí, ' + distance + '.' : 'Sí.';
            } else {
                speech = 'Sí, tienes el ' + num + ' en la fila ' + row + '.' + (distance ? ' ' + distance + '.' : '');
            }
            setStatusBanner(speech, 'hit');
            announce(speech);
        }
    }

    function evaluateMissAndAnnounce(num) {
        updateUI(null);
        saveState();
        playMissSound();
        if (prefs.accessibility) {
            const speech = prefs.verbosity === 'breve'
                ? 'No.'
                : 'No, el ' + num + ' no está en tu cartón.';
            setStatusBanner(speech, 'miss');
            announce(speech);
        }
    }

    function syncLineStateAfterUnmark() {
        const completedNow = getCompletedRows();
        if (completedNow.length === 0) {
            lineClaimed = false;
            firstLineRow = null;
        } else if (firstLineRow !== null && completedNow.indexOf(firstLineRow) === -1) {
            firstLineRow = completedNow[0];
        }
        if (markedNumbers.size < cellMap.size) {
            bingoAnnounced = false;
        }
    }

    function handleCalledNumber(num) {
        if (!Number.isInteger(num) || num < 1 || num > maxBola) {
            const errMsg = 'Introduce un número válido entre 1 y ' + maxBola + '.';
            setStatusBanner(errMsg, 'warn');
            announce(errMsg);
            return;
        }

        const alreadyCalled = calledHistory.some(function (e) {
            return e.num === num;
        });

        if (alreadyCalled) {
            const hasIt = cellMap.has(num);
            const dupMsg = 'El ' + num + ' ya salió' + (hasIt ? ' y está marcado.' : '.');
            setStatusBanner(dupMsg, 'warn');
            announce(dupMsg);
            return;
        }

        const isHit = cellMap.has(num);
        calledHistory.push({ num: num, hit: isHit });

        if (isHit) {
            markedNumbers.add(num);
            const row = Number(cellMap.get(num).dataset.row) + 1;
            evaluateHitAndAnnounce(num, row);
        } else {
            evaluateMissAndAnnounce(num);
        }
    }

    // Dibujar el cartón actual en un Canvas PNG para copiar o descargar (soporta 90 bolas, 80 bolas o RxC)
    function renderCardToCanvas() {
        const is80 = cardTipo === '80' && numCols === 4;
        const width = 960;
        const colHeadH = is80 ? 44 : 0;
        const cellH = numRows >= 4 ? 105 : 110;
        const gridY = 86 + colHeadH;
        const height = gridY + numRows * cellH + 54;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        const isRedTheme = cartonTema === 'rojo-azul';
        const borderColor = isRedTheme ? '#991b1b' : '#1e3a8a';
        const emptyCellColor = isRedTheme ? '#1e3a8a' : '#991b1b';
        const col80HeadersBg = ['#991b1b', '#a16207', '#1e3a8a', '#334155'];
        const isBingo = markedNumbers.size === cellMap.size;
        const totalNums = cellMap.size;

        // Fondo
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        // Borde exterior
        ctx.strokeStyle = isBingo ? '#166534' : borderColor;
        ctx.lineWidth = 10;
        ctx.strokeRect(10, 10, width - 20, height - 20);

        // Cabecera
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 30px system-ui, -apple-system, Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('¡Bingo! — Cartón ' + cartonId + (cartonBadge ? ' (' + cartonBadge + ')' : ''), 34, 48);

        // Estado a la derecha de la cabecera
        let badgeText = markedNumbers.size + ' / ' + totalNums + ' marcados';
        let badgeBg = '#e2e8f0';
        let badgeFg = '#1e293b';
        if (isBingo) {
            badgeText = '¡BINGO! CARTÓN COMPLETO';
            badgeBg = '#166534';
            badgeFg = '#ffffff';
        } else if (lineClaimed && firstLineRow !== null) {
            badgeText = '¡LÍNEA! (Fila ' + (firstLineRow + 1) + ') · ' + markedNumbers.size + '/' + totalNums;
            badgeBg = '#fde047';
            badgeFg = '#713f12';
        }

        ctx.font = 'bold 20px system-ui, -apple-system, Segoe UI, Arial, sans-serif';
        const badgeW = ctx.measureText(badgeText).width + 32;
        const badgeX = width - 34 - badgeW;
        ctx.fillStyle = badgeBg;
        ctx.fillRect(badgeX, 28, badgeW, 38);
        ctx.fillStyle = badgeFg;
        ctx.textAlign = 'center';
        ctx.fillText(badgeText, badgeX + badgeW / 2, 48);

        // Cabeceras de columna para 80 bolas
        const gridX = 34;
        const cellW = (width - 68) / Math.max(1, numCols);
        if (is80) {
            for (let c = 0; c < numCols; c++) {
                const x = gridX + c * cellW;
                const y = 86;
                ctx.fillStyle = col80HeadersBg[c % col80HeadersBg.length];
                ctx.fillRect(x, y, cellW, colHeadH);
                ctx.strokeStyle = '#475569';
                ctx.lineWidth = 2;
                ctx.strokeRect(x, y, cellW, colHeadH);

                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 22px system-ui, -apple-system, Segoe UI, Arial, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(colHeaders[c] || ('Col ' + (c + 1)), x + cellW / 2, y + colHeadH / 2 + 1);
            }
        }

        // Cuadrícula R x C
        const markedFontSize = numCols <= 5 ? 54 : 50;
        const unmarkedFontSize = numCols <= 5 ? 46 : 42;

        for (let r = 0; r < numRows; r++) {
            const isLineRow = lineClaimed && firstLineRow === r;
            for (let c = 0; c < numCols; c++) {
                const x = gridX + c * cellW;
                const y = gridY + r * cellH;
                const val = gridMatrix[r][c];

                if (val === null) {
                    ctx.fillStyle = emptyCellColor;
                    ctx.fillRect(x, y, cellW, cellH);

                    ctx.fillStyle = '#fde047';
                    ctx.font = 'bold 42px system-ui, Arial, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('★', x + cellW / 2, y + cellH / 2 + 2);
                } else {
                    const isMarked = markedNumbers.has(val);
                    ctx.fillStyle = isMarked ? '#166534' : '#f8fafc';
                    ctx.fillRect(x, y, cellW, cellH);

                    ctx.fillStyle = isMarked ? '#ffffff' : '#475569';
                    ctx.font = (isMarked ? ('900 ' + markedFontSize + 'px') : ('700 ' + unmarkedFontSize + 'px')) + ' system-ui, -apple-system, Segoe UI, Arial, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(String(val), x + cellW / 2, y + cellH / 2 + 2);

                    if (isMarked) {
                        ctx.fillStyle = '#fef08a';
                        ctx.font = 'bold 26px system-ui, Arial, sans-serif';
                        ctx.textAlign = 'right';
                        ctx.fillText('✓', x + cellW - 10, y + 24);
                    }
                }

                // Borde de celda (ámbar intenso en la fila de línea, contraste AA)
                ctx.strokeStyle = isLineRow ? '#a16207' : '#475569';
                ctx.lineWidth = isLineRow ? 6 : 2;
                ctx.strokeRect(x, y, cellW, cellH);
            }
        }

        // Pie de imagen
        ctx.fillStyle = '#4b5563';
        ctx.font = '18px system-ui, -apple-system, Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const markedSorted = Array.from(markedNumbers).sort(function (a, b) { return a - b; });
        const footerText = markedSorted.length > 0
            ? 'Marcados: ' + markedSorted.join(', ')
            : 'Sin números marcados todavía';
        ctx.fillText(footerText, 34, height - 26);

        return canvas;
    }

    function triggerDownloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(function () {
            URL.revokeObjectURL(url);
        }, 1500);
    }

    function copyCardAsImage() {
        const canvas = renderCardToCanvas();
        canvas.toBlob(function (blob) {
            if (!blob) {
                const msg = 'No se pudo generar la imagen del cartón.';
                setStatusBanner(msg, 'warn');
                announce(msg);
                return;
            }

            if (navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof window.ClipboardItem === 'function') {
                const item = new window.ClipboardItem({ 'image/png': blob });
                navigator.clipboard.write([item]).then(function () {
                    const msg = 'Imagen del cartón ' + cartonId + ' copiada al portapapeles.';
                    setStatusBanner(msg, 'hit');
                    announce(msg);
                }).catch(function () {
                    triggerDownloadBlob(blob, 'bingo-carton-' + cartonId + '.png');
                    const msg = 'El navegador no permitió copiar la imagen; se ha descargado como archivo PNG.';
                    setStatusBanner(msg, 'warn');
                    announce(msg);
                });
            } else {
                triggerDownloadBlob(blob, 'bingo-carton-' + cartonId + '.png');
                const msg = 'Este navegador no soporta copiar imágenes al portapapeles; se ha descargado el cartón como PNG.';
                setStatusBanner(msg, 'warn');
                announce(msg);
            }
        }, 'image/png');
    }

    function downloadCardAsImage() {
        const canvas = renderCardToCanvas();
        canvas.toBlob(function (blob) {
            if (!blob) {
                return;
            }
            triggerDownloadBlob(blob, 'bingo-carton-' + cartonId + '.png');
            const msg = 'Imagen del cartón ' + cartonId + ' descargada.';
            setStatusBanner(msg, 'hit');
            announce(msg);
        }, 'image/png');
    }

    // Comprobación automática al escribir 2 cifras (p. ej. 03 o 34)
    if (input) {
        input.addEventListener('input', function () {
            const digits = input.value.replace(/\D/g, '');
            if (input.value !== digits) {
                input.value = digits;
            }
            if (digits.length >= 2) {
                const num = Number(digits.slice(0, 2));
                input.value = '';
                handleCalledNumber(num);
                input.focus();
            }
        });
    }

    // Eventos del formulario (también permite pulsar Intro con 1 cifra si se desea)
    if (form && input) {
        form.addEventListener('submit', function (event) {
            event.preventDefault();
            const digits = input.value.replace(/\D/g, '');
            if (digits === '') {
                const msg = 'Escribe 2 cifras del 01 al ' + maxBola + '.';
                setStatusBanner(msg, 'warn');
                announce(msg);
                input.focus();
                return;
            }
            const num = Number(digits);
            input.value = '';
            handleCalledNumber(num);
            input.focus();
        });
    }

    // Marcar o desmarcar directamente en una casilla
    cellButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            const num = Number(btn.dataset.num);
            const row = Number(btn.dataset.row) + 1;

            if (markedNumbers.has(num)) {
                markedNumbers.delete(num);
                syncLineStateAfterUnmark();
                calledHistory = calledHistory.filter(function (e) { return e.num !== num; });
                updateUI(null);
                saveState();
                if (prefs.accessibility) {
                    const msg = 'Número ' + num + ' desmarcado.';
                    setStatusBanner(msg, 'miss');
                    announce(msg);
                }
            } else {
                markedNumbers.add(num);
                if (!calledHistory.some(function (e) { return e.num === num; })) {
                    calledHistory.push({ num: num, hit: true });
                }
                evaluateHitAndAnnounce(num, row);
            }
        });
    });

    // Deshacer último número
    if (btnUndo) {
        btnUndo.addEventListener('click', function () {
            if (calledHistory.length === 0) {
                return;
            }
            const last = calledHistory.pop();
            if (last.hit) {
                markedNumbers.delete(last.num);
                syncLineStateAfterUnmark();
            }
            updateUI(null);
            saveState();
            const msg = 'Deshecho el número ' + last.num + '.';
            setStatusBanner(msg, 'miss');
            announce(msg);
            if (input) {
                input.focus();
            }
        });
    }

    // Enlace principal "¡Bingo para todos!": preguntar antes de volver al principio
    if (linkHome) {
        linkHome.addEventListener('click', function (event) {
            event.preventDefault();
            const confirmed = window.confirm('¿Seguro que quieres volver al principio? Se reiniciará la partida actual.');
            if (!confirmed) {
                return;
            }
            if (stopBomboExternal) {
                stopBomboExternal();
            }
            markedNumbers.clear();
            calledHistory = [];
            lineClaimed = false;
            firstLineRow = null;
            bingoAnnounced = false;
            try {
                window.localStorage.removeItem(STORAGE_KEY);
            } catch (err) {
                // Ignorar errores de almacenamiento
            }
            window.location.href = linkHome.getAttribute('href') || 'index.php';
        });
    }

    // Leer qué números faltan (línea/s más cercana/s con sus números + números para bingo; desaparece en 10 s)
    if (btnReadMissing) {
        btnReadMissing.addEventListener('click', function () {
            const missingAll = [];
            cellMap.forEach(function (_btn, num) {
                if (!markedNumbers.has(num)) {
                    missingAll.push(num);
                }
            });
            missingAll.sort(function (a, b) { return a - b; });

            let msg;
            if (missingAll.length === 0) {
                msg = 'No te falta ningún número, ¡tienes bingo!';
            } else if (lineClaimed) {
                const bingoLabel = missingAll.length === 1 ? 'falta 1 número' : 'faltan ' + missingAll.length + ' números';
                msg = 'La línea ya está cantada. Para bingo te ' + bingoLabel + ': ' + missingAll.join(', ') + '.';
            } else {
                const bestLine = getBestLineInfo();
                let linePart;

                if (bestLine.rows.length === 1) {
                    const r = bestLine.rows[0];
                    const rowMissing = rowCells[r]
                        .filter(function (n) { return !markedNumbers.has(n); })
                        .sort(function (a, b) { return a - b; });
                    const lineLabel = bestLine.missing === 1 ? 'falta 1 número' : 'faltan ' + bestLine.missing + ' números';
                    linePart = 'Para línea te ' + lineLabel + ' en la fila ' + (r + 1) + ': ' + rowMissing.join(', ') + '.';
                } else {
                    const numWord = bestLine.missing === 1 ? 'número' : 'números';
                    const details = bestLine.rows.map(function (r) {
                        const rowMissing = rowCells[r]
                            .filter(function (n) { return !markedNumbers.has(n); })
                            .sort(function (a, b) { return a - b; });
                        return 'En la fila ' + (r + 1) + ': ' + rowMissing.join(', ') + '.';
                    });
                    linePart = 'Para línea hay empate a ' + bestLine.missing + ' ' + numWord + '. ' + details.join(' ');
                }

                const bingoLabel = missingAll.length === 1 ? 'falta 1 número' : 'faltan ' + missingAll.length + ' números';
                msg = linePart + ' Para bingo te ' + bingoLabel + ': ' + missingAll.join(', ') + '.';
            }

            setStatusBanner(msg, 'miss', 10000);
            announce(msg);
        });
    }

    function openBigCardView(trigger) {
        if (!bigCardDialog) {
            return;
        }
        lastBigTrigger = trigger || null;
        const isBingo = markedNumbers.size === cellMap.size;
        const canvas = renderCardToCanvas();

        if (bigCardImg) {
            bigCardImg.src = canvas.toDataURL('image/png');
        }

        if (bigCardStatus) {
            const totalNums = cellMap.size;
            if (isBingo) {
                bigCardStatus.textContent = '¡BINGO! Cartón ' + cartonId + ' completo (' + totalNums + ' de ' + totalNums + ')';
                bigCardStatus.className = 'big-card-status is-bingo';
            } else if (lineClaimed && firstLineRow !== null) {
                bigCardStatus.textContent = '¡LÍNEA! Fila ' + (firstLineRow + 1) + ' completada (' + markedNumbers.size + ' de ' + totalNums + ' marcados)';
                bigCardStatus.className = 'big-card-status is-linea';
            } else {
                bigCardStatus.textContent = 'Cartón ' + cartonId + ' — ' + markedNumbers.size + ' de ' + totalNums + ' números marcados';
                bigCardStatus.className = 'big-card-status';
            }
        }

        if (bigCardNumbers) {
            const markedSorted = Array.from(markedNumbers).sort(function (a, b) { return a - b; });
            let html = '';
            if (lineClaimed && firstLineRow !== null && !isBingo) {
                const lineNums = rowCells[firstLineRow].slice().sort(function (a, b) { return a - b; });
                html += '<p class="big-nums-line"><strong>Línea (Fila ' + (firstLineRow + 1) + '):</strong> ' + lineNums.join(' · ') + '</p>';
            }
            if (markedSorted.length > 0) {
                html += '<p class="big-nums-all"><strong>Marcados (' + markedSorted.length + '):</strong> ' + markedSorted.join(' · ') + '</p>';
            } else {
                html += '<p class="big-nums-all">Todavía no hay números marcados.</p>';
            }
            bigCardNumbers.innerHTML = html;
        }

        if (typeof bigCardDialog.showModal === 'function') {
            bigCardDialog.showModal();
        } else {
            bigCardDialog.setAttribute('open', 'open');
        }
        if (btnCloseBig) {
            btnCloseBig.focus();
        }
    }

    function closeBigCardView() {
        if (!bigCardDialog) {
            return;
        }
        if (typeof bigCardDialog.close === 'function') {
            bigCardDialog.close();
        } else {
            bigCardDialog.removeAttribute('open');
        }
        if (lastBigTrigger) {
            lastBigTrigger.focus();
        }
    }

    // Copiar / descargar / mostrar en grande
    if (btnShowBig) {
        btnShowBig.addEventListener('click', function () {
            openBigCardView(btnShowBig);
        });
    }
    if (btnShowBigPrize) {
        btnShowBigPrize.addEventListener('click', function () {
            openBigCardView(btnShowBigPrize);
        });
    }
    if (btnCloseBig) {
        btnCloseBig.addEventListener('click', closeBigCardView);
    }
    if (bigCardDialog) {
        bigCardDialog.addEventListener('cancel', function () {
            if (lastBigTrigger) {
                window.setTimeout(function () { lastBigTrigger.focus(); }, 0);
            }
        });
    }
    if (btnCopyImage) {
        btnCopyImage.addEventListener('click', copyCardAsImage);
    }
    if (btnDownloadImage) {
        btnDownloadImage.addEventListener('click', downloadCardAsImage);
    }

    // Aplicar modo accesibilidad (si está desactivado, ocultar campo de texto y banner de locuciones)
    if (!prefs.accessibility) {
        if (gameControlsTop) {
            gameControlsTop.hidden = true;
        }
        if (statusBanner) {
            statusBanner.hidden = true;
        }
    }

    // Inicializar estado guardado e interfaz
    loadState();
    updateUI(null);
    if (prefs.accessibility && input) {
        input.focus();
    }
})();
