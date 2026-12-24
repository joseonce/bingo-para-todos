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
$isRedTheme = ($carton['tema'] === 'rojo-azul');
$borderColor = $isRedTheme ? '#991b1b' : '#1e3a8a';
$emptyColor = $isRedTheme ? '#1e3a8a' : '#991b1b';

$width = 450;
$height = 195;
$pad = 12;
$headerH = 26;
$gridX = $pad;
$gridY = $pad + $headerH;
$cellW = ($width - $pad * 2) / 9;
$cellH = ($height - $gridY - $pad) / 3;

header('Content-Type: image/svg+xml; charset=UTF-8');
header('Cache-Control: no-cache, must-revalidate');

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 <?= $width ?> <?= $height ?>" width="<?= $width ?>" height="<?= $height ?>" role="img" aria-label="Cartón <?= $carton['id'] ?>">
    <rect x="0" y="0" width="<?= $width ?>" height="<?= $height ?>" rx="10" fill="#ffffff" />
    <rect x="4" y="4" width="<?= $width - 8 ?>" height="<?= $height - 8 ?>" rx="8" fill="none" stroke="<?= $borderColor ?>" stroke-width="6" />

    <text x="<?= $pad + 2 ?>" y="<?= $pad + 17 ?>" font-family="system-ui, -apple-system, Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="#111827">
        Cartón <?= $carton['id'] ?>
    </text>
    <text x="<?= $width - $pad - 2 ?>" y="<?= $pad + 17 ?>" text-anchor="end" font-family="system-ui, -apple-system, Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="<?= $borderColor ?>">
        ¡Bingo!
    </text>

<?php
for ($r = 0; $r < 3; $r++) {
    for ($c = 0; $c < 9; $c++) {
        $x = $gridX + $c * $cellW;
        $y = $gridY + $r * $cellH;
        $val = $carton['filas'][$r][$c];
        $cx = $x + $cellW / 2;
        $cy = $y + $cellH / 2 + 1;

        if ($val === null) {
            echo '    <rect x="' . round($x, 2) . '" y="' . round($y, 2) . '" width="' . round($cellW, 2) . '" height="' . round($cellH, 2) . '" fill="' . $emptyColor . '" stroke="#475569" stroke-width="1.5" />' . "\n";
            echo '    <text x="' . round($cx, 2) . '" y="' . round($cy, 2) . '" text-anchor="middle" dominant-baseline="central" font-family="system-ui, Arial, sans-serif" font-size="22" fill="#fde047">★</text>' . "\n";
        } else {
            echo '    <rect x="' . round($x, 2) . '" y="' . round($y, 2) . '" width="' . round($cellW, 2) . '" height="' . round($cellH, 2) . '" fill="#ffffff" stroke="#475569" stroke-width="1.5" />' . "\n";
            echo '    <text x="' . round($cx, 2) . '" y="' . round($cy, 2) . '" text-anchor="middle" dominant-baseline="central" font-family="system-ui, -apple-system, Segoe UI, Arial, sans-serif" font-size="21" font-weight="900" fill="#111827">' . $val . '</text>' . "\n";
        }
    }
}
?>
</svg>
