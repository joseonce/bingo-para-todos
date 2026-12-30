(function () {
    'use strict';

    // Botón desplegable «Ver lista de cartones» y filtro por tipo (guardado en localStorage)
    const CARDS_FILTER_STORAGE = 'bingo_cards_filter_v1';
    const btnToggleCards = document.getElementById('btn-toggle-cards');
    const cardsListPanel = document.getElementById('cards-list-panel');
    const cardsListHeading = document.getElementById('cards-list-heading');
    const cardsTypeFilter = document.getElementById('cards-type-filter');
    const cardsFilterCount = document.getElementById('cards-filter-count');
    const cardsGridItems = Array.from(document.querySelectorAll('#cards-selector-grid > li'));

    function applyCardsTypeFilter(selectedType, shouldAnnounce) {
        if (!cardsTypeFilter || cardsGridItems.length === 0) {
            return;
        }
        const validOptions = Array.from(cardsTypeFilter.options).map(function (o) { return o.value; });
        let target = validOptions.indexOf(selectedType) !== -1 ? selectedType : 'todos';

        let visibleCount = 0;
        cardsGridItems.forEach(function (li) {
            const itemTipo = li.dataset.cardTipo || '90';
            const show = (target === 'todos' || itemTipo === target);
            li.hidden = !show;
            if (show) {
                visibleCount++;
            }
        });

        // Garantizar que nunca quede la lista vacía por un filtro antiguo
        if (visibleCount === 0 && target !== 'todos') {
            target = 'todos';
            cardsGridItems.forEach(function (li) {
                li.hidden = false;
                visibleCount++;
            });
        }

        cardsTypeFilter.value = target;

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
            const isCurrentlyOpen = !cardsListPanel.hasAttribute('hidden');
            if (isCurrentlyOpen) {
                cardsListPanel.setAttribute('hidden', '');
                cardsListPanel.hidden = true;
                btnToggleCards.setAttribute('aria-expanded', 'false');
                btnToggleCards.textContent = originalCardsLabel;
                announce('Lista de cartones oculta.');
            } else {
                cardsListPanel.removeAttribute('hidden');
                cardsListPanel.hidden = false;
                btnToggleCards.setAttribute('aria-expanded', 'true');
                btnToggleCards.textContent = originalCardsLabel.replace(/^Ver/, 'Ocultar');
                const visibleNow = cardsGridItems.filter(function (li) { return !li.hidden; }).length;
                announce('Lista de cartones desplegada. ' + visibleNow + ' cartones disponibles.');
            }
        });
    }

    // Selección múltiple de hasta 4 cartones en la lista de cartones (sincronizada con los 4 desplegables)
    const multiChecks = Array.from(document.querySelectorAll('.multi-card-check'));
    const multiPickBar = document.getElementById('multi-pick-bar');
    const multiPickStatus = document.getElementById('multi-pick-status');
    const btnPlayPicked = document.getElementById('btn-play-picked');
    const btnClearPicked = document.getElementById('btn-clear-picked');
    const slotSelects = [
        document.getElementById('selector-carton-1'),
        document.getElementById('selector-carton-2'),
        document.getElementById('selector-carton-3'),
        document.getElementById('selector-carton-4')
    ];

    function syncSlotSelectsFromChecks(checkedIds) {
        if (!slotSelects[0]) {
            return;
        }
        if (checkedIds.length === 0) {
            for (let i = 1; i < slotSelects.length; i++) {
                if (slotSelects[i]) {
                    slotSelects[i].value = '';
                }
            }
            return;
        }
        for (let i = 0; i < slotSelects.length; i++) {
            const sel = slotSelects[i];
            if (!sel) {
                continue;
            }
            if (i < checkedIds.length) {
                sel.value = checkedIds[i];
            } else if (i > 0) {
                sel.value = '';
            }
        }
    }

    function updateMultiPickUI() {
        const checked = multiChecks.filter(function (c) { return c.checked; });
        const count = checked.length;
        const checkedIds = checked.map(function (c) { return c.value; });
        const reachedMax = count >= 4;

        // Si ya hay 4 seleccionados, ocultar «Añadir cartón X a partida múltiple» en los demás cartones
        multiChecks.forEach(function (chk) {
            const label = chk.closest('.card-pick-label');
            if (!label) {
                return;
            }
            const shouldHide = reachedMax && !chk.checked;
            label.hidden = shouldHide;
            if (shouldHide) {
                label.setAttribute('hidden', '');
            } else {
                label.removeAttribute('hidden');
            }
        });

        // Sincronizar los 4 desplegables de arriba con los cartones marcados en la lista
        syncSlotSelectsFromChecks(checkedIds);

        if (!multiPickBar || !multiPickStatus) {
            return;
        }
        if (count === 0) {
            multiPickBar.hidden = true;
            multiPickBar.setAttribute('hidden', '');
        } else {
            multiPickBar.hidden = false;
            multiPickBar.removeAttribute('hidden');
            const idsTxt = checkedIds.join(', ');
            multiPickStatus.textContent = count === 1
                ? '1 cartón seleccionado (' + idsTxt + '). Máximo 4.'
                : count + ' cartones seleccionados (' + idsTxt + '). Máximo 4.';
            if (btnPlayPicked) {
                btnPlayPicked.textContent = count === 1
                    ? 'Jugar con el cartón seleccionado'
                    : 'Jugar con los ' + count + ' cartones seleccionados';
            }
        }
    }

    if (multiChecks.length > 0) {
        multiChecks.forEach(function (chk) {
            chk.addEventListener('change', function () {
                const checked = multiChecks.filter(function (c) { return c.checked; });
                if (checked.length > 4) {
                    chk.checked = false;
                    announce('Solo puedes seleccionar hasta 4 cartones a la vez.');
                    return;
                }
                updateMultiPickUI();
                const countNow = multiChecks.filter(function (c) { return c.checked; }).length;
                announce(
                    chk.checked
                        ? 'Cartón ' + chk.value + ' añadido. ' + countNow + ' de 4 seleccionados.'
                        : 'Cartón ' + chk.value + ' quitado. ' + countNow + ' seleccionados.'
                );
            });
        });

        if (btnPlayPicked) {
            btnPlayPicked.addEventListener('click', function () {
                const ids = multiChecks
                    .filter(function (c) { return c.checked; })
                    .map(function (c) { return c.value; })
                    .slice(0, 4);
                if (ids.length === 0) {
                    return;
                }
                window.location.href = 'index.php?cartones=' + encodeURIComponent(ids.join(','));
            });
        }

        if (btnClearPicked) {
            btnClearPicked.addEventListener('click', function () {
                multiChecks.forEach(function (c) { c.checked = false; });
                updateMultiPickUI();
                announce('Selección de cartones borrada.');
            });
        }
    }

    // Botón desplegable «Abrir bombo / Ocultar bombo» en la pantalla principal (bloque separado)
    const btnToggleBombo = document.getElementById('btn-toggle-bombo');
    const bomboHomePanel = document.getElementById('bombo-home-panel');
    if (btnToggleBombo && bomboHomePanel) {
        btnToggleBombo.addEventListener('click', function () {
            const isCurrentlyOpen = !bomboHomePanel.hasAttribute('hidden');
            if (isCurrentlyOpen) {
                bomboHomePanel.setAttribute('hidden', '');
                bomboHomePanel.hidden = true;
                btnToggleBombo.setAttribute('aria-expanded', 'false');
                btnToggleBombo.textContent = 'Abrir bombo';
                announce('Panel del bombo oculto.');
            } else {
                bomboHomePanel.removeAttribute('hidden');
                bomboHomePanel.hidden = false;
                btnToggleBombo.setAttribute('aria-expanded', 'true');
                btnToggleBombo.textContent = 'Ocultar bombo';
                announce('Panel del bombo desplegado.');
            }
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
    const BOMBO_SPIN_URL = 'audios/bombo.mp3';
    const audioCacheStatusEl = document.getElementById('audio-cache-status');
    const btnClearAudioCache = document.getElementById('btn-clear-audio-cache');
    const audioObjectUrls = new Map();
    const decodedAudioBuffers = new Map();
    let decodedBomboSpinBuffer = null;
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

    // Pulso muy tenue (~180 ms) para despertar altavoces Bluetooth antes de cantar un número
    const BT_WAKE_MS = 180;

    function playBluetoothWakePulse(ctx, durationMs) {
        if (!ctx) {
            return;
        }
        try {
            if (ctx.state === 'suspended') {
                ctx.resume();
            }
            const durSec = (durationMs || BT_WAKE_MS) / 1000;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(260, now);

            // Volumen muy tenue (suficiente para despertar el altavoz Bluetooth sin molestar) con fade suave
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(0.014, now + 0.015);
            gain.gain.setValueAtTime(0.014, Math.max(now + 0.02, now + durSec - 0.015));
            gain.gain.linearRampToValueAtTime(0.0001, now + durSec);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + durSec + 0.01);
        } catch (err) {
            // Ignorar si no se puede reproducir
        }
    }

    async function getCachedUrlArrayBuffer(url) {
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

    // Sintetiza un bombo girando de respaldo (~1,75 s) si no se pudiera cargar audios/bombo.mp3
    function playSynthBomboSpin(ctx, durationMs) {
        return new Promise(function (resolve) {
            if (!ctx) {
                resolve();
                return;
            }
            try {
                if (ctx.state === 'suspended') {
                    ctx.resume();
                }
                const durSec = (durationMs || 1750) / 1000;
                const now = ctx.currentTime;

                // 1) Ruido filtrado suave simulando el roce metálico de la jaula girando
                const sampleRate = ctx.sampleRate || 44100;
                const noiseLen = Math.floor(sampleRate * durSec);
                const noiseBuf = ctx.createBuffer(1, noiseLen, sampleRate);
                const data = noiseBuf.getChannelData(0);
                for (let i = 0; i < noiseLen; i++) {
                    data[i] = (Math.random() * 2 - 1);
                }

                const noiseSrc = ctx.createBufferSource();
                noiseSrc.buffer = noiseBuf;

                const filter = ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(1100, now);
                filter.Q.setValueAtTime(2.2, now);

                const noiseGain = ctx.createGain();
                noiseGain.gain.setValueAtTime(0.0001, now);
                noiseGain.gain.linearRampToValueAtTime(0.055, now + 0.18);
                noiseGain.gain.setValueAtTime(0.05, now + durSec * 0.65);
                noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

                noiseSrc.connect(filter);
                filter.connect(noiseGain);
                noiseGain.connect(ctx.destination);
                noiseSrc.start(now);
                noiseSrc.stop(now + durSec + 0.02);

                // 2) Choques de bolas rodando (de más rápido a más lento)
                const clackOffsets = [
                    0.06, 0.14, 0.21, 0.29, 0.36, 0.45, 0.53, 0.62,
                    0.72, 0.83, 0.95, 1.08, 1.22, 1.37, 1.54
                ];
                clackOffsets.forEach(function (offset, idx) {
                    if (offset >= durSec - 0.1) {
                        return;
                    }
                    const t = now + offset;
                    const osc = ctx.createOscillator();
                    const g = ctx.createGain();
                    const isLast = (idx === clackOffsets.length - 1);
                    const baseFreq = isLast ? 620 : (780 + Math.random() * 950);

                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(baseFreq, t);
                    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.58, t + (isLast ? 0.07 : 0.04));

                    const vol = isLast ? 0.24 : (0.11 + Math.random() * 0.09);
                    g.gain.setValueAtTime(0.0001, t);
                    g.gain.linearRampToValueAtTime(vol, t + 0.005);
                    g.gain.exponentialRampToValueAtTime(0.0001, t + (isLast ? 0.085 : 0.045));

                    osc.connect(g);
                    g.connect(ctx.destination);
                    osc.start(t);
                    osc.stop(t + 0.1);
                });

                window.setTimeout(resolve, Math.round(durSec * 1000));
            } catch (err) {
                resolve();
            }
        });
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
            // Precargar también el sonido real del bombo girando
            const spinCached = await cache.match(BOMBO_SPIN_URL);
            if (!spinCached && !audioPreloadAborted) {
                try {
                    const spinResp = await window.fetch(BOMBO_SPIN_URL);
                    if (spinResp && spinResp.ok && !audioPreloadAborted) {
                        await cache.put(BOMBO_SPIN_URL, spinResp.clone());
                    }
                } catch (err) { /* ignorar */ }
            }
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
            decodedBomboSpinBuffer = null;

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
    let onBomboAutoMarkNumber = null;

    if (bomboApp) {
        const BOMBO_SPEED_KEY = 'bingo_bombo_speed_v1';
        const BOMBO_MAX_KEY = 'bingo_bombo_max_v1';
        const bomboMaxSelect = document.getElementById('bombo-max-balls');
        const bomboSpeedSelect = document.getElementById('bombo-speed');
        const btnBomboStart = document.getElementById('btn-bombo-start');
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
        const bomboAutoMarkCheckbox = document.getElementById('bombo-auto-mark');

        function getSavedBomboSpeed() {
            if (bomboSpeedSelect) {
                const v = Number(bomboSpeedSelect.value);
                if (v > 0) {
                    return v;
                }
            }
            try {
                const stored = Number(window.localStorage.getItem(BOMBO_SPEED_KEY));
                if (stored > 0) {
                    return stored;
                }
            } catch (err) { /* ignorar */ }
            return 4;
        }

        function getSavedBomboMax() {
            try {
                const stored = Number(window.localStorage.getItem(BOMBO_MAX_KEY));
                if (stored === 80 || stored === 90) {
                    return stored;
                }
            } catch (err) { /* ignorar */ }
            return 90;
        }

        const fixedMaxAttr = Number(bomboApp.dataset.bomboFixedMax || 0);
        let bomboMax = fixedMaxAttr > 0 ? fixedMaxAttr : getSavedBomboMax();
        let bomboPool = [];
        let bomboCalled = [];
        let bomboRunning = false;
        let bomboPaused = false;
        let bomboTimer = null;
        let bomboWakeTimer = null;
        let currentSourceNode = null;
        let sharedFallbackAudio = null;
        let runSessionId = 0;

        function clearBomboTimers() {
            if (bomboTimer) {
                window.clearTimeout(bomboTimer);
                bomboTimer = null;
            }
            if (bomboWakeTimer) {
                window.clearTimeout(bomboWakeTimer);
                bomboWakeTimer = null;
            }
        }

        // Programa el siguiente número respetando exactamente delaySec:
        // dispara el pulso tenue BT_WAKE_MS antes para despertar el altavoz Bluetooth sin alargar la pausa.
        function scheduleNextBomboBall(sessionId, delaySec) {
            clearBomboTimers();
            const totalMs = Math.max(0, Math.round((delaySec || 4) * 1000));
            const wakeAtMs = Math.max(0, totalMs - BT_WAKE_MS);

            bomboWakeTimer = window.setTimeout(function () {
                bomboWakeTimer = null;
                if (sessionId !== runSessionId || !bomboRunning) {
                    return;
                }
                playBluetoothWakePulse(getBomboAudioContext(), BT_WAKE_MS);
            }, wakeAtMs);

            bomboTimer = window.setTimeout(function () {
                bomboTimer = null;
                drawNextBomboBall(sessionId);
            }, totalMs);
        }

        // Restaurar tipo de bombo guardado en configuración
        if (bomboMaxSelect) {
            bomboMaxSelect.value = String(bomboMax);
            bomboMaxSelect.addEventListener('change', function () {
                const chosen = Number(bomboMaxSelect.value) === 80 ? 80 : 90;
                try {
                    window.localStorage.setItem(BOMBO_MAX_KEY, String(chosen));
                } catch (err) { /* ignorar */ }
                if (fixedMaxAttr <= 0 && !bomboRunning && !bomboPaused && bomboCalled.length === 0) {
                    bomboMax = chosen;
                    updateBomboUI();
                }
                announce('Tipo de bombo ajustado a ' + chosen + ' bolas.');
            });
        }

        // Restaurar velocidad guardada en configuración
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
            clearBomboTimers();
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
                const finished = (calledCount >= bomboMax && calledCount > 0);
                btnBomboStart.disabled = finished;
                if (bomboRunning) {
                    btnBomboStart.textContent = 'Pausar';
                    btnBomboStart.className = 'btn btn-secondary';
                } else if (bomboPaused) {
                    btnBomboStart.textContent = 'Reanudar';
                    btnBomboStart.className = 'btn btn-primary';
                } else {
                    btnBomboStart.textContent = 'Empezar a cantar';
                    btnBomboStart.className = 'btn btn-primary';
                }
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

        // Reproduce la grabación real del bombo girando (audios/bombo.mp3, CC0) con fade suave
        function playRealBomboSpin(sessionId) {
            return new Promise(async function (resolve) {
                if (sessionId !== runSessionId || !bomboRunning) {
                    resolve();
                    return;
                }
                const ctx = getBomboAudioContext();
                if (!ctx) {
                    resolve();
                    return;
                }
                try {
                    if (ctx.state === 'suspended') {
                        await ctx.resume();
                    }
                    if (!decodedBomboSpinBuffer) {
                        const arrayBuf = await getCachedUrlArrayBuffer(BOMBO_SPIN_URL);
                        if (sessionId !== runSessionId || !bomboRunning) {
                            resolve();
                            return;
                        }
                        decodedBomboSpinBuffer = await new Promise(function (resDecode, rejDecode) {
                            const p = ctx.decodeAudioData(arrayBuf.slice(0), resDecode, rejDecode);
                            if (p && typeof p.then === 'function') {
                                p.then(resDecode, rejDecode);
                            }
                        });
                    }
                    if (sessionId !== runSessionId || !bomboRunning) {
                        resolve();
                        return;
                    }

                    stopCurrentAudio();
                    const totalDur = decodedBomboSpinBuffer.duration || 0;
                    // Tramo con giro frenando + caída real de la bola (~3,5 s)
                    const offsetSec = totalDur > 6.5 ? 3.7 : 0;
                    const playDurSec = Math.min(3.5, Math.max(0.5, totalDur - offsetSec));

                    const source = ctx.createBufferSource();
                    source.buffer = decodedBomboSpinBuffer;

                    const gain = ctx.createGain();
                    const now = ctx.currentTime;
                    gain.gain.setValueAtTime(0.0001, now);
                    gain.gain.linearRampToValueAtTime(0.9, now + 0.12);
                    gain.gain.setValueAtTime(0.9, Math.max(now + 0.15, now + playDurSec - 0.18));
                    gain.gain.linearRampToValueAtTime(0.0001, now + playDurSec);

                    source.connect(gain);
                    gain.connect(ctx.destination);
                    currentSourceNode = source;

                    let done = false;
                    function finishSpin() {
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

                    const safetyTimer = window.setTimeout(finishSpin, Math.ceil(playDurSec * 1000) + 500);
                    source.onended = finishSpin;
                    source.start(0, offsetSec, playDurSec);
                } catch (err) {
                    // Respaldo al sonido sintetizado si no se pudo cargar el MP3
                    playSynthBomboSpin(ctx, 1750).then(resolve);
                }
            });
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

            // Modo «Jugar solo»: marcar automáticamente el número cantado en los cartones en juego
            if (bomboAutoMarkCheckbox && bomboAutoMarkCheckbox.checked && typeof onBomboAutoMarkNumber === 'function') {
                const outcome = onBomboAutoMarkNumber(nextNum);
                if (outcome && outcome.status === 'bingo') {
                    bomboRunning = false;
                    bomboPaused = false;
                    runSessionId++;
                    clearBomboTimers();
                    updateBomboUI();
                    return;
                }
                if (outcome && outcome.status === 'linea') {
                    // Pausar momentáneamente y preguntar al usuario si desea continuar o quedarse en pausa para comprobar
                    bomboRunning = false;
                    bomboPaused = true;
                    updateBomboUI();
                    const lineDesc = outcome.detail ? (' (' + outcome.detail + ')') : '';
                    window.setTimeout(function () {
                        if (sessionId !== runSessionId) {
                            return;
                        }
                        const keepGoing = window.confirm(
                            '¡Línea!' + lineDesc + '\n\n¿Deseas continuar cantando números hasta Bingo?\nAceptar: continuar · Cancelar: permanecer en pausa para comprobar.'
                        );
                        if (sessionId !== runSessionId) {
                            return;
                        }
                        if (keepGoing) {
                            bomboRunning = true;
                            bomboPaused = false;
                            updateBomboUI();
                            scheduleNextBomboBall(sessionId, getSavedBomboSpeed());
                        } else {
                            bomboRunning = false;
                            bomboPaused = true;
                            runSessionId++;
                            updateBomboUI();
                            announce('Bombo en pausa para comprobar la línea.');
                        }
                    }, 900);
                    return;
                }
            }

            if (bomboPool.length === 0) {
                bomboRunning = false;
                bomboPaused = false;
                updateBomboUI();
                announce('Se han cantado todos los números.');
                return;
            }

            scheduleNextBomboBall(sessionId, getSavedBomboSpeed());
        }

        if (btnBomboStart) {
            btnBomboStart.addEventListener('click', function () {
                // Si está cantando, el mismo botón actúa como «Pausar»
                if (bomboRunning) {
                    bomboRunning = false;
                    bomboPaused = true;
                    runSessionId++;
                    clearBomboTimers();
                    stopCurrentAudio();
                    updateBomboUI();
                    announce('Bombo en pausa.');
                    return;
                }

                // Desbloquear audio inmediatamente en el gesto del usuario (clave en iPhone/iPad)
                unlockBomboAudioContext();

                const isNewGame = (!bomboPaused && bomboCalled.length === 0);
                if (isNewGame) {
                    if (fixedMaxAttr > 0) {
                        bomboMax = fixedMaxAttr;
                    } else if (bomboMaxSelect) {
                        bomboMax = Number(bomboMaxSelect.value) === 80 ? 80 : 90;
                    } else {
                        bomboMax = getSavedBomboMax();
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

                if (isNewGame) {
                    // Al iniciar partida, hacer sonar el bombo real girando y sacando la primera bola
                    if (bomboStateText) {
                        bomboStateText.textContent = 'Girando el bombo…';
                    }
                    playRealBomboSpin(currentSession).then(function () {
                        if (currentSession !== runSessionId || !bomboRunning) {
                            return;
                        }
                        drawNextBomboBall(currentSession);
                    });
                } else {
                    // Al reanudar tras pausa, despertar altavoz Bluetooth (180 ms) y continuar
                    playBluetoothWakePulse(getBomboAudioContext(), BT_WAKE_MS);
                    bomboTimer = window.setTimeout(function () {
                        bomboTimer = null;
                        drawNextBomboBall(currentSession);
                    }, BT_WAKE_MS);
                }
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
                clearBomboTimers();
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

    const maxBola = Number(root.dataset.maxBola) || 90;
    const cartonIdsRaw = (root.dataset.cartonIds || '').split(',').filter(Boolean);
    const STORAGE_KEY = 'bingo_partida_cartones_' + (cartonIdsRaw.join('_') || 'single');

    const gameControlsTop = document.getElementById('game-controls-top');
    const form = document.getElementById('call-form');
    const input = document.getElementById('numero-cantado');
    const statusBanner = document.getElementById('status-banner');
    const prizeBanner = document.getElementById('prize-banner');
    const prizeVerifyWrap = document.getElementById('prize-verify-wrap');
    const btnShowBigPrize = document.getElementById('btn-show-big-prize');

    const countMarkedEl = document.getElementById('stat-marked');
    const countRemainingEl = document.getElementById('stat-remaining');
    const linesStatusEl = document.getElementById('stat-lines');
    const historyListEl = document.getElementById('history-list');
    const historyEmptyEl = document.getElementById('history-empty');

    const linkHome = document.getElementById('link-home');
    const btnUndo = document.getElementById('btn-undo');
    const btnReadMissing = document.getElementById('btn-read-missing');

    const bigCardDialog = document.getElementById('big-card-dialog');
    const bigCardTitle = document.getElementById('big-card-title');
    const btnCloseBig = document.getElementById('btn-close-big');
    const bigCardStatus = document.getElementById('big-card-status');
    const bigCardImg = document.getElementById('big-card-img');
    const bigCardNumbers = document.getElementById('big-card-numbers');
    let lastBigTrigger = null;

    // Construir estructura de cada cartón en juego (1 a 4)
    const cardWrappers = Array.from(document.querySelectorAll('.card-wrapper[data-play-card-index]'));
    const cards = cardWrappers.map(function (wrapper, idx) {
        const id = Number(wrapper.dataset.cartonId);
        const badge = wrapper.dataset.cartonBadge || '';
        const tema = wrapper.dataset.cartonTema || 'azul-rojo';
        const tipo = wrapper.dataset.tipo || '90';
        const numRows = Number(wrapper.dataset.rows) || 3;
        const numCols = Number(wrapper.dataset.cols) || 9;
        let colHeaders = [];
        try {
            colHeaders = JSON.parse(wrapper.dataset.colHeaders || '[]');
        } catch (err) {
            colHeaders = [];
        }

        const cellButtons = Array.from(wrapper.querySelectorAll('.cell-btn'));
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

        return {
            index: idx,
            id: id,
            badge: badge,
            tema: tema,
            tipo: tipo,
            numRows: numRows,
            numCols: numCols,
            colHeaders: colHeaders,
            wrapper: wrapper,
            cellButtons: cellButtons,
            cellMap: cellMap,
            rowCells: rowCells,
            gridMatrix: gridMatrix,
            marked: new Set()
        };
    });

    if (cards.length === 0) {
        return;
    }

    const isMulti = cards.length > 1;
    let calledHistory = []; // { num: number, hit: boolean }
    let lineClaimed = false;
    let firstLineCardIndex = null;
    let firstLineRow = null;
    let bingoAnnouncedCards = new Set(); // índices de cartones que ya cantaron bingo
    let lastWinnerCardIndex = 0;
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
                markedByCard: cards.map(function (c) { return Array.from(c.marked); }),
                history: calledHistory,
                lineClaimed: lineClaimed,
                firstLineCardIndex: firstLineCardIndex,
                firstLineRow: firstLineRow,
                bingoAnnouncedCards: Array.from(bingoAnnouncedCards),
                lastWinnerCardIndex: lastWinnerCardIndex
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
            if (Array.isArray(parsed.markedByCard)) {
                parsed.markedByCard.forEach(function (arr, idx) {
                    if (cards[idx] && Array.isArray(arr)) {
                        arr.forEach(function (n) {
                            const num = Number(n);
                            if (cards[idx].cellMap.has(num)) {
                                cards[idx].marked.add(num);
                            }
                        });
                    }
                });
            }
            if (Array.isArray(parsed.history)) {
                calledHistory = parsed.history;
            }
            lineClaimed = Boolean(parsed.lineClaimed);
            firstLineCardIndex = typeof parsed.firstLineCardIndex === 'number' ? parsed.firstLineCardIndex : null;
            firstLineRow = typeof parsed.firstLineRow === 'number' ? parsed.firstLineRow : null;
            if (Array.isArray(parsed.bingoAnnouncedCards)) {
                parsed.bingoAnnouncedCards.forEach(function (idx) {
                    if (cards[Number(idx)]) {
                        bingoAnnouncedCards.add(Number(idx));
                    }
                });
            }
            if (typeof parsed.lastWinnerCardIndex === 'number' && cards[parsed.lastWinnerCardIndex]) {
                lastWinnerCardIndex = parsed.lastWinnerCardIndex;
            }
        } catch (err) {
            // Ignorar datos corruptos
        }
    }

    function getCardCompletedRows(card) {
        const completed = [];
        card.rowCells.forEach(function (nums, rowIndex) {
            if (nums.length > 0 && nums.every(function (n) { return card.marked.has(n); })) {
                completed.push(rowIndex);
            }
        });
        return completed;
    }

    function getCardMissingNumbers(card) {
        const missing = [];
        card.cellMap.forEach(function (_btn, num) {
            if (!card.marked.has(num)) {
                missing.push(num);
            }
        });
        missing.sort(function (a, b) { return a - b; });
        return missing;
    }

    function getGlobalBestLine() {
        if (lineClaimed) {
            return { missing: 0, entries: [] };
        }
        let minMissing = Infinity;
        let entries = [];
        cards.forEach(function (card) {
            card.rowCells.forEach(function (nums, rowIdx) {
                if (nums.length === 0) {
                    return;
                }
                const missingNums = nums.filter(function (n) { return !card.marked.has(n); }).sort(function (a, b) { return a - b; });
                const missing = missingNums.length;
                if (missing < minMissing) {
                    minMissing = missing;
                    entries = [{ card: card, row: rowIdx, missingNums: missingNums }];
                } else if (missing === minMissing) {
                    entries.push({ card: card, row: rowIdx, missingNums: missingNums });
                }
            });
        });
        if (!Number.isFinite(minMissing)) {
            minMissing = 0;
        }
        return { missing: minMissing, entries: entries };
    }

    function getGlobalBestBingo() {
        let minMissing = Infinity;
        let entries = [];
        cards.forEach(function (card) {
            const missingNums = getCardMissingNumbers(card);
            const missing = missingNums.length;
            if (missing < minMissing) {
                minMissing = missing;
                entries = [{ card: card, missingNums: missingNums }];
            } else if (missing === minMissing) {
                entries.push({ card: card, missingNums: missingNums });
            }
        });
        if (!Number.isFinite(minMissing)) {
            minMissing = 0;
        }
        return { missing: minMissing, entries: entries };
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

    function formatLineEntriesLabel(entries) {
        if (!isMulti) {
            const rows = entries.map(function (e) { return e.row; });
            if (rows.length === 1) {
                return 'fila ' + (rows[0] + 1);
            }
            if (rows.length > 1 && rows.length < cards[0].numRows) {
                const labels = rows.map(function (r) { return String(r + 1); });
                return 'filas ' + labels.slice(0, -1).join(', ') + ' y ' + labels[labels.length - 1];
            }
            return '';
        }
        if (entries.length === 1) {
            return 'cartón ' + entries[0].card.id + ' fila ' + (entries[0].row + 1);
        }
        if (entries.length <= 3) {
            const labels = entries.map(function (e) { return 'cartón ' + e.card.id + ' fila ' + (e.row + 1); });
            return labels.slice(0, -1).join(', ') + ' y ' + labels[labels.length - 1];
        }
        return entries.length + ' filas';
    }

    function buildDistancePhrase(justClaimedLine) {
        const bestBingo = getGlobalBestBingo();
        if (bestBingo.missing === 0) {
            return '';
        }

        let bingoPart;
        if (bestBingo.missing <= 2) {
            if (bestBingo.entries.length === 1) {
                const e = bestBingo.entries[0];
                bingoPart = formatNumbersConjunction(e.missingNums) + ' para bingo' + (isMulti ? ' en cartón ' + e.card.id : '');
            } else {
                const parts = bestBingo.entries.map(function (e) {
                    return formatNumbersConjunction(e.missingNums) + ' en cartón ' + e.card.id;
                });
                bingoPart = parts.join(' y ') + ' para bingo';
            }
        } else {
            const cardSuffix = isMulti && bestBingo.entries.length === 1
                ? ' en cartón ' + bestBingo.entries[0].card.id
                : '';
            bingoPart = bestBingo.missing + ' a bingo' + cardSuffix;
        }

        if (justClaimedLine || lineClaimed) {
            return bingoPart;
        }

        const bestLine = getGlobalBestLine();
        const locLabel = formatLineEntriesLabel(bestLine.entries);
        let linePart;

        if (bestLine.missing === 1) {
            const uniqueNums = [];
            bestLine.entries.forEach(function (e) {
                e.missingNums.forEach(function (n) {
                    if (uniqueNums.indexOf(n) === -1) {
                        uniqueNums.push(n);
                    }
                });
            });
            linePart = formatNumbersConjunction(uniqueNums) + ' para línea' + (locLabel ? ' en ' + locLabel : '');
        } else {
            linePart = locLabel
                ? bestLine.missing + ' a línea en ' + locLabel
                : bestLine.missing + ' a línea';
        }

        return linePart + ', ' + bingoPart;
    }

    function updateUI(recentNum) {
        let totalCellsAll = 0;
        let totalMarkedAll = 0;
        let anyBingo = false;
        let bingoCardIds = [];

        cards.forEach(function (card) {
            totalCellsAll += card.cellMap.size;
            totalMarkedAll += card.marked.size;
            const isCardBingo = card.marked.size === card.cellMap.size;
            if (isCardBingo) {
                anyBingo = true;
                bingoCardIds.push(card.id);
            }

            card.cellButtons.forEach(function (btn) {
                const num = Number(btn.dataset.num);
                const row = Number(btn.dataset.row) + 1;
                const isMarked = card.marked.has(num);

                btn.classList.toggle('is-marked', isMarked);
                btn.setAttribute('aria-pressed', isMarked ? 'true' : 'false');
                btn.setAttribute(
                    'aria-label',
                    (isMulti ? 'Cartón ' + card.id + ', ' : '') +
                    'Número ' + num + ', fila ' + row + ', ' + (isMarked ? 'marcado' : 'sin marcar')
                );

                btn.classList.remove('is-recent');
                if (recentNum === num && isMarked) {
                    void btn.offsetWidth;
                    btn.classList.add('is-recent');
                }
            });

            for (let rowIdx = 0; rowIdx < card.numRows; rowIdx++) {
                const tr = card.wrapper.querySelector('tr[data-card-row="' + card.index + '-' + rowIdx + '"]');
                if (tr) {
                    const isFirstLine = lineClaimed && firstLineCardIndex === card.index && firstLineRow === rowIdx;
                    tr.classList.toggle('row-linea', isFirstLine);
                }
            }

            card.wrapper.classList.toggle('bingo-completo', isCardBingo);
        });

        // Banner visual de premio
        if (prizeBanner) {
            if (anyBingo) {
                const msg = bingoCardIds.length === 1
                    ? '¡BINGO! Cartón ' + bingoCardIds[0] + ' completo.'
                    : '¡BINGO! Cartones ' + bingoCardIds.join(' y ') + ' completos.';
                prizeBanner.textContent = msg;
                prizeBanner.setAttribute('aria-label', msg);
                prizeBanner.className = 'prize-banner visible is-bingo';
            } else if (lineClaimed && firstLineCardIndex !== null && firstLineRow !== null && cards[firstLineCardIndex]) {
                const lineCard = cards[firstLineCardIndex];
                const msg = isMulti
                    ? '¡LÍNEA! Cartón ' + lineCard.id + ', fila ' + (firstLineRow + 1) + '.'
                    : '¡LÍNEA! Completada en la fila ' + (firstLineRow + 1) + '.';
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
            const showPrizeBtn = anyBingo || (lineClaimed && firstLineCardIndex !== null);
            prizeVerifyWrap.hidden = !showPrizeBtn;
            if (showPrizeBtn && btnShowBigPrize && cards[lastWinnerCardIndex]) {
                btnShowBigPrize.textContent = 'Mostrar cartón ' + cards[lastWinnerCardIndex].id + ' en grande para comprobar';
            }
        }

        // Estadísticas
        const bestBingo = getGlobalBestBingo();
        const bestLine = getGlobalBestLine();

        if (countMarkedEl) {
            countMarkedEl.textContent = totalMarkedAll + ' de ' + totalCellsAll;
        }
        if (countRemainingEl) {
            if (anyBingo) {
                countRemainingEl.textContent = '¡Bingo!';
            } else if (lineClaimed) {
                const cSuffix = isMulti && bestBingo.entries.length === 1 ? ' (Cartón ' + bestBingo.entries[0].card.id + ')' : '';
                countRemainingEl.textContent = bestBingo.missing + ' a bingo' + cSuffix;
            } else {
                const loc = formatLineEntriesLabel(bestLine.entries);
                countRemainingEl.textContent =
                    bestLine.missing + ' a línea' + (loc ? ' (' + loc + ')' : '') + ' · ' + bestBingo.missing + ' a bingo';
            }
        }
        if (linesStatusEl) {
            if (anyBingo) {
                linesStatusEl.textContent = '¡Bingo! (Cartón ' + bingoCardIds.join(', ') + ')';
            } else if (lineClaimed && firstLineCardIndex !== null && firstLineRow !== null && cards[firstLineCardIndex]) {
                const lc = cards[firstLineCardIndex];
                linesStatusEl.textContent = isMulti
                    ? 'Línea cantada (Cartón ' + lc.id + ', Fila ' + (firstLineRow + 1) + ')'
                    : 'Línea cantada (Fila ' + (firstLineRow + 1) + ')';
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
                        entry.num + (entry.hit ? ', en juego' : ', no está')
                    );
                    historyListEl.appendChild(li);
                });
            }
        }

        if (btnUndo) {
            btnUndo.disabled = calledHistory.length === 0;
        }
    }

    function evaluateHitsAndAnnounce(num, hitInfos) {
        // Detectar nuevos bingos y primera línea
        const newBingoCards = [];
        let justClaimedLine = false;
        let lineWinnerCard = null;
        let lineWinnerRow = null;

        hitInfos.forEach(function (info) {
            const card = info.card;
            if (card.marked.size === card.cellMap.size && !bingoAnnouncedCards.has(card.index)) {
                bingoAnnouncedCards.add(card.index);
                newBingoCards.push(card);
                lastWinnerCardIndex = card.index;
            }
            if (!lineClaimed) {
                const completedRows = getCardCompletedRows(card);
                if (completedRows.length > 0) {
                    lineClaimed = true;
                    firstLineCardIndex = card.index;
                    firstLineRow = completedRows[0];
                    justClaimedLine = true;
                    lineWinnerCard = card;
                    lineWinnerRow = completedRows[0];
                    if (newBingoCards.length === 0) {
                        lastWinnerCardIndex = card.index;
                    }
                }
            }
        });

        updateUI(num);
        saveState();

        const distance = prefs.sayDistance ? buildDistancePhrase(justClaimedLine) : '';

        if (newBingoCards.length > 0) {
            playBingoSound();
            if (prefs.accessibility) {
                const bingoNames = newBingoCards.map(function (c) { return c.id; });
                let speech;
                if (!isMulti) {
                    speech = prefs.verbosity === 'breve'
                        ? 'Sí. ¡Bingo! Cartón completo.'
                        : 'Sí, tienes el ' + num + ' en la fila ' + hitInfos[0].row + '. ¡Bingo! Has completado el cartón ' + newBingoCards[0].id + '.';
                } else {
                    speech = bingoNames.length === 1
                        ? 'Sí. ¡Bingo! Cartón ' + bingoNames[0] + ' completo.'
                        : 'Sí. ¡Bingo! Cartones ' + formatNumbersConjunction(bingoNames) + ' completos.';
                }
                setStatusBanner(speech, 'hit');
                announce(speech);
            }
            return;
        }

        if (justClaimedLine && lineWinnerCard !== null) {
            playLineaSound();
            if (prefs.accessibility) {
                let speech;
                if (!isMulti) {
                    speech = prefs.verbosity === 'breve'
                        ? 'Sí. ¡Línea.!' + (distance ? ' ' + distance + '.' : '')
                        : 'Sí, tienes el ' + num + ' en la fila ' + hitInfos[0].row + '. ¡Línea.! En la fila ' + (lineWinnerRow + 1) + '.' + (distance ? ' ' + distance + '.' : '');
                } else {
                    speech = 'Sí. ¡Línea.! Cartón ' + lineWinnerCard.id + ', fila ' + (lineWinnerRow + 1) + '.' + (distance ? ' ' + distance + '.' : '');
                }
                setStatusBanner(speech, 'hit');
                announce(speech);
            }
            return;
        }

        playHitSound();
        if (prefs.accessibility) {
            let speech;
            if (!isMulti) {
                if (prefs.verbosity === 'breve') {
                    speech = distance ? 'Sí, ' + distance + '.' : 'Sí.';
                } else {
                    speech = 'Sí, tienes el ' + num + ' en la fila ' + hitInfos[0].row + '.' + (distance ? ' ' + distance + '.' : '');
                }
            } else {
                const hitCardIds = hitInfos.map(function (h) { return h.card.id; });
                const whereTxt = hitCardIds.length === 1
                    ? 'cartón ' + hitCardIds[0]
                    : 'cartones ' + formatNumbersConjunction(hitCardIds);
                if (prefs.verbosity === 'breve') {
                    speech = 'Sí, ' + whereTxt + (distance ? ', ' + distance : '') + '.';
                } else {
                    const detail = hitInfos.map(function (h) { return 'cartón ' + h.card.id + ' fila ' + h.row; }).join(' y ');
                    speech = 'Sí, tienes el ' + num + ' en ' + detail + '.' + (distance ? ' ' + distance + '.' : '');
                }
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
                : 'No, el ' + num + ' no está en ' + (isMulti ? 'ninguno de tus cartones.' : 'tu cartón.');
            setStatusBanner(speech, 'miss');
            announce(speech);
        }
    }

    function syncPrizesAfterUnmark() {
        // Reevaluar línea
        if (lineClaimed && firstLineCardIndex !== null && firstLineRow !== null && cards[firstLineCardIndex]) {
            const rowsNow = getCardCompletedRows(cards[firstLineCardIndex]);
            if (rowsNow.indexOf(firstLineRow) === -1) {
                // Buscar si queda alguna otra fila completa en algún cartón
                let found = false;
                for (let i = 0; i < cards.length; i++) {
                    const cr = getCardCompletedRows(cards[i]);
                    if (cr.length > 0) {
                        firstLineCardIndex = i;
                        firstLineRow = cr[0];
                        found = true;
                        break;
                    }
                }
                if (!found) {
                    lineClaimed = false;
                    firstLineCardIndex = null;
                    firstLineRow = null;
                }
            }
        }
        // Reevaluar bingos
        cards.forEach(function (card) {
            if (card.marked.size < card.cellMap.size) {
                bingoAnnouncedCards.delete(card.index);
            }
        });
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
            const hasIt = cards.some(function (c) { return c.cellMap.has(num); });
            const dupMsg = 'El ' + num + ' ya salió' + (hasIt ? ' y está marcado.' : '.');
            setStatusBanner(dupMsg, 'warn');
            announce(dupMsg);
            return;
        }

        const hitInfos = [];
        cards.forEach(function (card) {
            if (card.cellMap.has(num)) {
                card.marked.add(num);
                const row = Number(card.cellMap.get(num).dataset.row) + 1;
                hitInfos.push({ card: card, row: row });
            }
        });

        const isHit = hitInfos.length > 0;
        calledHistory.push({ num: num, hit: isHit });

        if (isHit) {
            evaluateHitsAndAnnounce(num, hitInfos);
        } else {
            evaluateMissAndAnnounce(num);
        }
    }

    // Conectar el modo «Jugar solo» del bombo automático con la partida actual
    onBomboAutoMarkNumber = function (num) {
        const hadLineBefore = lineClaimed;
        const bingoCountBefore = bingoAnnouncedCards.size;
        handleCalledNumber(num);
        if (bingoAnnouncedCards.size > bingoCountBefore || bingoAnnouncedCards.size > 0) {
            return { status: 'bingo' };
        }
        if (!hadLineBefore && lineClaimed) {
            const lineCard = (firstLineCardIndex !== null && cards[firstLineCardIndex]) ? cards[firstLineCardIndex] : cards[0];
            const detail = isMulti
                ? 'Cartón ' + lineCard.id + ', fila ' + (firstLineRow + 1)
                : 'Fila ' + (firstLineRow + 1);
            return { status: 'linea', detail: detail };
        }
        return { status: 'continue' };
    };

    // Dibujar un cartón concreto en Canvas PNG
    function renderCardToCanvas(card) {
        const is80 = card.tipo === '80' && card.numCols === 4;
        const width = 960;
        const colHeadH = is80 ? 44 : 0;
        const cellH = card.numRows >= 4 ? 105 : 110;
        const gridY = 86 + colHeadH;
        const height = gridY + card.numRows * cellH + 54;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        const isRedTheme = card.tema === 'rojo-azul';
        const borderColor = isRedTheme ? '#991b1b' : '#1e3a8a';
        const emptyCellColor = isRedTheme ? '#1e3a8a' : '#991b1b';
        const col80HeadersBg = ['#991b1b', '#a16207', '#1e3a8a', '#334155'];
        const isBingo = card.marked.size === card.cellMap.size;
        const totalNums = card.cellMap.size;
        const hasFirstLineHere = lineClaimed && firstLineCardIndex === card.index && firstLineRow !== null;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = isBingo ? '#166534' : borderColor;
        ctx.lineWidth = 10;
        ctx.strokeRect(10, 10, width - 20, height - 20);

        ctx.fillStyle = '#111827';
        ctx.font = 'bold 30px system-ui, -apple-system, Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('¡Bingo! — Cartón ' + card.id + (card.badge ? ' (' + card.badge + ')' : ''), 34, 48);

        let badgeText = card.marked.size + ' / ' + totalNums + ' marcados';
        let badgeBg = '#e2e8f0';
        let badgeFg = '#1e293b';
        if (isBingo) {
            badgeText = '¡BINGO! CARTÓN COMPLETO';
            badgeBg = '#166534';
            badgeFg = '#ffffff';
        } else if (hasFirstLineHere) {
            badgeText = '¡LÍNEA! (Fila ' + (firstLineRow + 1) + ') · ' + card.marked.size + '/' + totalNums;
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

        const gridX = 34;
        const cellW = (width - 68) / Math.max(1, card.numCols);
        if (is80) {
            for (let c = 0; c < card.numCols; c++) {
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
                ctx.fillText(card.colHeaders[c] || ('Col ' + (c + 1)), x + cellW / 2, y + colHeadH / 2 + 1);
            }
        }

        const markedFontSize = card.numCols <= 5 ? 54 : 50;
        const unmarkedFontSize = card.numCols <= 5 ? 46 : 42;

        for (let r = 0; r < card.numRows; r++) {
            const isLineRow = hasFirstLineHere && firstLineRow === r;
            for (let c = 0; c < card.numCols; c++) {
                const x = gridX + c * cellW;
                const y = gridY + r * cellH;
                const val = card.gridMatrix[r][c];

                if (val === null) {
                    ctx.fillStyle = emptyCellColor;
                    ctx.fillRect(x, y, cellW, cellH);

                    ctx.fillStyle = '#fde047';
                    ctx.font = 'bold 42px system-ui, Arial, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('★', x + cellW / 2, y + cellH / 2 + 2);
                } else {
                    const isMarked = card.marked.has(val);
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

                ctx.strokeStyle = isLineRow ? '#a16207' : '#475569';
                ctx.lineWidth = isLineRow ? 6 : 2;
                ctx.strokeRect(x, y, cellW, cellH);
            }
        }

        ctx.fillStyle = '#4b5563';
        ctx.font = '18px system-ui, -apple-system, Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const markedSorted = Array.from(card.marked).sort(function (a, b) { return a - b; });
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

    function copyCardAsImage(card) {
        const canvas = renderCardToCanvas(card);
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
                    const msg = 'Imagen del cartón ' + card.id + ' copiada al portapapeles.';
                    setStatusBanner(msg, 'hit');
                    announce(msg);
                }).catch(function () {
                    triggerDownloadBlob(blob, 'bingo-carton-' + card.id + '.png');
                    const msg = 'El navegador no permitió copiar la imagen; se ha descargado como archivo PNG.';
                    setStatusBanner(msg, 'warn');
                    announce(msg);
                });
            } else {
                triggerDownloadBlob(blob, 'bingo-carton-' + card.id + '.png');
                const msg = 'Este navegador no soporta copiar imágenes al portapapeles; se ha descargado el cartón como PNG.';
                setStatusBanner(msg, 'warn');
                announce(msg);
            }
        }, 'image/png');
    }

    function downloadCardAsImage(card) {
        const canvas = renderCardToCanvas(card);
        canvas.toBlob(function (blob) {
            if (!blob) {
                return;
            }
            triggerDownloadBlob(blob, 'bingo-carton-' + card.id + '.png');
            const msg = 'Imagen del cartón ' + card.id + ' descargada.';
            setStatusBanner(msg, 'hit');
            announce(msg);
        }, 'image/png');
    }

    function openBigCardView(card, trigger) {
        if (!bigCardDialog || !card) {
            return;
        }
        lastBigTrigger = trigger || null;
        const isBingo = card.marked.size === card.cellMap.size;
        const hasLineHere = lineClaimed && firstLineCardIndex === card.index && firstLineRow !== null;
        const canvas = renderCardToCanvas(card);

        if (bigCardTitle) {
            bigCardTitle.textContent = 'Cartón ' + card.id + ' — Vista para comprobar';
        }
        if (bigCardImg) {
            bigCardImg.src = canvas.toDataURL('image/png');
            bigCardImg.alt = 'Cartón ' + card.id + ' ampliado con números marcados';
        }
        if (bigCardStatus) {
            const totalNums = card.cellMap.size;
            if (isBingo) {
                bigCardStatus.textContent = '¡BINGO! Cartón ' + card.id + ' completo (' + totalNums + ' de ' + totalNums + ')';
                bigCardStatus.className = 'big-card-status is-bingo';
            } else if (hasLineHere) {
                bigCardStatus.textContent = '¡LÍNEA! Cartón ' + card.id + ', fila ' + (firstLineRow + 1) + ' (' + card.marked.size + ' de ' + totalNums + ' marcados)';
                bigCardStatus.className = 'big-card-status is-linea';
            } else {
                bigCardStatus.textContent = 'Cartón ' + card.id + ' — ' + card.marked.size + ' de ' + totalNums + ' números marcados';
                bigCardStatus.className = 'big-card-status';
            }
        }
        if (bigCardNumbers) {
            const markedSorted = Array.from(card.marked).sort(function (a, b) { return a - b; });
            let html = '';
            if (hasLineHere && !isBingo) {
                const lineNums = card.rowCells[firstLineRow].slice().sort(function (a, b) { return a - b; });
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

    // Marcar o desmarcar directamente en cualquier casilla de cualquier cartón
    cards.forEach(function (card) {
        card.cellButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                const num = Number(btn.dataset.num);
                const row = Number(btn.dataset.row) + 1;

                if (card.marked.has(num)) {
                    card.marked.delete(num);
                    syncPrizesAfterUnmark();
                    const stillMarkedAnywhere = cards.some(function (c) { return c.marked.has(num); });
                    if (!stillMarkedAnywhere) {
                        calledHistory = calledHistory.filter(function (e) { return e.num !== num; });
                    }
                    updateUI(null);
                    saveState();
                    if (prefs.accessibility) {
                        const msg = (isMulti ? 'Cartón ' + card.id + ', número ' : 'Número ') + num + ' desmarcado.';
                        setStatusBanner(msg, 'miss');
                        announce(msg);
                    }
                } else {
                    card.marked.add(num);
                    if (!calledHistory.some(function (e) { return e.num === num; })) {
                        calledHistory.push({ num: num, hit: true });
                    }
                    evaluateHitsAndAnnounce(num, [{ card: card, row: row }]);
                }
            });
        });
    });

    // Deshacer último número cantado (en todos los cartones)
    if (btnUndo) {
        btnUndo.addEventListener('click', function () {
            if (calledHistory.length === 0) {
                return;
            }
            const last = calledHistory.pop();
            if (last.hit) {
                cards.forEach(function (card) {
                    card.marked.delete(last.num);
                });
                syncPrizesAfterUnmark();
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
            cards.forEach(function (c) { c.marked.clear(); });
            calledHistory = [];
            lineClaimed = false;
            firstLineCardIndex = null;
            firstLineRow = null;
            bingoAnnouncedCards.clear();
            try {
                window.localStorage.removeItem(STORAGE_KEY);
            } catch (err) {
                // Ignorar
            }
            window.location.href = linkHome.getAttribute('href') || 'index.php';
        });
    }

    // «¿Qué me falta?» (1 o varios cartones; desaparece en 10 s)
    if (btnReadMissing) {
        btnReadMissing.addEventListener('click', function () {
            const bestBingo = getGlobalBestBingo();
            let msg;

            if (bestBingo.missing === 0) {
                const bIds = bestBingo.entries.map(function (e) { return e.card.id; });
                msg = isMulti
                    ? '¡Tienes bingo en el cartón ' + bIds.join(' y ') + '!'
                    : 'No te falta ningún número, ¡tienes bingo!';
            } else {
                let linePart = '';
                if (lineClaimed) {
                    linePart = 'La línea ya está cantada.';
                } else {
                    const bestLine = getGlobalBestLine();
                    const numWord = bestLine.missing === 1 ? 'número' : 'números';
                    if (bestLine.entries.length === 1) {
                        const e = bestLine.entries[0];
                        const loc = isMulti
                            ? 'el cartón ' + e.card.id + ', fila ' + (e.row + 1)
                            : 'la fila ' + (e.row + 1);
                        const faltaVerb = bestLine.missing === 1 ? 'falta 1 número' : 'faltan ' + bestLine.missing + ' números';
                        linePart = 'Para línea te ' + faltaVerb + ' en ' + loc + ': ' + e.missingNums.join(', ') + '.';
                    } else {
                        const details = bestLine.entries.map(function (e) {
                            const loc = isMulti
                                ? 'Cartón ' + e.card.id + ' fila ' + (e.row + 1)
                                : 'Fila ' + (e.row + 1);
                            return loc + ': ' + e.missingNums.join(', ') + '.';
                        });
                        linePart = 'Para línea hay empate a ' + bestLine.missing + ' ' + numWord + '. ' + details.join(' ');
                    }
                }

                let bingoPart = '';
                if (bestBingo.entries.length === 1) {
                    const eb = bestBingo.entries[0];
                    const bVerb = bestBingo.missing === 1 ? 'falta 1 número' : 'faltan ' + bestBingo.missing + ' números';
                    const cLoc = isMulti ? ' en el cartón ' + eb.card.id : '';
                    bingoPart = 'Para bingo te ' + bVerb + cLoc + ': ' + eb.missingNums.join(', ') + '.';
                } else {
                    const bDetails = bestBingo.entries.map(function (eb) {
                        return 'Cartón ' + eb.card.id + ': ' + eb.missingNums.join(', ') + '.';
                    });
                    const numWordB = bestBingo.missing === 1 ? 'número' : 'números';
                    bingoPart = 'Para bingo hay empate a ' + bestBingo.missing + ' ' + numWordB + '. ' + bDetails.join(' ');
                }

                msg = linePart + ' ' + bingoPart;
            }

            setStatusBanner(msg, 'miss', 10000);
            announce(msg);
        });
    }

    // Acciones por cartón: vista grande, copiar imagen, descargar imagen
    Array.from(document.querySelectorAll('[data-card-action]')).forEach(function (btn) {
        btn.addEventListener('click', function () {
            const idx = Number(btn.dataset.cardIndex);
            const card = cards[idx];
            if (!card) {
                return;
            }
            const action = btn.dataset.cardAction;
            if (action === 'big') {
                openBigCardView(card, btn);
            } else if (action === 'copy') {
                copyCardAsImage(card);
            } else if (action === 'download') {
                downloadCardAsImage(card);
            }
        });
    });

    if (btnShowBigPrize) {
        btnShowBigPrize.addEventListener('click', function () {
            openBigCardView(cards[lastWinnerCardIndex] || cards[0], btnShowBigPrize);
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

    // Aplicar modo accesibilidad
    if (!prefs.accessibility) {
        if (gameControlsTop) {
            gameControlsTop.hidden = true;
        }
        if (statusBanner) {
            statusBanner.hidden = true;
        }
    }

    loadState();
    updateUI(null);
    if (prefs.accessibility && input) {
        input.focus();
    }
})();
