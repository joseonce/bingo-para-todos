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
    'tipo' => '90',
    'fila1' => '',
    'fila2' => '',
    'fila3' => '',
    'fila4' => '',
    'tema' => 'azul-rojo',
];
$editError = null;
$editValues = null;

// Procesar acciones POST: crear aleatorio (90 u 80), crear manual, editar o eliminar
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $accion = isset($_POST['accion']) ? (string)$_POST['accion'] : '';

    if ($accion === 'crear_aleatorio') {
        $tipo = (isset($_POST['tipo']) && $_POST['tipo'] === '80') ? '80' : '90';
        $tema = (isset($_POST['tema']) && $_POST['tema'] === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo';
        $filasAleatorias = ($tipo === '80')
            ? generate_random_carton80_filas()
            : generate_random_carton_filas();
        [$ok, $res] = save_new_custom_carton($filasAleatorias, 'Aleatorio', $tema, $tipo);
        if ($ok) {
            header('Location: index.php?creado=' . (int)$res);
            exit;
        }
        $formError = (string)$res;
    } elseif ($accion === 'crear_manual') {
        $rawTipo = isset($_POST['tipo']) ? (string)$_POST['tipo'] : '90';
        $manualValues['tipo'] = in_array($rawTipo, ['90', '80', '80_5'], true) ? $rawTipo : '90';
        $manualValues['fila1'] = isset($_POST['fila1']) ? trim((string)$_POST['fila1']) : '';
        $manualValues['fila2'] = isset($_POST['fila2']) ? trim((string)$_POST['fila2']) : '';
        $manualValues['fila3'] = isset($_POST['fila3']) ? trim((string)$_POST['fila3']) : '';
        $manualValues['fila4'] = isset($_POST['fila4']) ? trim((string)$_POST['fila4']) : '';
        $manualValues['tema'] = (isset($_POST['tema']) && $_POST['tema'] === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo';

        $filasInput = [
            parse_fila_input($manualValues['fila1']),
            parse_fila_input($manualValues['fila2']),
            parse_fila_input($manualValues['fila3']),
        ];
        if ($manualValues['tipo'] === '80' || $manualValues['tipo'] === '80_5') {
            $filasInput[] = parse_fila_input($manualValues['fila4']);
        }

        [$ok, $res] = save_new_custom_carton($filasInput, 'Manual', $manualValues['tema'], $manualValues['tipo']);
        if ($ok) {
            header('Location: index.php?creado=' . (int)$res);
            exit;
        }
        $formError = (string)$res;
    } elseif ($accion === 'editar_carton') {
        $editId = isset($_POST['id']) ? (int)$_POST['id'] : 0;
        $rawEditTipo = isset($_POST['tipo']) ? (string)$_POST['tipo'] : '90';
        $editTipo = in_array($rawEditTipo, ['90', '80', '80_5'], true) ? $rawEditTipo : '90';
        $editValues = [
            'id' => $editId,
            'tipo' => $editTipo,
            'fila1' => isset($_POST['fila1']) ? trim((string)$_POST['fila1']) : '',
            'fila2' => isset($_POST['fila2']) ? trim((string)$_POST['fila2']) : '',
            'fila3' => isset($_POST['fila3']) ? trim((string)$_POST['fila3']) : '',
            'fila4' => isset($_POST['fila4']) ? trim((string)$_POST['fila4']) : '',
            'tema' => (isset($_POST['tema']) && $_POST['tema'] === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo',
        ];

        $filasInput = [
            parse_fila_input($editValues['fila1']),
            parse_fila_input($editValues['fila2']),
            parse_fila_input($editValues['fila3']),
        ];
        if ($editTipo === '80' || $editTipo === '80_5') {
            $filasInput[] = parse_fila_input($editValues['fila4']);
        }

        [$ok, $err] = update_existing_carton($editId, $filasInput, $editValues['tema'], $editTipo);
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

$typeCounts = [
    '90' => 0,
    '80' => 0,
    '80_5' => 0,
];
foreach ($cartones as $c) {
    $t = (string)$c['tipo'];
    if (isset($typeCounts[$t])) {
        $typeCounts[$t]++;
    }
}
$presentTypesCount = 0;
foreach ($typeCounts as $cnt) {
    if ($cnt > 0) {
        $presentTypesCount++;
    }
}

$isManageMode = isset($_GET['gestionar']) || $editError !== null;
$isBomboMode = !$isManageMode && isset($_GET['bombo']);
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
                'tipo' => in_array((string)$cEdit['tipo'], ['90', '80', '80_5'], true) ? (string)$cEdit['tipo'] : '90',
                'fila1' => isset($cEdit['filas_raw'][0]) ? implode(', ', $cEdit['filas_raw'][0]) : '',
                'fila2' => isset($cEdit['filas_raw'][1]) ? implode(', ', $cEdit['filas_raw'][1]) : '',
                'fila3' => isset($cEdit['filas_raw'][2]) ? implode(', ', $cEdit['filas_raw'][2]) : '',
                'fila4' => isset($cEdit['filas_raw'][3]) ? implode(', ', $cEdit['filas_raw'][3]) : '',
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

$selectedIds = [];
if (!$isManageMode && !$isBomboMode) {
    $rawIds = [];
    if (isset($_GET['cartones'])) {
        if (is_array($_GET['cartones'])) {
            $rawIds = $_GET['cartones'];
        } else {
            $rawIds = explode(',', (string)$_GET['cartones']);
        }
    } elseif (isset($_GET['carton'])) {
        $rawIds = [$_GET['carton']];
    }

    foreach ($rawIds as $rawId) {
        $candidate = filter_var($rawId, FILTER_VALIDATE_INT);
        if ($candidate !== false && isset($cartones[$candidate]) && !in_array($candidate, $selectedIds, true)) {
            $selectedIds[] = $candidate;
            if (count($selectedIds) >= 4) {
                break;
            }
        }
    }
}

$selectedCartones = [];
foreach ($selectedIds as $sid) {
    $selectedCartones[] = $cartones[$sid];
}
$selectedCarton = !empty($selectedCartones) ? $selectedCartones[0] : null;
$isMultiPlay = count($selectedCartones) > 1;

if ($isManageMode) {
    $pageTitle = 'Editar cartones — Bingo para todos';
} elseif ($isBomboMode) {
    $pageTitle = 'Cantar números (Bombo) — Bingo para todos';
} elseif ($isMultiPlay) {
    $pageTitle = 'Cartones ' . implode(', ', $selectedIds) . ' — Bingo para todos';
} elseif ($selectedCarton !== null) {
    $pageTitle = 'Cartón ' . $selectedCarton['id'] . ' — Bingo para todos';
} else {
    $pageTitle = 'Bingo para todos';
}

function format_carton_badge(array $carton): string
{
    $bolas = $carton['max_bola'] . ' bolas';
    if ($carton['tira'] > 0 && $carton['origen'] === 'Original') {
        return $bolas . ' · Tira ' . $carton['tira'];
    }
    return $bolas . ' · ' . $carton['origen'];
}

function format_carton_sr_numbers(array $carton): string
{
    $parts = [];
    foreach ($carton['filas_raw'] as $idx => $filaNums) {
        $parts[] = 'Fila ' . ($idx + 1) . ': ' . implode(', ', $filaNums);
    }
    return implode('. ', $parts);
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

                        <div class="manual-grid" style="margin-bottom:0.85rem;">
                            <div class="input-group">
                                <label for="edit-tipo">Modalidad del cartón</label>
                                <select id="edit-tipo" name="tipo" class="select-input" data-tipo-toggle="edit">
                                    <option value="90"<?= $editValues['tipo'] === '90' ? ' selected' : '' ?>>90 bolas (3 filas × 5 números)</option>
                                    <option value="80"<?= $editValues['tipo'] === '80' ? ' selected' : '' ?>>80 bolas (4 filas × 4 números)</option>
                                    <option value="80_5"<?= $editValues['tipo'] === '80_5' ? ' selected' : '' ?>>80 bolas (4 filas × 5 números)</option>
                                </select>
                            </div>
                            <div class="input-group">
                                <label for="edit-tema">Color del cartón</label>
                                <select id="edit-tema" name="tema" class="select-input">
                                    <option value="azul-rojo"<?= $editValues['tema'] === 'azul-rojo' ? ' selected' : '' ?>>Borde azul / estrellas rojas</option>
                                    <option value="rojo-azul"<?= $editValues['tema'] === 'rojo-azul' ? ' selected' : '' ?>>Borde rojo / estrellas azules</option>
                                </select>
                            </div>
                        </div>

                        <p class="form-help" id="edit-help-text">
                            <?= $editValues['tipo'] === '80'
                                ? 'Introduce exactamente 4 números por fila (del 1 al 80), uno por columna (1-20, 21-40, 41-60, 61-80).'
                                : 'Introduce exactamente 5 números por fila (del 1 al 90), sin repetir números ni repetir columna en la misma fila.' ?>
                        </p>

                        <div class="manual-grid">
                            <div class="input-group">
                                <label for="edit-fila1">Fila 1</label>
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
                                <label for="edit-fila2">Fila 2</label>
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
                                <label for="edit-fila3">Fila 3</label>
                                <input
                                    id="edit-fila3"
                                    name="fila3"
                                    type="text"
                                    class="text-input"
                                    value="<?= htmlspecialchars($editValues['fila3'], ENT_QUOTES, 'UTF-8') ?>"
                                    required
                                >
                            </div>
                            <div class="input-group" id="edit-fila4-wrap"<?= ($editValues['tipo'] === '80' || $editValues['tipo'] === '80_5') ? '' : ' hidden' ?>>
                                <label for="edit-fila4">Fila 4 (solo 80 bolas)</label>
                                <input
                                    id="edit-fila4"
                                    name="fila4"
                                    type="text"
                                    class="text-input"
                                    value="<?= htmlspecialchars($editValues['fila4'], ENT_QUOTES, 'UTF-8') ?>"
                                >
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
                                        <?= htmlspecialchars(format_carton_sr_numbers($carton), ENT_QUOTES, 'UTF-8') ?>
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

        <?php elseif ($isBomboMode): ?>
            <!-- VISTA DEL BOMBO / CANTADOR AUTOMÁTICO DE NÚMEROS -->
            <div id="bombo-app">
                <div id="sr-announcer" class="sr-only"></div>

                <section class="intro-panel bombo-controls-panel" aria-labelledby="titulo-bombo">
                    <h2 id="titulo-bombo">Bombo — Cantar números al azar</h2>

                    <div class="bombo-actions-row">
                        <button type="button" id="btn-bombo-start" class="btn btn-primary">Empezar a cantar</button>
                        <button type="button" id="btn-bombo-stop" class="btn btn-danger" disabled>Parar y reiniciar partida</button>
                        <button
                            type="button"
                            id="btn-bombo-toggle-called"
                            class="btn btn-secondary"
                            aria-expanded="false"
                            aria-controls="bombo-called-panel"
                        >
                            Ver números cantados (0)
                        </button>
                    </div>
                </section>

                <!-- Última bola cantada en grande -->
                <section class="bombo-display" aria-label="Último número cantado">
                    <div id="bombo-current-ball" class="bombo-current-ball" aria-hidden="true">—</div>
                    <p id="bombo-state-text" class="bombo-state-text">
                        Listo para empezar. Pulsa «Empezar a cantar».
                    </p>
                    <p id="bombo-counter" class="bombo-counter">
                        Cantados: 0 de 90 · Quedan: 90
                    </p>
                </section>

                <!-- Panel desplegable de números cantados para revisar cartones -->
                <section id="bombo-called-panel" class="intro-panel bombo-called-panel" aria-labelledby="titulo-revisar-cantados" hidden>
                    <h3 id="titulo-revisar-cantados" class="section-subtitle">Números cantados (revisión de cartones)</h3>

                    <div class="bombo-review-block">
                        <h4>Ordenados de menor a mayor</h4>
                        <p id="bombo-sorted-list" class="bombo-list-text">Todavía no se ha cantado ningún número.</p>
                    </div>

                    <div class="bombo-review-block">
                        <h4>Por orden de salida (del último al primero)</h4>
                        <p id="bombo-recent-list" class="bombo-list-text">Todavía no se ha cantado ningún número.</p>
                    </div>

                    <div class="bombo-review-block">
                        <h4>Tablero completo</h4>
                        <div id="bombo-board" class="bombo-board" aria-hidden="true"></div>
                    </div>
                </section>
            </div>

        <?php elseif ($selectedCarton === null): ?>
            <!-- PANTALLA PRINCIPAL -->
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
                <h2 id="titulo-selector">Elige de 1 a 4 cartones para comenzar a jugar</h2>
                <?php if (!empty($cartones)): ?>
                    <form class="quick-start-form multi-start-form" method="get" action="index.php">
                        <div class="multi-select-grid">
                            <div class="input-group">
                                <label for="selector-carton-1">Cartón 1</label>
                                <select id="selector-carton-1" name="cartones[]" class="select-input">
                                    <?php foreach ($cartones as $id => $carton): ?>
                                        <option value="<?= $id ?>"<?= ($creadoId === $id) ? ' selected' : '' ?>>
                                            Cartón <?= $id ?> (<?= htmlspecialchars(format_carton_badge($carton), ENT_QUOTES, 'UTF-8') ?>)
                                        </option>
                                    <?php endforeach; ?>
                                </select>
                            </div>

                            <?php for ($slot = 2; $slot <= 4; $slot++): ?>
                                <div class="input-group">
                                    <label for="selector-carton-<?= $slot ?>">Cartón <?= $slot ?> (opcional)</label>
                                    <select id="selector-carton-<?= $slot ?>" name="cartones[]" class="select-input">
                                        <option value="">Ninguno</option>
                                        <?php foreach ($cartones as $id => $carton): ?>
                                            <option value="<?= $id ?>">
                                                Cartón <?= $id ?> (<?= htmlspecialchars(format_carton_badge($carton), ENT_QUOTES, 'UTF-8') ?>)
                                            </option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>
                            <?php endfor; ?>
                        </div>

                        <div class="action-group" style="margin-top:0.85rem;">
                            <button type="submit" class="btn btn-primary">Comenzar a jugar</button>
                            <button
                                type="button"
                                id="btn-toggle-cards"
                                class="btn btn-secondary"
                                aria-expanded="false"
                                aria-controls="cards-list-panel"
                            >
                                Ver lista de cartones (<?= $totalCartones ?>)
                            </button>
                        </div>
                    </form>
                <?php else: ?>
                    <p>No hay cartones disponibles. Crea uno en la sección inferior de Herramientas.</p>
                <?php endif; ?>
            </section>

            <?php if (!empty($cartones)): ?>
                <!-- Lista de cartones oculta hasta pulsar «Ver lista de cartones» -->
                <section id="cards-list-panel" class="cards-list-panel" aria-labelledby="cards-list-heading" hidden>
                    <h3 id="cards-list-heading" class="section-subtitle" tabindex="-1">
                        Lista de cartones disponibles (<?= $totalCartones ?>)
                    </h3>

                    <div id="multi-pick-bar" class="cards-filter-bar multi-pick-bar" hidden>
                        <p id="multi-pick-status" class="cards-filter-count">0 cartones seleccionados (máximo 4).</p>
                        <div class="action-group">
                            <button type="button" id="btn-play-picked" class="btn btn-primary">Jugar con los seleccionados</button>
                            <button type="button" id="btn-clear-picked" class="btn btn-secondary">Limpiar selección</button>
                        </div>
                    </div>

                    <?php if ($presentTypesCount > 1): ?>
                        <div class="cards-filter-bar">
                            <div class="input-group">
                                <label for="cards-type-filter">Filtrar por tipo de cartón</label>
                                <select id="cards-type-filter" class="select-input">
                                    <option value="todos">Todos los tipos (<?= $totalCartones ?>)</option>
                                    <?php if ($typeCounts['90'] > 0): ?>
                                        <option value="90">90 bolas — 3 filas × 5 números (<?= $typeCounts['90'] ?>)</option>
                                    <?php endif; ?>
                                    <?php if ($typeCounts['80'] > 0): ?>
                                        <option value="80">80 bolas — 4 filas × 4 números (<?= $typeCounts['80'] ?>)</option>
                                    <?php endif; ?>
                                    <?php if ($typeCounts['80_5'] > 0): ?>
                                        <option value="80_5">80 bolas — 4 filas × 5 números (<?= $typeCounts['80_5'] ?>)</option>
                                    <?php endif; ?>
                                </select>
                            </div>
                            <p id="cards-filter-count" class="cards-filter-count">Mostrando <?= $totalCartones ?> cartones.</p>
                        </div>
                    <?php endif; ?>

                    <ul class="selector-grid" id="cards-selector-grid">
                        <?php foreach ($cartones as $id => $carton): ?>
                            <?php
                                $badge = format_carton_badge($carton);
                                $srNumbers = format_carton_sr_numbers($carton);
                            ?>
                            <li data-card-tipo="<?= htmlspecialchars((string)$carton['tipo'], ENT_QUOTES, 'UTF-8') ?>" class="card-grid-item">
                                <div class="carton-option-box tema-<?= htmlspecialchars($carton['tema'], ENT_QUOTES, 'UTF-8') ?>">
                                    <a
                                        class="carton-option-link"
                                        href="index.php?carton=<?= $id ?>"
                                        aria-label="Comenzar a jugar con el cartón <?= $id ?>, <?= htmlspecialchars($badge, ENT_QUOTES, 'UTF-8') ?>. <?= htmlspecialchars($srNumbers, ENT_QUOTES, 'UTF-8') ?>"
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
                                            height="<?= ($carton['tipo'] === '80' || $carton['tipo'] === '80_5') ? '245' : '195' ?>"
                                        >
                                        <span class="carton-option-cta" aria-hidden="true">Jugar solo con este →</span>
                                    </a>
                                    <label class="card-pick-label">
                                        <input type="checkbox" class="multi-card-check" value="<?= $id ?>">
                                        <span>Añadir cartón <?= $id ?> a partida múltiple</span>
                                    </label>
                                </div>
                            </li>
                        <?php endforeach; ?>
                    </ul>
                </section>
            <?php endif; ?>

            <!-- BLOQUE 2: BOMBO (CANTAR NÚMEROS AL AZAR) -->
            <section class="intro-panel" aria-labelledby="titulo-bombo-home">
                <div class="section-header-bar">
                    <h2 id="titulo-bombo-home" style="margin:0;">Bombo — Cantar números al azar</h2>
                    <button
                        type="button"
                        id="btn-toggle-bombo"
                        class="btn btn-secondary"
                        aria-expanded="false"
                        aria-controls="bombo-home-panel"
                    >
                        Abrir bombo
                    </button>
                </div>

                <div id="bombo-home-panel" class="bombo-home-panel" hidden>
                    <div id="bombo-app">
                        <div class="bombo-actions-row">
                            <button type="button" id="btn-bombo-start" class="btn btn-primary">Empezar a cantar</button>
                            <button type="button" id="btn-bombo-stop" class="btn btn-danger" disabled>Parar y reiniciar partida</button>
                            <button
                                type="button"
                                id="btn-bombo-toggle-called"
                                class="btn btn-secondary"
                                aria-expanded="false"
                                aria-controls="bombo-called-panel"
                            >
                                Ver números cantados (0)
                            </button>
                        </div>

                        <div class="bombo-display bombo-display-compact" aria-label="Último número cantado">
                            <div id="bombo-current-ball" class="bombo-current-ball bombo-ball-md" aria-hidden="true">—</div>
                            <div class="bombo-display-info">
                                <p id="bombo-state-text" class="bombo-state-text">
                                    Listo para empezar. Pulsa «Empezar a cantar».
                                </p>
                                <p id="bombo-counter" class="bombo-counter">
                                    Cantados: 0 de 90 · Quedan: 90
                                </p>
                            </div>
                        </div>

                        <section id="bombo-called-panel" class="bombo-called-panel" aria-labelledby="titulo-revisar-cantados-home" hidden>
                            <h3 id="titulo-revisar-cantados-home" class="sr-only">Números cantados del bombo</h3>
                            <div class="bombo-review-block">
                                <h4>Ordenados de menor a mayor</h4>
                                <p id="bombo-sorted-list" class="bombo-list-text">Todavía no se ha cantado ningún número.</p>
                            </div>
                            <div class="bombo-review-block">
                                <h4>Por orden de salida (del último al primero)</h4>
                                <p id="bombo-recent-list" class="bombo-list-text">Todavía no se ha cantado ningún número.</p>
                            </div>
                            <div class="bombo-review-block">
                                <h4>Tablero completo</h4>
                                <div id="bombo-board" class="bombo-board" aria-hidden="true"></div>
                            </div>
                        </section>
                    </div>
                </div>
            </section>

            <!-- HERRAMIENTAS Y AYUDA EN LA PARTE INFERIOR -->
            <section class="intro-panel config-footer-panel" aria-labelledby="titulo-herramientas-ayuda">
                <div id="sr-announcer" class="sr-only"></div>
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
                            <input type="hidden" name="tipo" value="90">
                            <button type="submit" class="btn btn-primary">
                                Crear cartón <?= $nextCartonId ?> aleatorio (90 bolas)
                            </button>
                        </form>

                        <form method="post" action="index.php" class="inline-form">
                            <input type="hidden" name="accion" value="crear_aleatorio">
                            <input type="hidden" name="tipo" value="80">
                            <button type="submit" class="btn btn-primary">
                                Crear cartón <?= $nextCartonId ?> aleatorio (80 bolas)
                            </button>
                        </form>

                        <a href="index.php?gestionar=1" class="btn btn-secondary">
                            Editar cartones
                        </a>
                    </div>

                    <div class="sound-bar">
                        <label class="sound-toggle">
                            <input type="checkbox" id="sound-enabled" checked>
                            <span>Avisos con sonido</span>
                        </label>
                        <button type="button" id="btn-test-sound" class="btn btn-secondary">Probar sonido</button>
                    </div>

                    <div class="sound-bar cache-bar">
                        <span id="audio-cache-status" class="cache-status-text">Caché de audios del bombo: comprobando…</span>
                        <button type="button" id="btn-clear-audio-cache" class="btn btn-danger">Borrar caché de audios</button>
                    </div>

                    <details class="config-panel"<?= ($formError !== null) ? ' open' : '' ?>>
                        <summary>Añadir nuevo cartón manualmente (Cartón <?= $nextCartonId ?>)</summary>
                        <form method="post" action="index.php" class="manual-form" novalidate>
                            <input type="hidden" name="accion" value="crear_manual">

                            <div class="manual-grid" style="margin-bottom:0.85rem;">
                                <div class="input-group">
                                    <label for="manual-tipo">Modalidad del cartón</label>
                                    <select id="manual-tipo" name="tipo" class="select-input" data-tipo-toggle="manual">
                                        <option value="90"<?= $manualValues['tipo'] === '90' ? ' selected' : '' ?>>90 bolas (3 filas × 5 números)</option>
                                        <option value="80"<?= $manualValues['tipo'] === '80' ? ' selected' : '' ?>>80 bolas (4 filas × 4 números)</option>
                                        <option value="80_5"<?= $manualValues['tipo'] === '80_5' ? ' selected' : '' ?>>80 bolas (4 filas × 5 números)</option>
                                    </select>
                                </div>
                                <div class="input-group">
                                    <label for="manual-tema">Color del cartón</label>
                                    <select id="manual-tema" name="tema" class="select-input">
                                        <option value="azul-rojo"<?= $manualValues['tema'] === 'azul-rojo' ? ' selected' : '' ?>>Borde azul / estrellas rojas</option>
                                        <option value="rojo-azul"<?= $manualValues['tema'] === 'rojo-azul' ? ' selected' : '' ?>>Borde rojo / estrellas azules</option>
                                    </select>
                                </div>
                            </div>

                            <p class="form-help" id="manual-help-text">
                                <?= $manualValues['tipo'] === '80'
                                    ? 'Introduce exactamente 4 números por fila (del 1 al 80), separados por comas o espacios, uno por columna (1-20, 21-40, 41-60, 61-80).'
                                    : 'Introduce exactamente 5 números por fila (del 1 al 90), separados por comas o espacios, sin repetir números ni repetir columna en la misma fila.' ?>
                            </p>

                            <div class="manual-grid">
                                <div class="input-group">
                                    <label for="manual-fila1">Fila 1</label>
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
                                    <label for="manual-fila2">Fila 2</label>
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
                                    <label for="manual-fila3">Fila 3</label>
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

                                <div class="input-group" id="manual-fila4-wrap"<?= ($manualValues['tipo'] === '80' || $manualValues['tipo'] === '80_5') ? '' : ' hidden' ?>>
                                    <label for="manual-fila4">Fila 4 (solo 80 bolas)</label>
                                    <input
                                        id="manual-fila4"
                                        name="fila4"
                                        type="text"
                                        class="text-input"
                                        placeholder="Ej. 19, 39, 59, 79"
                                        value="<?= htmlspecialchars($manualValues['fila4'], ENT_QUOTES, 'UTF-8') ?>"
                                    >
                                </div>
                            </div>

                            <div style="margin-top:1rem;">
                                <button type="submit" class="btn btn-primary">Guardar cartón <?= $nextCartonId ?></button>
                            </div>
                        </form>
                    </details>

                    <details class="config-panel">
                        <summary>Opciones del bombo (modalidad y pausa entre números)</summary>
                        <div class="config-body">
                            <div class="input-group">
                                <label for="bombo-max-balls">Tipo de bombo</label>
                                <select id="bombo-max-balls" class="select-input">
                                    <option value="90" selected>90 bolas (1 al 90)</option>
                                    <option value="80">80 bolas (1 al 80)</option>
                                </select>
                            </div>

                            <div class="input-group">
                                <label for="bombo-speed">Pausa entre números</label>
                                <select id="bombo-speed" class="select-input">
                                    <option value="0.5">0,5 segundos (muy rápido)</option>
                                    <option value="1">1 segundo (rápido)</option>
                                    <option value="1.5">1,5 segundos</option>
                                    <option value="2">2 segundos</option>
                                    <option value="3">3 segundos</option>
                                    <option value="4" selected>4 segundos (normal)</option>
                                    <option value="5">5 segundos</option>
                                    <option value="6">6 segundos (pausado)</option>
                                    <option value="8">8 segundos (lento)</option>
                                    <option value="10">10 segundos (muy lento)</option>
                                </select>
                            </div>
                        </div>
                    </details>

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

                    <details class="config-panel">
                        <summary>Clave API de Gemini (para importación por foto)</summary>
                        <div class="gemini-config-body">
                            <p class="form-help" style="margin-bottom:0.75rem;">
                                Guarda aquí tu clave API de Google Gemini <strong>solo en este dispositivo</strong>
                                (en el almacenamiento local de tu navegador, nunca en el servidor) para poder importar
                                cartones desde fotos.
                                <a
                                    href="https://aistudio.google.com/app/apikey"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="external-link"
                                >Obtener clave API de Gemini en Google AI Studio (abre una pestaña nueva)</a>.
                            </p>

                            <div class="gemini-key-row">
                                <div class="input-group" style="flex:1 1 260px;">
                                    <label for="gemini-api-key">Clave API de Gemini</label>
                                    <input
                                        id="gemini-api-key"
                                        type="password"
                                        class="text-input"
                                        autocomplete="off"
                                        spellcheck="false"
                                        placeholder="AIza..."
                                    >
                                </div>
                                <button type="button" id="btn-toggle-gemini-key" class="btn btn-secondary">Mostrar clave</button>
                                <button type="button" id="btn-save-gemini-key" class="btn btn-primary">Guardar clave en local</button>
                                <button type="button" id="btn-clear-gemini-key" class="btn btn-danger">Borrar clave</button>
                            </div>
                            <p id="gemini-key-status" class="gemini-key-status">No hay clave guardada todavía.</p>
                        </div>
                    </details>
                </div>
            </section>

        <?php else: ?>
            <!-- PANTALLA DE PARTIDA EN CURSO (1 A 4 CARTONES SIMULTÁNEOS) -->
            <?php
                $maxBolaGame = 80;
                $totalNumsAll = 0;
                foreach ($selectedCartones as $sc) {
                    if ((int)$sc['max_bola'] > $maxBolaGame) {
                        $maxBolaGame = (int)$sc['max_bola'];
                    }
                    $totalNumsAll += count($sc['numeros']);
                }
                $idsListStr = implode(',', $selectedIds);
                $gameLabel = $isMultiPlay
                    ? 'Cartones ' . implode(', ', $selectedIds)
                    : 'Cartón ' . $selectedCartones[0]['id'];
            ?>
            <div
                id="bingo-app"
                data-carton-ids="<?= htmlspecialchars($idsListStr, ENT_QUOTES, 'UTF-8') ?>"
                data-max-bola="<?= $maxBolaGame ?>"
            >
                <!-- Contenedor único de alertas ARIA para interrumpir al lector sin duplicados -->
                <div id="sr-announcer" class="sr-only"></div>

                <!-- Aviso visual de Línea o Bingo -->
                <div id="prize-banner" class="prize-banner"></div>
                <div id="prize-verify-wrap" class="prize-verify-wrap" hidden>
                    <button type="button" id="btn-show-big-prize" class="btn btn-primary btn-big-verify">
                        Mostrar cartón en grande para comprobar
                    </button>
                </div>

                <!-- Panel superior: entrada de números y acciones esenciales -->
                <section id="game-controls-top" class="game-controls" aria-labelledby="titulo-controles">
                    <h2 id="titulo-controles" class="sr-only">Introducir número cantado en <?= htmlspecialchars($gameLabel, ENT_QUOTES, 'UTF-8') ?></h2>

                    <form id="call-form" class="call-form" novalidate>
                        <div class="input-group">
                            <label for="numero-cantado">Número cantado (2 cifras, 01 a <?= $maxBolaGame ?>)</label>
                            <input
                                id="numero-cantado"
                                name="numero"
                                class="number-input"
                                type="text"
                                inputmode="numeric"
                                pattern="[0-9]*"
                                maxlength="2"
                                autocomplete="off"
                                aria-describedby="ayuda-numero"
                            >
                        </div>
                        <button type="button" id="btn-undo" class="btn btn-secondary" disabled>Deshacer último</button>
                        <button type="button" id="btn-read-missing" class="btn btn-secondary">¿Qué me falta?</button>
                    </form>
                    <p id="ayuda-numero" class="sr-only">
                        Escribe 2 cifras del 01 al <?= $maxBolaGame ?> (por ejemplo 03 o 34) y se comprobará automáticamente en <?= $isMultiPlay ? 'todos tus cartones' : 'tu cartón' ?>.
                    </p>
                </section>

                <!-- Bombo automático opcional integrado para cantar números mientras juegas -->
                <details class="config-panel bombo-inline-panel" id="bombo-inline-details">
                    <summary>Bombo automático (cantar números mientras juegas)</summary>
                    <div id="bombo-app" data-bombo-fixed-max="<?= $maxBolaGame ?>" class="bombo-inline-body">
                        <div class="bombo-settings-row">
                            <div class="bombo-inline-ball-wrap">
                                <span id="bombo-current-ball" class="bombo-current-ball bombo-ball-sm" aria-hidden="true">—</span>
                                <div>
                                    <p id="bombo-state-text" class="bombo-state-text" style="font-size:0.98rem;">Listo (<?= $maxBolaGame ?> bolas).</p>
                                    <p id="bombo-counter" class="bombo-counter" style="font-size:0.9rem;">Cantados: 0 de <?= $maxBolaGame ?> · Quedan: <?= $maxBolaGame ?></p>
                                </div>
                            </div>
                        </div>

                        <div class="bombo-actions-row">
                            <button type="button" id="btn-bombo-start" class="btn btn-primary">Empezar a cantar</button>
                            <button type="button" id="btn-bombo-stop" class="btn btn-danger" disabled>Parar y reiniciar bombo</button>
                            <button
                                type="button"
                                id="btn-bombo-toggle-called"
                                class="btn btn-secondary"
                                aria-expanded="false"
                                aria-controls="bombo-called-panel"
                            >
                                Ver números cantados (0)
                            </button>
                        </div>

                        <div class="bombo-automark-row">
                            <label class="sound-toggle">
                                <input type="checkbox" id="bombo-auto-mark">
                                <span>Jugar solo (marcar los números automáticamente al cantarlos)</span>
                            </label>
                        </div>

                        <section id="bombo-called-panel" class="bombo-called-panel" aria-labelledby="titulo-revisar-cantados" hidden>
                            <h3 id="titulo-revisar-cantados" class="sr-only">Números cantados del bombo</h3>
                            <div class="bombo-review-block">
                                <h4>Ordenados de menor a mayor</h4>
                                <p id="bombo-sorted-list" class="bombo-list-text">Todavía no se ha cantado ningún número.</p>
                            </div>
                            <div class="bombo-review-block">
                                <h4>Por orden de salida (del último al primero)</h4>
                                <p id="bombo-recent-list" class="bombo-list-text">Todavía no se ha cantado ningún número.</p>
                            </div>
                            <div class="bombo-review-block">
                                <h4>Tablero completo</h4>
                                <div id="bombo-board" class="bombo-board" aria-hidden="true"></div>
                            </div>
                        </section>
                    </div>
                </details>

                <!-- Estado visual del último número o de «¿Qué me falta?» -->
                <div id="status-banner" class="status-banner">
                    <?= htmlspecialchars($gameLabel, ENT_QUOTES, 'UTF-8') ?> (<?= $maxBolaGame ?> bolas) listo<?= $isMultiPlay ? 's' : '' ?>. Escribe 2 cifras del 01 al <?= $maxBolaGame ?>.
                </div>

                <!-- Cartones en juego (1 a 4) -->
                <div class="play-cards-stack">
                    <?php foreach ($selectedCartones as $cardIdx => $sc): ?>
                        <?php
                            $badgeSc = format_carton_badge($sc);
                            $totalNumsSc = count($sc['numeros']);
                            $is80Sc = ($sc['tipo'] === '80' && (int)$sc['cols'] === 4);
                        ?>
                        <section
                            class="card-wrapper tema-<?= htmlspecialchars($sc['tema'], ENT_QUOTES, 'UTF-8') ?><?= $is80Sc ? ' card-80' : '' ?>"
                            data-play-card-index="<?= $cardIdx ?>"
                            data-carton-id="<?= $sc['id'] ?>"
                            data-carton-badge="<?= htmlspecialchars($badgeSc, ENT_QUOTES, 'UTF-8') ?>"
                            data-carton-tema="<?= htmlspecialchars($sc['tema'], ENT_QUOTES, 'UTF-8') ?>"
                            data-tipo="<?= htmlspecialchars((string)$sc['tipo'], ENT_QUOTES, 'UTF-8') ?>"
                            data-max-bola="<?= (int)$sc['max_bola'] ?>"
                            data-rows="<?= (int)$sc['rows'] ?>"
                            data-cols="<?= (int)$sc['cols'] ?>"
                            data-col-headers="<?= htmlspecialchars(json_encode($sc['col_headers'], JSON_UNESCAPED_UNICODE), ENT_QUOTES, 'UTF-8') ?>"
                            aria-label="Cartón de bingo número <?= $sc['id'] ?>, <?= (int)$sc['max_bola'] ?> bolas"
                        >
                            <table class="bingo-table<?= $is80Sc ? ' bingo-table-80' : '' ?>">
                                <caption>
                                    Cartón <?= $sc['id'] ?> (<?= htmlspecialchars($badgeSc, ENT_QUOTES, 'UTF-8') ?> — <?= $totalNumsSc ?> números)
                                </caption>
                                <thead>
                                    <tr>
                                        <th scope="col"><span class="sr-only">Fila</span></th>
                                        <?php foreach ($sc['col_headers'] as $colIdx => $colHeader): ?>
                                            <th scope="col" class="<?= $is80Sc ? 'col80-head-' . $colIdx : '' ?>">
                                                <?= htmlspecialchars($colHeader, ENT_QUOTES, 'UTF-8') ?>
                                            </th>
                                        <?php endforeach; ?>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php foreach ($sc['filas'] as $rowIndex => $fila): ?>
                                        <tr data-card-row="<?= $cardIdx ?>-<?= $rowIndex ?>">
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
                                                            data-card-index="<?= $cardIdx ?>"
                                                            data-carton-id="<?= $sc['id'] ?>"
                                                            data-num="<?= $valor ?>"
                                                            data-row="<?= $rowIndex ?>"
                                                            data-col="<?= $colIndex ?>"
                                                            aria-pressed="false"
                                                            aria-label="Cartón <?= $sc['id'] ?>, número <?= $valor ?>, fila <?= $rowIndex + 1 ?>, sin marcar"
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

                            <div class="card-share-bar">
                                <button type="button" class="btn btn-primary btn-card-big" data-card-action="big" data-card-index="<?= $cardIdx ?>">
                                    Mostrar cartón <?= $sc['id'] ?> en grande
                                </button>
                                <button type="button" class="btn btn-secondary btn-card-copy" data-card-action="copy" data-card-index="<?= $cardIdx ?>">
                                    Copiar imagen
                                </button>
                                <button type="button" class="btn btn-secondary btn-card-dl" data-card-action="download" data-card-index="<?= $cardIdx ?>">
                                    Descargar imagen
                                </button>
                            </div>
                        </section>
                    <?php endforeach; ?>
                </div>

                <!-- Estadísticas e historial -->
                <section class="stats-grid" aria-label="Resumen de la partida">
                    <div class="stat-card">
                        <h3>Números marcados</h3>
                        <p id="stat-marked" class="stat-value">0 de <?= $totalNumsAll ?></p>
                    </div>
                    <div class="stat-card">
                        <h3>A línea / A bingo</h3>
                        <p id="stat-remaining" class="stat-value">—</p>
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
            </div>
        <?php endif; ?>
    </main>

    <footer class="site-footer">
        Bingo para todos · <?= $totalCartones ?> cartones (90 y 80 bolas)
    </footer>

    <!-- Diálogo accesible de Ayuda -->
    <dialog id="help-dialog" class="app-dialog" aria-labelledby="help-dialog-title">
        <div class="dialog-header">
            <h2 id="help-dialog-title">Ayuda de Bingo para todos</h2>
            <button type="button" id="btn-close-help" class="btn btn-secondary">Cerrar</button>
        </div>
        <div class="dialog-body">
            <h3>1. Elegir o gestionar cartones (hasta 4 a la vez, 90 y 80 bolas)</h3>
            <p>
                En la pantalla principal puedes elegir <strong>de 1 a 4 cartones a la vez</strong> mediante los
                desplegables y pulsar <strong>Comenzar a jugar</strong>, o pulsar <strong>Ver lista de cartones</strong>
                para desplegar la galería con sus imágenes (el lector de pantalla leerá además todos los números de cada
                cartón por filas) y marcar hasta 4 cartones con sus casillas. Cuando haya más de un tipo de cartón
                registrado, aparecerá un filtro por modalidad guardado en tu navegador. En la parte inferior, bajo
                <strong>Herramientas y ayuda</strong>, tienes <strong>Herramientas</strong> para crear cartones aleatorios
                de <strong>90 bolas</strong> (3×9) o <strong>80 bolas</strong> (4×4), añadir cartones manualmente (90 bolas
                3×5, 80 bolas 4×4 o 4×5), editar/eliminar cartones, configurar el bombo, sonido, accesibilidad y la clave
                API de Gemini.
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
                Durante la partida solo aparece lo imprescindible: escribe cada número cantado con <strong>2 cifras</strong>
                (del <strong>01 al 90</strong> o del <strong>01 al 80</strong> según el cartón, por ejemplo <em>03</em> o
                <em>34</em>) y se comprobará automáticamente sin pulsar ningún botón. Si lo tienes, se marcará en verde,
                sonará un aviso y se anunciará <strong>«Sí»</strong> (interrumpiendo al lector) junto con los números que
                faltan para la fila más cercana a línea y para bingo. Cuando falte <strong>1 número para línea</strong> o
                <strong>2 (o 1) para bingo</strong>, anunciará directamente los números exactos (por ejemplo,
                <em>«45 y 66 para bingo»</em>). Si no lo tienes, anunciará <strong>«No»</strong>.
            </p>

            <h3>4. Línea, Bingo y «¿Qué me falta?»</h3>
            <p>
                La línea se canta una única vez al completar tu primera fila (5 números en 90 bolas o 4 números en 80 bolas).
                Al completar todos los números del cartón se canta <strong>Bingo</strong>. Con <strong>¿Qué me falta?</strong>
                sabrás cuántos y qué números faltan para la fila más cercana a línea (o filas empatadas) y para bingo; el
                texto desaparece de pantalla a los 10 segundos. También dispones de <strong>Deshacer último</strong>.
            </p>

            <h3>5. Enseñar o compartir el cartón para comprobar Línea o Bingo</h3>
            <p>
                Al cantar línea o bingo aparece el botón <strong>Mostrar cartón en grande para comprobar</strong>
                (también disponible abajo en <strong>Mostrar o compartir cartón</strong>). Abre el cartón a pantalla
                completa con máximo contraste y la lista de números marcados para que cualquier persona pueda revisarlo
                con claridad en tu móvil. También puedes usar <strong>Copiar cartón como imagen</strong> o
                <strong>Descargar imagen</strong>.
            </p>

            <h3>6. Cantar números automáticamente (Bombo), jugar solo y caché de audios</h3>
            <p>
                Puedes usar el <strong>Bombo</strong> tanto en la pantalla principal (pulsando <strong>Abrir bombo</strong>)
                como <strong>dentro de tu partida</strong> (abriendo <strong>Bombo automático</strong> encima del cartón).
                Dentro de una partida puedes activar <strong>Jugar solo (marcar los números automáticamente al
                cantarlos)</strong> para que cada bola cantada se compruebe y marque sola en tus cartones: al hacer
                <strong>Línea</strong> el bombo se pausa y pregunta si deseas continuar o quedarte en pausa para
                comprobarla, y al hacer <strong>Bingo</strong> se detiene automáticamente. El <strong>tipo de bombo</strong> (90 u 80 bolas) y la <strong>pausa entre números</strong>
                (desde 0,5 segundos muy rápido hasta 10 segundos) se configuran en <strong>Herramientas → Opciones del
                bombo</strong>. Los 90 audios se cargan en segundo plano y se guardan en caché; puedes borrarlos en
                <strong>Herramientas → Borrar caché de audios</strong>.
            </p>

            <h3>7. Clave API de Gemini (preparación para fotos)</h3>
            <p>
                En <strong>Herramientas → Clave API de Gemini (para importación por foto)</strong> puedes guardar tu
                clave personal en el almacenamiento local de tu navegador (incluye enlace directo a Google AI Studio)
                para la futura importación de cartones desde fotos.
            </p>

            <h3>8. Terminar la partida y volver al inicio</h3>
            <p>
                Para reiniciar la partida y volver a elegir otro cartón, pulsa el enlace principal
                <strong>¡Bingo para todos!</strong> arriba del todo y confirma el aviso.
            </p>

            <p class="help-author">Realizado por <strong>José Manuel Fernández Cortés</strong>.</p>
        </div>
    </dialog>

    <?php if (!empty($selectedCartones)): ?>
        <!-- Vista en grande a pantalla completa para que otras personas comprueben el cartón en el móvil -->
        <dialog id="big-card-dialog" class="app-dialog big-card-dialog" aria-labelledby="big-card-title">
            <div class="dialog-header">
                <h2 id="big-card-title">Vista del cartón para comprobar</h2>
                <button type="button" id="btn-close-big" class="btn btn-secondary">Cerrar vista grande</button>
            </div>
            <div class="big-card-body">
                <div id="big-card-status" class="big-card-status"></div>
                <div id="big-card-img-wrap" class="big-card-img-wrap">
                    <img id="big-card-img" class="big-card-img" alt="Cartón ampliado con números marcados">
                </div>
                <div id="big-card-numbers" class="big-card-numbers"></div>
            </div>
        </dialog>
    <?php endif; ?>
</body>
</html>
