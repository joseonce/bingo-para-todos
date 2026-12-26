<?php
declare(strict_types=1);

require_once __DIR__ . '/cartones.php';

$id = isset($_GET['id']) ? filter_var($_GET['id'], FILTER_VALIDATE_INT) : false;
$cartones = get_all_cartones();

if ($id === false || !isset($cartones[$id])) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=UTF-8');
    echo 'Cartón no encontrado';
    exit;
}

$carton = $cartones[$id];
$rows = (int)$carton['rows'];
$cols = (int)$carton['cols'];
$tipo = (string)$carton['tipo'];
$is80 = ($tipo === '80' && $cols === 4);

$isRedTheme = ($carton['tema'] === 'rojo-azul');
$borderColor = $isRedTheme ? '#991b1b' : '#1e3a8a';
$emptyColor = $isRedTheme ? '#1e3a8a' : '#991b1b';

// Colores accesibles WCAG AA para las 4 columnas del bingo de 80 bolas
$col80HeadersBg = ['#991b1b', '#a16207', '#1e3a8a', '#334155'];

$width = 450;
$height = $is80 ? 245 : ($rows > 3 ? 235 : 195);
$pad = 12;
$headerH = 26;
$colHeadH = $is80 ? 22 : 0;
$gridX = $pad;
$gridY = $pad + $headerH + $colHeadH;
$cellW = ($width - $pad * 2) / max(1, $cols);
$cellH = ($height - $gridY - $pad) / max(1, $rows);
$fontSize = $cols <= 5 ? 24 : 21;

header('Content-Type: image/svg+xml; charset=UTF-8');
header('Cache-Control: no-cache, must-revalidate');

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 <?= $width ?> <?= $height ?>" width="<?= $width ?>" height="<?= $height ?>" role="img" aria-label="Cartón <?= $carton['id'] ?>">
    <rect x="0" y="0" width="<?= $width ?>" height="<?= $height ?>" rx="10" fill="#ffffff" />
    <rect x="4" y="4" width="<?= $width - 8 ?>" height="<?= $height - 8 ?>" rx="8" fill="none" stroke="<?= $borderColor ?>" stroke-width="6" />

    <text x="<?= $pad + 2 ?>" y="<?= $pad + 17 ?>" font-family="system-ui, -apple-system, Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="#111827">
        Cartón <?= $carton['id'] ?> (<?= $carton['max_bola'] ?> bolas)
    </text>
    <text x="<?= $width - $pad - 2 ?>" y="<?= $pad + 17 ?>" text-anchor="end" font-family="system-ui, -apple-system, Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="<?= $borderColor ?>">
        ¡Bingo!
    </text>

<?php
if ($is80) {
    foreach ($carton['col_headers'] as $c => $label) {
        $x = $gridX + $c * $cellW;
        $y = $pad + $headerH;
        $bg = $col80HeadersBg[$c % count($col80HeadersBg)];
        echo '    <rect x="' . round($x, 2) . '" y="' . round($y, 2) . '" width="' . round($cellW, 2) . '" height="' . $colHeadH . '" fill="' . $bg . '" stroke="#475569" stroke-width="1.5" />' . "\n";
        echo '    <text x="' . round($x + $cellW / 2, 2) . '" y="' . round($y + $colHeadH / 2 + 1, 2) . '" text-anchor="middle" dominant-baseline="central" font-family="system-ui, Arial, sans-serif" font-size="12" font-weight="800" fill="#ffffff">' . htmlspecialchars($label, ENT_QUOTES, 'UTF-8') . '</text>' . "\n";
    }
}

for ($r = 0; $r < $rows; $r++) {
    for ($c = 0; $c < $cols; $c++) {
        $x = $gridX + $c * $cellW;
        $y = $gridY + $r * $cellH;
        $val = $carton['filas'][$r][$c] ?? null;
        $cx = $x + $cellW / 2;
        $cy = $y + $cellH / 2 + 1;

        if ($val === null) {
            echo '    <rect x="' . round($x, 2) . '" y="' . round($y, 2) . '" width="' . round($cellW, 2) . '" height="' . round($cellH, 2) . '" fill="' . $emptyColor . '" stroke="#475569" stroke-width="1.5" />' . "\n";
            echo '    <text x="' . round($cx, 2) . '" y="' . round($cy, 2) . '" text-anchor="middle" dominant-baseline="central" font-family="system-ui, Arial, sans-serif" font-size="22" fill="#fde047">★</text>' . "\n";
        } else {
            echo '    <rect x="' . round($x, 2) . '" y="' . round($y, 2) . '" width="' . round($cellW, 2) . '" height="' . round($cellH, 2) . '" fill="#ffffff" stroke="#475569" stroke-width="1.5" />' . "\n";
            echo '    <text x="' . round($cx, 2) . '" y="' . round($cy, 2) . '" text-anchor="middle" dominant-baseline="central" font-family="system-ui, -apple-system, Segoe UI, Arial, sans-serif" font-size="' . $fontSize . '" font-weight="900" fill="#111827">' . $val . '</text>' . "\n";
        }
    }
}
?>
</svg>
