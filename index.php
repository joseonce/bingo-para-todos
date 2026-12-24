<?php
declare(strict_types=1);

header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

require_once __DIR__ . '/cartones.php';

$cssVersion = @filemtime(__DIR__ . '/styles.css') ?: time();
$jsVersion = @filemtime(__DIR__ . '/app.js') ?: time();

$formError = null;
$manualValues = [
    'fila1' => '',
    'fila2' => '',
    'fila3' => '',
    'tema' => 'azul-rojo',
];
$editError = null;
$editValues = null;

// Procesar acciones POST: crear aleatorio, crear manual, editar o eliminar
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $accion = isset($_POST['accion']) ? (string)$_POST['accion'] : '';

    if ($accion === 'crear_aleatorio') {
        $tema = (isset($_POST['tema']) && $_POST['tema'] === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo';
        $filasAleatorias = generate_random_carton_filas();
        [$ok, $res] = save_new_custom_carton($filasAleatorias, 'Aleatorio', $tema);
        if ($ok) {
            header('Location: index.php?creado=' . (int)$res);
            exit;
        }
        $formError = (string)$res;
    } elseif ($accion === 'crear_manual') {
        $manualValues['fila1'] = isset($_POST['fila1']) ? trim((string)$_POST['fila1']) : '';
        $manualValues['fila2'] = isset($_POST['fila2']) ? trim((string)$_POST['fila2']) : '';
        $manualValues['fila3'] = isset($_POST['fila3']) ? trim((string)$_POST['fila3']) : '';
        $manualValues['tema'] = (isset($_POST['tema']) && $_POST['tema'] === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo';

        $f1 = parse_fila_input($manualValues['fila1']);
        $f2 = parse_fila_input($manualValues['fila2']);
        $f3 = parse_fila_input($manualValues['fila3']);

        [$ok, $res] = save_new_custom_carton([$f1, $f2, $f3], 'Manual', $manualValues['tema']);
        if ($ok) {
            header('Location: index.php?creado=' . (int)$res);
            exit;
        }
        $formError = (string)$res;
    } elseif ($accion === 'editar_carton') {
        $editId = isset($_POST['id']) ? (int)$_POST['id'] : 0;
        $editValues = [
            'id' => $editId,
            'fila1' => isset($_POST['fila1']) ? trim((string)$_POST['fila1']) : '',
            'fila2' => isset($_POST['fila2']) ? trim((string)$_POST['fila2']) : '',
            'fila3' => isset($_POST['fila3']) ? trim((string)$_POST['fila3']) : '',
            'tema' => (isset($_POST['tema']) && $_POST['tema'] === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo',
        ];

        $f1 = parse_fila_input($editValues['fila1']);
        $f2 = parse_fila_input($editValues['fila2']);
        $f3 = parse_fila_input($editValues['fila3']);

        [$ok, $err] = update_existing_carton($editId, [$f1, $f2, $f3], $editValues['tema']);
        if ($ok) {
            header('Location: index.php?gestionar=1&actualizado=' . $editId);
            exit;
        }
        $editError = $err;
    } elseif ($accion === 'eliminar_carton') {
        $delId = isset($_POST['id']) ? (int)$_POST['id'] : 0;
        [$ok, $err] = delete_existing_carton($delId);
        if ($ok) {
            header('Location: index.php?gestionar=1&eliminado=' . $delId);
            exit;
        }
        $editError = $err;
    }
}

$cartones = get_all_cartones();
$totalCartones = count($cartones);
$nextCartonId = get_next_carton_id();

$isManageMode = isset($_GET['gestionar']) || $editError !== null;
$editingId = null;
if ($isManageMode) {
    if ($editValues !== null && isset($cartones[$editValues['id']])) {
        $editingId = $editValues['id'];
    } elseif (isset($_GET['editar'])) {
        $candEdit = filter_var($_GET['editar'], FILTER_VALIDATE_INT);
        if ($candEdit !== false && isset($cartones[$candEdit])) {
            $editingId = $candEdit;
            $cEdit = $cartones[$editingId];
            $editValues = [
                'id' => $editingId,
                'fila1' => implode(', ', $cEdit['filas_raw'][0]),
                'fila2' => implode(', ', $cEdit['filas_raw'][1]),
                'fila3' => implode(', ', $cEdit['filas_raw'][2]),
                'tema' => $cEdit['tema'],
            ];
        }
    }
}

$creadoId = null;
if (isset($_GET['creado'])) {
    $candCreado = filter_var($_GET['creado'], FILTER_VALIDATE_INT);
    if ($candCreado !== false && isset($cartones[$candCreado])) {
        $creadoId = $candCreado;
    }
}

$actualizadoId = isset($_GET['actualizado']) ? filter_var($_GET['actualizado'], FILTER_VALIDATE_INT) : false;
$eliminadoId = isset($_GET['eliminado']) ? filter_var($_GET['eliminado'], FILTER_VALIDATE_INT) : false;

$selectedId = null;
if (!$isManageMode && isset($_GET['carton'])) {
    $candidate = filter_var($_GET['carton'], FILTER_VALIDATE_INT);
    if ($candidate !== false && isset($cartones[$candidate])) {
        $selectedId = $candidate;
    }
}

$selectedCarton = $selectedId !== null ? $cartones[$selectedId] : null;

if ($isManageMode) {
    $pageTitle = 'Editar cartones — Bingo para todos';
} elseif ($selectedCarton !== null) {
    $pageTitle = 'Cartón ' . $selectedCarton['id'] . ' — Bingo para todos';
} else {
    $pageTitle = 'Bingo para todos';
}

function format_carton_badge(array $carton): string
{
    if ($carton['tira'] > 0 && $carton['origen'] === 'Original') {
        return 'Tira ' . $carton['tira'];
    }
    return $carton['origen'];
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?></title>
    <link rel="stylesheet" href="styles.css?v=<?= $cssVersion ?>">
    <script src="app.js?v=<?= $jsVersion ?>" defer></script>
</head>
<body>
    <a class="skip-link" href="#contenido-principal">Saltar al contenido principal</a>

    <header class="site-header">
        <div class="header-inner">
            <h1 class="site-title">
                <a id="link-home" href="index.php">¡Bingo para todos!</a>
            </h1>
            <?php if ($isManageMode): ?>
                <nav class="header-actions" aria-label="Volver al inicio">
                    <a class="btn btn-light" href="index.php">Volver al inicio</a>
                </nav>
            <?php endif; ?>
        </div>
    </header>

    <main id="contenido-principal">
        <?php if ($isManageMode): ?>
            <!-- VISTA DE EDICIÓN Y ELIMINACIÓN DE CARTONES -->
            <?php if ($actualizadoId !== false): ?>
                <div class="status-banner is-hit" role="status">
                    Cartón <?= (int)$actualizadoId ?> actualizado correctamente.
                </div>
            <?php endif; ?>

            <?php if ($eliminadoId !== false): ?>
                <div class="status-banner is-hit" role="status">
                    Cartón <?= (int)$eliminadoId ?> eliminado correctamente.
                </div>
            <?php endif; ?>

            <?php if ($editError !== null): ?>
                <div class="status-banner is-warn" role="alert">
                    Error: <?= htmlspecialchars($editError, ENT_QUOTES, 'UTF-8') ?>
                </div>
            <?php endif; ?>

            <?php if ($editingId !== null && $editValues !== null): ?>
                <section class="intro-panel" aria-labelledby="titulo-editar-uno">
                    <h2 id="titulo-editar-uno">Editando Cartón <?= $editingId ?></h2>
                    <img
                        class="carton-thumb carton-thumb-edit"
                        src="carton_img.php?id=<?= $editingId ?>&amp;t=<?= time() ?>"
                        alt="Vista actual del cartón <?= $editingId ?>"
                        width="450"
                        height="195"
                    >

                    <form method="post" action="index.php?gestionar=1" class="manual-form" novalidate>
                        <input type="hidden" name="accion" value="editar_carton">
                        <input type="hidden" name="id" value="<?= $editingId ?>">

                        <p class="form-help">
                            Introduce exactamente <strong>5 números por fila</strong> (del 1 al 90),
                            separados por comas o espacios, sin repetir números ni repetir columna en la misma fila.
                        </p>

                        <div class="manual-grid">
                            <div class="input-group">
                                <label for="edit-fila1">Fila 1 (5 números)</label>
                                <input
                                    id="edit-fila1"
                                    name="fila1"
                                    type="text"
                                    class="text-input"
                                    value="<?= htmlspecialchars($editValues['fila1'], ENT_QUOTES, 'UTF-8') ?>"
                                    required
                                >
                            </div>
                            <div class="input-group">
                                <label for="edit-fila2">Fila 2 (5 números)</label>
                                <input
                                    id="edit-fila2"
                                    name="fila2"
                                    type="text"
                                    class="text-input"
                                    value="<?= htmlspecialchars($editValues['fila2'], ENT_QUOTES, 'UTF-8') ?>"
                                    required
                                >
                            </div>
                            <div class="input-group">
                                <label for="edit-fila3">Fila 3 (5 números)</label>
                                <input
                                    id="edit-fila3"
                                    name="fila3"
                                    type="text"
                                    class="text-input"
                                    value="<?= htmlspecialchars($editValues['fila3'], ENT_QUOTES, 'UTF-8') ?>"
                                    required
                                >
                            </div>
                            <div class="input-group">
                                <label for="edit-tema">Color del cartón</label>
                                <select id="edit-tema" name="tema" class="select-input">
                                    <option value="azul-rojo"<?= $editValues['tema'] === 'azul-rojo' ? ' selected' : '' ?>>Borde azul / estrellas rojas</option>
                                    <option value="rojo-azul"<?= $editValues['tema'] === 'rojo-azul' ? ' selected' : '' ?>>Borde rojo / estrellas azules</option>
                                </select>
                            </div>
                        </div>

                        <div class="action-group" style="margin-top:1rem;">
                            <button type="submit" class="btn btn-primary">Guardar cambios del cartón <?= $editingId ?></button>
                            <a href="index.php?gestionar=1" class="btn btn-secondary">Cancelar</a>
                        </div>
                    </form>
                </section>
            <?php endif; ?>

            <section class="intro-panel" aria-labelledby="titulo-gestion">
                <h2 id="titulo-gestion">Editar o eliminar cartones (<?= $totalCartones ?> existentes)</h2>
                <p>Elige un cartón para modificar sus números o eliminarlo del listado.</p>

                <?php if (empty($cartones)): ?>
                    <p>No hay ningún cartón guardado. Vuelve al inicio para crear uno nuevo.</p>
                <?php else: ?>
                    <ul class="manage-list">
                        <?php foreach ($cartones as $id => $carton): ?>
                            <?php $badge = format_carton_badge($carton); ?>
                            <li class="manage-item">
                                <div class="manage-info">
                                    <strong>Cartón <?= $id ?></strong>
                                    <span class="carton-option-badge"><?= htmlspecialchars($badge, ENT_QUOTES, 'UTF-8') ?></span>
                                    <p class="manage-rows">
                                        Fila 1: <?= htmlspecialchars(implode(', ', $carton['filas_raw'][0]), ENT_QUOTES, 'UTF-8') ?> ·
                                        Fila 2: <?= htmlspecialchars(implode(', ', $carton['filas_raw'][1]), ENT_QUOTES, 'UTF-8') ?> ·
                                        Fila 3: <?= htmlspecialchars(implode(', ', $carton['filas_raw'][2]), ENT_QUOTES, 'UTF-8') ?>
                                    </p>
                                </div>
                                <div class="manage-actions">
                                    <a
                                        href="index.php?gestionar=1&amp;editar=<?= $id ?>"
                                        class="btn btn-secondary"
                                        aria-label="Editar cartón <?= $id ?>"
                                    >Editar</a>
                                    <form
                                        method="post"
                                        action="index.php?gestionar=1"
                                        class="inline-form"
                                        onsubmit="return confirm('¿Seguro que quieres eliminar el cartón <?= $id ?>?');"
                                    >
                                        <input type="hidden" name="accion" value="eliminar_carton">
                                        <input type="hidden" name="id" value="<?= $id ?>">
                                        <button
                                            type="submit"
                                            class="btn btn-danger"
                                            aria-label="Eliminar cartón <?= $id ?>"
                                        >Eliminar</button>
                                    </form>
                                </div>
                            </li>
                        <?php endforeach; ?>
                    </ul>
                <?php endif; ?>
            </section>

        <?php elseif ($selectedCarton === null): ?>
            <!-- PANTALLA PRINCIPAL: SOLO LO IMPRESCINDIBLE ARRIBA -->
            <?php if ($creadoId !== null): ?>
                <div class="status-banner is-hit" role="status">
                    Cartón <?= $creadoId ?> creado y guardado correctamente.
                    <a class="btn btn-primary" style="margin-left:0.75rem;" href="index.php?carton=<?= $creadoId ?>">
                        Comenzar a jugar con el cartón <?= $creadoId ?>
                    </a>
                </div>
            <?php endif; ?>

            <?php if ($formError !== null): ?>
                <div class="status-banner is-warn" role="alert">
                    Error al crear el cartón: <?= htmlspecialchars($formError, ENT_QUOTES, 'UTF-8') ?>
                </div>
            <?php endif; ?>

            <section class="intro-panel" aria-labelledby="titulo-selector">
                <h2 id="titulo-selector">Elige un cartón para comenzar a jugar</h2>
                <?php if (!empty($cartones)): ?>
                    <form class="quick-start-form" method="get" action="index.php">
                        <div class="input-group">
                            <label for="selector-carton">Número de cartón</label>
                            <select id="selector-carton" name="carton" class="select-input">
                                <?php foreach ($cartones as $id => $carton): ?>
                                    <option value="<?= $id ?>"<?= ($creadoId === $id) ? ' selected' : '' ?>>
                                        Cartón <?= $id ?> (<?= htmlspecialchars(format_carton_badge($carton), ENT_QUOTES, 'UTF-8') ?>)
                                    </option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <button type="submit" class="btn btn-primary">Comenzar a jugar</button>
                    </form>
                <?php else: ?>
                    <p>No hay cartones disponibles. Crea uno en la configuración inferior.</p>
                <?php endif; ?>
            </section>

            <?php if (!empty($cartones)): ?>
                <section aria-label="Listado de cartones disponibles">
                    <ul class="selector-grid">
                        <?php foreach ($cartones as $id => $carton): ?>
                            <?php $badge = format_carton_badge($carton); ?>
                            <li>
                                <a
                                    class="carton-option tema-<?= htmlspecialchars($carton['tema'], ENT_QUOTES, 'UTF-8') ?>"
                                    href="index.php?carton=<?= $id ?>"
                                    aria-label="Comenzar a jugar con el cartón <?= $id ?>, <?= htmlspecialchars($badge, ENT_QUOTES, 'UTF-8') ?>"
                                >
                                    <span class="carton-option-title">
                                        <span>Cartón <?= $id ?></span>
                                        <span class="carton-option-badge"><?= htmlspecialchars($badge, ENT_QUOTES, 'UTF-8') ?></span>
                                    </span>
                                    <img
                                        class="carton-thumb"
                                        src="carton_img.php?id=<?= $id ?>"
                                        alt=""
                                        width="450"
                                        height="195"
                                        loading="lazy"
                                    >
                                    <span class="carton-option-cta" aria-hidden="true">Comenzar a jugar →</span>
                                </a>
                            </li>
                        <?php endforeach; ?>
                    </ul>
                </section>
            <?php endif; ?>

            <!-- HERRAMIENTAS Y AYUDA EN LA PARTE INFERIOR -->
            <section class="intro-panel config-footer-panel" aria-labelledby="titulo-herramientas-ayuda">
                <div id="sr-announcer" class="sr-only" aria-live="assertive" aria-atomic="true"></div>
                <h2 id="titulo-herramientas-ayuda">Herramientas y ayuda</h2>

                <div class="tools-help-bar">
                    <button
                        type="button"
                        id="btn-toggle-tools"
                        class="btn btn-primary"
                        aria-expanded="<?= ($formError !== null) ? 'true' : 'false' ?>"
                        aria-controls="tools-panel"
                    >
                        Herramientas
                    </button>

                    <button type="button" class="btn btn-secondary" data-open-help>
                        Ayuda
                    </button>
                </div>

                <div id="tools-panel" class="tools-panel"<?= ($formError !== null) ? '' : ' hidden' ?>>
                    <div class="create-actions">
                        <form method="post" action="index.php" class="inline-form">
                            <input type="hidden" name="accion" value="crear_aleatorio">
                            <button type="submit" class="btn btn-primary">
                                Crear cartón <?= $nextCartonId ?> aleatorio
                            </button>
                        </form>

                        <a href="index.php?gestionar=1" class="btn btn-secondary">
                            Editar cartones
                        </a>
                    </div>

                    <details class="config-panel"<?= ($formError !== null) ? ' open' : '' ?>>
                        <summary>Añadir nuevo cartón manualmente (Cartón <?= $nextCartonId ?>)</summary>
                        <form method="post" action="index.php" class="manual-form" novalidate>
                            <input type="hidden" name="accion" value="crear_manual">
                            <p class="form-help">
                                Introduce exactamente <strong>5 números por fila</strong> (del 1 al 90),
                                separados por comas o espacios, sin repetir números ni repetir columna
                                (decena: 1-9, 10-19, ..., 80-90) en la misma fila.
                            </p>

                            <div class="manual-grid">
                                <div class="input-group">
                                    <label for="manual-fila1">Fila 1 (5 números)</label>
                                    <input
                                        id="manual-fila1"
                                        name="fila1"
                                        type="text"
                                        class="text-input"
                                        placeholder="Ej. 3, 21, 45, 62, 80"
                                        value="<?= htmlspecialchars($manualValues['fila1'], ENT_QUOTES, 'UTF-8') ?>"
                                        required
                                    >
                                </div>

                                <div class="input-group">
                                    <label for="manual-fila2">Fila 2 (5 números)</label>
                                    <input
                                        id="manual-fila2"
                                        name="fila2"
                                        type="text"
                                        class="text-input"
                                        placeholder="Ej. 11, 34, 52, 70, 84"
                                        value="<?= htmlspecialchars($manualValues['fila2'], ENT_QUOTES, 'UTF-8') ?>"
                                        required
                                    >
                                </div>

                                <div class="input-group">
                                    <label for="manual-fila3">Fila 3 (5 números)</label>
                                    <input
                                        id="manual-fila3"
                                        name="fila3"
                                        type="text"
                                        class="text-input"
                                        placeholder="Ej. 8, 29, 48, 67, 90"
                                        value="<?= htmlspecialchars($manualValues['fila3'], ENT_QUOTES, 'UTF-8') ?>"
                                        required
                                    >
                                </div>

                                <div class="input-group">
                                    <label for="manual-tema">Color del cartón</label>
                                    <select id="manual-tema" name="tema" class="select-input">
                                        <option value="azul-rojo"<?= $manualValues['tema'] === 'azul-rojo' ? ' selected' : '' ?>>Borde azul / estrellas rojas</option>
                                        <option value="rojo-azul"<?= $manualValues['tema'] === 'rojo-azul' ? ' selected' : '' ?>>Borde rojo / estrellas azules</option>
                                    </select>
                                </div>
                            </div>

                            <div style="margin-top:1rem;">
                                <button type="submit" class="btn btn-primary">Guardar cartón <?= $nextCartonId ?></button>
                            </div>
                        </form>
                    </details>

                    <div class="sound-bar">
                        <label class="sound-toggle">
                            <input type="checkbox" id="sound-enabled" checked>
                            <span>Avisos con sonido</span>
                        </label>
                        <button type="button" id="btn-test-sound" class="btn btn-secondary">Probar sonido</button>
                    </div>

                    <details class="config-panel">
                        <summary>Opciones de accesibilidad y verbalización</summary>
                        <div class="config-body">
                            <label class="sound-toggle">
                                <input type="checkbox" id="opt-accessibility" checked>
                                <span>Modo accesibilidad (entrada por teclado y locuciones)</span>
                            </label>

                            <div id="accessibility-suboptions" class="accessibility-suboptions">
                                <div class="input-group">
                                    <label for="verbosity-mode">Estilo de verbalización</label>
                                    <select id="verbosity-mode" class="select-input">
                                        <option value="breve" selected>Breve: «Sí» / «No» (por defecto)</option>
                                        <option value="detallada">Detallada: con número y fila</option>
                                    </select>
                                </div>

                                <label class="sound-toggle">
                                    <input type="checkbox" id="opt-say-distance" checked>
                                    <span>Decir «X a línea (fila), Y a bingo» al marcar</span>
                                </label>
                            </div>
                        </div>
                    </details>
                </div>
            </section>

        <?php else: ?>
            <!-- PANTALLA DE PARTIDA EN CURSO: PARTE SUPERIOR DESPEJADA -->
            <?php $badgeSelected = format_carton_badge($selectedCarton); ?>
            <div
                id="bingo-app"
                data-carton-id="<?= $selectedCarton['id'] ?>"
                data-carton-badge="<?= htmlspecialchars($badgeSelected, ENT_QUOTES, 'UTF-8') ?>"
                data-carton-tema="<?= htmlspecialchars($selectedCarton['tema'], ENT_QUOTES, 'UTF-8') ?>"
            >
                <!-- Única región ARIA live para evitar anuncios duplicados en el lector de pantalla -->
                <div id="sr-announcer" class="sr-only" aria-live="assertive" aria-atomic="true"></div>

                <!-- Aviso visual de Línea o Bingo (sin aria-live propio para no duplicar anuncios) -->
                <div id="prize-banner" class="prize-banner"></div>
                <div id="prize-verify-wrap" class="prize-verify-wrap" hidden>
                    <button type="button" id="btn-show-big-prize" class="btn btn-primary btn-big-verify">
                        Mostrar cartón en grande para comprobar
                    </button>
                </div>

                <!-- Panel superior: únicamente entrada de números y acciones esenciales (se oculta si se desactiva el modo accesibilidad) -->
                <section id="game-controls-top" class="game-controls" aria-labelledby="titulo-controles">
                    <h2 id="titulo-controles" class="sr-only">Introducir número cantado en el cartón <?= $selectedCarton['id'] ?></h2>

                    <form id="call-form" class="call-form" novalidate>
                        <div class="input-group">
                            <label for="numero-cantado">Número cantado (1 a 90)</label>
                            <input
                                id="numero-cantado"
                                name="numero"
                                class="number-input"
                                type="number"
                                inputmode="numeric"
                                min="1"
                                max="90"
                                step="1"
                                autocomplete="off"
                                placeholder="Ej. 33"
                                aria-describedby="ayuda-numero"
                            >
                        </div>
                        <button type="submit" class="btn btn-primary">Comprobar número</button>
                        <button type="button" id="btn-undo" class="btn btn-secondary" disabled>Deshacer último</button>
                        <button type="button" id="btn-read-missing" class="btn btn-secondary">¿Qué me falta?</button>
                    </form>
                    <p id="ayuda-numero" class="sr-only">
                        Escribe el número que canten y pulsa Intro. Si está en tu cartón se marcará y sonará un aviso.
                    </p>
                </section>

                <!-- Estado visual del último número o de «¿Qué me falta?» -->
                <div id="status-banner" class="status-banner">
                    Cartón <?= $selectedCarton['id'] ?> listo. Escribe un número cantado y pulsa Intro.
                </div>

                <!-- Cartón de bingo (3 filas x 9 columnas) -->
                <section
                    id="card-wrapper"
                    class="card-wrapper tema-<?= htmlspecialchars($selectedCarton['tema'], ENT_QUOTES, 'UTF-8') ?>"
                    aria-label="Cartón de bingo número <?= $selectedCarton['id'] ?>"
                >
                    <table class="bingo-table">
                        <caption>
                            Cartón <?= $selectedCarton['id'] ?> (<?= htmlspecialchars($badgeSelected, ENT_QUOTES, 'UTF-8') ?> — 15 números)
                        </caption>
                        <thead>
                            <tr>
                                <th scope="col"><span class="sr-only">Fila</span></th>
                                <?php foreach (BINGO_COLUMN_HEADERS as $colHeader): ?>
                                    <th scope="col"><?= htmlspecialchars($colHeader, ENT_QUOTES, 'UTF-8') ?></th>
                                <?php endforeach; ?>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($selectedCarton['filas'] as $rowIndex => $fila): ?>
                                <tr id="fila-<?= $rowIndex + 1 ?>">
                                    <th scope="row">Fila <?= $rowIndex + 1 ?></th>
                                    <?php foreach ($fila as $colIndex => $valor): ?>
                                        <?php if ($valor === null): ?>
                                            <td class="cell-empty" aria-label="Casilla vacía">
                                                <span aria-hidden="true">★</span>
                                                <span class="sr-only">Vacía</span>
                                            </td>
                                        <?php else: ?>
                                            <td>
                                                <button
                                                    type="button"
                                                    class="cell-btn"
                                                    data-num="<?= $valor ?>"
                                                    data-row="<?= $rowIndex ?>"
                                                    data-col="<?= $colIndex ?>"
                                                    aria-pressed="false"
                                                    aria-label="Número <?= $valor ?>, fila <?= $rowIndex + 1 ?>, sin marcar"
                                                >
                                                    <?= $valor ?>
                                                </button>
                                            </td>
                                        <?php endif; ?>
                                    <?php endforeach; ?>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </section>

                <!-- Estadísticas e historial -->
                <section class="stats-grid" aria-label="Resumen de la partida">
                    <div class="stat-card">
                        <h3>Números marcados</h3>
                        <p id="stat-marked" class="stat-value">0 de 15</p>
                    </div>
                    <div class="stat-card">
                        <h3>A línea / A bingo</h3>
                        <p id="stat-remaining" class="stat-value">5 a línea · 15 a bingo</p>
                    </div>
                    <div class="stat-card">
                        <h3>Estado de línea</h3>
                        <p id="stat-lines" class="stat-value">Sin línea todavía</p>
                    </div>
                </section>

                <section class="stat-card" aria-labelledby="titulo-historial">
                    <h3 id="titulo-historial">Últimos números cantados</h3>
                    <p id="history-empty" style="margin:0; color:#4b5563;">Todavía no se ha introducido ningún número.</p>
                    <ul id="history-list" class="history-list"></ul>
                </section>

                <!-- HERRAMIENTAS PARA ENSEÑAR O COMPARTIR EL CARTÓN -->
                <section class="game-controls config-footer-panel" aria-labelledby="titulo-compartir-partida">
                    <h2 id="titulo-compartir-partida" class="section-subtitle">Mostrar o compartir cartón</h2>

                    <div class="action-group">
                        <button type="button" id="btn-show-big" class="btn btn-primary">Mostrar cartón en grande</button>
                        <button type="button" id="btn-copy-image" class="btn btn-secondary">Copiar cartón como imagen</button>
                        <button type="button" id="btn-download-image" class="btn btn-secondary">Descargar imagen</button>
                    </div>
                </section>
            </div>
        <?php endif; ?>
    </main>

    <footer class="site-footer">
        Bingo para todos · <?= $totalCartones ?> cartones de 90 bolas
    </footer>

    <!-- Diálogo accesible de Ayuda (disponible en inicio y durante la partida sin perder progreso) -->
    <dialog id="help-dialog" class="app-dialog" aria-labelledby="help-dialog-title">
        <div class="dialog-header">
            <h2 id="help-dialog-title">Ayuda de Bingo para todos</h2>
            <button type="button" id="btn-close-help" class="btn btn-secondary">Cerrar</button>
        </div>
        <div class="dialog-body">
            <h3>1. Elegir o gestionar cartones</h3>
            <p>
                En la pantalla principal elige cualquier cartón del desplegable o de la lista con imágenes y pulsa
                <strong>Comenzar a jugar</strong>. En la parte inferior, bajo <strong>Herramientas y ayuda</strong>,
                tienes el botón <strong>Herramientas</strong> (para crear cartones aleatorios, añadir cartones
                manualmente, pulsar <strong>Editar cartones</strong> y ajustar la verbalización y sonido) y el botón
                <strong>Ayuda</strong>.
            </p>

            <h3>2. Configurar accesibilidad, verbalización y sonido antes de jugar</h3>
            <p>
                Antes de comenzar una partida, pulsa <strong>Herramientas</strong>. Allí puedes activar o desactivar
                <strong>Avisos con sonido</strong> (y probarlo) de forma independiente, y abrir <strong>Opciones de
                accesibilidad y verbalización</strong>. La opción <strong>Modo accesibilidad</strong> está activada
                por defecto (entrada por teclado y locuciones); si una persona vidente la desactiva, desaparecerán
                las opciones de verbalización, el campo de texto y las locuciones («Sí», «No»…) para jugar tocando
                directamente los números del cartón, manteniendo los sonidos y los avisos en pantalla de
                <strong>Línea</strong> y <strong>Bingo</strong>.
            </p>

            <h3>3. Jugar una partida</h3>
            <p>
                Durante la partida solo aparece lo imprescindible: escribe cada número cantado (del 1 al 90) y pulsa
                <strong>Intro</strong> o <strong>Comprobar número</strong>. Si lo tienes, se marcará en verde, sonará
                un aviso y se anunciará <strong>«Sí»</strong> junto con los números que faltan para la fila más cercana
                a línea y para bingo. Cuando falte <strong>1 número para línea</strong> o <strong>2 (o 1) para
                bingo</strong>, anunciará directamente los números exactos (por ejemplo, <em>«45 y 66 para bingo»</em>).
                Si no lo tienes, anunciará <strong>«No»</strong>.
            </p>

            <h3>4. Línea, Bingo y «¿Qué me falta?»</h3>
            <p>
                La línea se canta una única vez al completar tu primera fila de 5 números. Al completar los 15 números
                se canta <strong>Bingo</strong>. Con el botón <strong>¿Qué me falta?</strong> sabrás cuántos y qué
                números faltan para la fila más cercana a línea (o filas empatadas) y los que faltan para bingo; el
                texto mostrado en pantalla desaparecerá automáticamente a los 10 segundos. También dispones de
                <strong>Deshacer último</strong> por si te equivocas al teclear.
            </p>

            <h3>5. Enseñar o compartir el cartón para comprobar Línea o Bingo</h3>
            <p>
                Al cantar línea o bingo aparece el botón <strong>Mostrar cartón en grande para comprobar</strong>
                (también disponible abajo en <strong>Mostrar o compartir cartón</strong>). Abre el cartón a pantalla
                completa con máximo contraste y la lista de números marcados para que cualquier persona pueda revisarlo
                con claridad en tu móvil. También puedes usar <strong>Copiar cartón como imagen</strong> o
                <strong>Descargar imagen</strong>.
            </p>

            <h3>6. Terminar la partida y volver al inicio</h3>
            <p>
                Para reiniciar la partida y volver a elegir otro cartón, pulsa el enlace principal
                <strong>¡Bingo para todos!</strong> arriba del todo y confirma el aviso.
            </p>

            <p class="help-author">Realizado por <strong>José Manuel Fernández Cortés</strong>.</p>
        </div>
    </dialog>

    <?php if ($selectedCarton !== null): ?>
        <!-- Vista en grande a pantalla completa para que otras personas comprueben el cartón en el móvil -->
        <dialog id="big-card-dialog" class="app-dialog big-card-dialog" aria-labelledby="big-card-title">
            <div class="dialog-header">
                <h2 id="big-card-title">Cartón <?= $selectedCarton['id'] ?> — Vista para comprobar</h2>
                <button type="button" id="btn-close-big" class="btn btn-secondary">Cerrar vista grande</button>
            </div>
            <div class="big-card-body">
                <div id="big-card-status" class="big-card-status"></div>
                <div id="big-card-img-wrap" class="big-card-img-wrap">
                    <img id="big-card-img" class="big-card-img" alt="Cartón <?= $selectedCarton['id'] ?> ampliado con números marcados">
                </div>
                <div id="big-card-numbers" class="big-card-numbers"></div>
            </div>
        </dialog>
    <?php endif; ?>
</body>
</html>
