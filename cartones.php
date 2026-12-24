<?php
declare(strict_types=1);

/**
 * Gestión completa de cartones de bingo (90 bolas).
 * Los 12 cartones iniciales se cargan por defecto y cualquier creación, edición
 * o eliminación se persiste en cartones_data.json.
 */

const BINGO_COLUMN_HEADERS = [
    '1-9',
    '10-19',
    '20-29',
    '30-39',
    '40-49',
    '50-59',
    '60-69',
    '70-79',
    '80-90',
];

const CARTONES_DATA_FILE = __DIR__ . '/cartones_data.json';
const LEGACY_CUSTOM_FILE = __DIR__ . '/cartones_custom.json';

function get_bingo_column(int $numero): int
{
    if ($numero >= 80) {
        return 8;
    }
    return intdiv($numero, 10);
}

/**
 * Convierte 3 filas de 5 números en matriz 3x9 con null en las casillas vacías.
 *
 * @param array<int, array<int, int>> $filasNumeros
 * @return array<int, array<int, ?int>>
 */
function build_card_grid(array $filasNumeros): array
{
    $grid = [];
    foreach ($filasNumeros as $fila) {
        $row = array_fill(0, 9, null);
        foreach ($fila as $num) {
            $col = get_bingo_column((int)$num);
            $row[$col] = (int)$num;
        }
        $grid[] = $row;
    }
    return $grid;
}

/**
 * Devuelve los 12 cartones base originales.
 *
 * @return array<int, array{tira: int, tema: string, origen: string, filas: array<int, array<int, int>>}>
 */
function get_base_cartones_raw(): array
{
    return [
        // Tira 1 (bingo1.jpeg)
        1 => [
            'tira' => 1,
            'tema' => 'rojo-azul',
            'origen' => 'Original',
            'filas' => [
                [33, 46, 62, 78, 80],
                [3, 11, 22, 58, 68],
                [15, 25, 37, 79, 88],
            ],
        ],
        2 => [
            'tira' => 1,
            'tema' => 'rojo-azul',
            'origen' => 'Original',
            'filas' => [
                [34, 40, 56, 63, 77],
                [4, 10, 21, 59, 83],
                [7, 12, 26, 39, 65],
            ],
        ],
        3 => [
            'tira' => 1,
            'tema' => 'rojo-azul',
            'origen' => 'Original',
            'filas' => [
                [35, 41, 54, 72, 82],
                [2, 13, 28, 48, 73],
                [5, 17, 38, 55, 87],
            ],
        ],
        4 => [
            'tira' => 1,
            'tema' => 'rojo-azul',
            'origen' => 'Original',
            'filas' => [
                [36, 44, 67, 70, 85],
                [8, 14, 23, 49, 89],
                [18, 29, 52, 69, 75],
            ],
        ],

        // Tira 2 (bingo2.jpeg)
        5 => [
            'tira' => 2,
            'tema' => 'azul-rojo',
            'origen' => 'Original',
            'filas' => [
                [1, 23, 44, 61, 80],
                [16, 36, 58, 68, 84],
                [28, 49, 59, 71, 89],
            ],
        ],
        6 => [
            'tira' => 2,
            'tema' => 'azul-rojo',
            'origen' => 'Original',
            'filas' => [
                [2, 24, 31, 51, 70],
                [13, 39, 46, 67, 73],
                [7, 19, 48, 56, 87],
            ],
        ],
        7 => [
            'tira' => 2,
            'tema' => 'azul-rojo',
            'origen' => 'Original',
            'filas' => [
                [3, 20, 33, 77, 83],
                [10, 38, 41, 65, 79],
                [18, 29, 45, 50, 86],
            ],
        ],
        8 => [
            'tira' => 2,
            'tema' => 'azul-rojo',
            'origen' => 'Original',
            'filas' => [
                [4, 14, 32, 60, 82],
                [17, 27, 40, 53, 74],
                [8, 37, 66, 78, 85],
            ],
        ],

        // Tira 3 (bingo3.jpeg)
        9 => [
            'tira' => 3,
            'tema' => 'azul-rojo',
            'origen' => 'Original',
            'filas' => [
                [10, 31, 54, 63, 82],
                [3, 19, 40, 67, 74],
                [28, 45, 55, 75, 90],
            ],
        ],
        10 => [
            'tira' => 3,
            'tema' => 'azul-rojo',
            'origen' => 'Original',
            'filas' => [
                [20, 33, 56, 65, 85],
                [4, 12, 38, 68, 71],
                [9, 26, 47, 59, 88],
            ],
        ],
        11 => [
            'tira' => 3,
            'tema' => 'azul-rojo',
            'origen' => 'Original',
            'filas' => [
                [21, 30, 50, 73, 84],
                [5, 11, 34, 42, 61],
                [18, 37, 43, 62, 89],
            ],
        ],
        12 => [
            'tira' => 3,
            'tema' => 'azul-rojo',
            'origen' => 'Original',
            'filas' => [
                [22, 36, 52, 76, 80],
                [2, 13, 41, 60, 77],
                [7, 17, 27, 46, 81],
            ],
        ],
    ];
}

/**
 * Carga todos los cartones en formato raw desde cartones_data.json.
 * Si todavía no existe cartones_data.json, parte de los 12 base (+ legacy si existe).
 *
 * @return array<int, array{tira: int, tema: string, origen: string, filas: array<int, array<int, int>>}>
 */
function load_all_cartones_raw(): array
{
    if (is_file(CARTONES_DATA_FILE)) {
        $content = @file_get_contents(CARTONES_DATA_FILE);
        if ($content !== false && trim($content) !== '') {
            $decoded = json_decode($content, true);
            if (is_array($decoded)) {
                $result = [];
                foreach ($decoded as $idStr => $item) {
                    $id = (int)$idStr;
                    if ($id < 1 || !is_array($item) || !isset($item['filas']) || !is_array($item['filas'])) {
                        continue;
                    }
                    $result[$id] = [
                        'tira' => isset($item['tira']) ? (int)$item['tira'] : 0,
                        'tema' => (isset($item['tema']) && $item['tema'] === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo',
                        'origen' => isset($item['origen']) ? (string)$item['origen'] : 'Personalizado',
                        'filas' => $item['filas'],
                    ];
                }
                ksort($result);
                return $result;
            }
        }
    }

    $rawAll = get_base_cartones_raw();

    if (is_file(LEGACY_CUSTOM_FILE)) {
        $legacy = @file_get_contents(LEGACY_CUSTOM_FILE);
        if ($legacy !== false && trim($legacy) !== '') {
            $decoded = json_decode($legacy, true);
            if (is_array($decoded)) {
                foreach ($decoded as $idStr => $item) {
                    $id = (int)$idStr;
                    if ($id > 12 && is_array($item) && isset($item['filas']) && is_array($item['filas'])) {
                        $rawAll[$id] = [
                            'tira' => isset($item['tira']) ? (int)$item['tira'] : 0,
                            'tema' => (isset($item['tema']) && $item['tema'] === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo',
                            'origen' => isset($item['origen']) ? (string)$item['origen'] : 'Personalizado',
                            'filas' => $item['filas'],
                        ];
                    }
                }
            }
        }
    }

    ksort($rawAll);
    return $rawAll;
}

/**
 * Persiste el catálogo completo de cartones en cartones_data.json.
 *
 * @param array<int, array{tira: int, tema: string, origen: string, filas: array<int, array<int, int>>}> $rawAll
 * @return array{0: bool, 1: string}
 */
function persist_all_cartones_raw(array $rawAll): array
{
    ksort($rawAll);
    $json = json_encode($rawAll, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    if ($json === false) {
        return [false, 'No se pudo codificar el catálogo de cartones en JSON.'];
    }
    $written = @file_put_contents(CARTONES_DATA_FILE, $json, LOCK_EX);
    if ($written === false) {
        return [false, 'No se pudo guardar el archivo de cartones en el servidor (revisa permisos de escritura).'];
    }
    return [true, ''];
}

/**
 * Devuelve todos los cartones con su cuadrícula 3x9 y lista de números.
 *
 * @return array<int, array{id: int, tira: int, tema: string, origen: string, filas_raw: array<int, array<int, int>>, filas: array<int, array<int, ?int>>, numeros: array<int, int>}>
 */
function get_all_cartones(): array
{
    $rawAll = load_all_cartones_raw();
    $cartones = [];

    foreach ($rawAll as $id => $data) {
        $numeros = array_merge(...$data['filas']);
        $numeros = array_map('intval', $numeros);
        sort($numeros);
        $cartones[$id] = [
            'id' => $id,
            'tira' => $data['tira'],
            'tema' => $data['tema'],
            'origen' => $data['origen'],
            'filas_raw' => $data['filas'],
            'filas' => build_card_grid($data['filas']),
            'numeros' => $numeros,
        ];
    }

    return $cartones;
}

/**
 * Devuelve el siguiente ID disponible para un nuevo cartón.
 */
function get_next_carton_id(): int
{
    $all = load_all_cartones_raw();
    if (empty($all)) {
        return 1;
    }
    return max(array_keys($all)) + 1;
}

/**
 * Valida 3 filas de 5 números para un cartón de bingo de 90 bolas.
 *
 * @param array<int, array<int, int>> $filas
 * @return array{0: bool, 1: mixed}
 */
function validate_carton_filas(array $filas): array
{
    if (count($filas) !== 3) {
        return [false, 'El cartón debe tener exactamente 3 filas.'];
    }

    $seenAll = [];
    $cleanFilas = [];

    foreach ($filas as $rIdx => $fila) {
        $rowNum = $rIdx + 1;
        if (!is_array($fila) || count($fila) !== 5) {
            return [false, "La fila {$rowNum} debe tener exactamente 5 números."];
        }
        $seenCols = [];
        $cleanRow = [];
        foreach ($fila as $val) {
            $n = (int)$val;
            if ($n < 1 || $n > 90) {
                return [false, "El número {$n} de la fila {$rowNum} no está entre 1 y 90."];
            }
            if (isset($seenAll[$n])) {
                return [false, "El número {$n} está repetido en el cartón."];
            }
            $col = get_bingo_column($n);
            if (isset($seenCols[$col])) {
                $rango = BINGO_COLUMN_HEADERS[$col];
                return [false, "En la fila {$rowNum} hay dos números en la misma columna ({$rango})."];
            }
            $seenCols[$col] = true;
            $seenAll[$n] = true;
            $cleanRow[] = $n;
        }
        sort($cleanRow);
        $cleanFilas[] = $cleanRow;
    }

    return [true, $cleanFilas];
}

/**
 * Parsea una cadena de texto de una fila (separada por comas, espacios o puntos y comas).
 *
 * @return array<int, int>
 */
function parse_fila_input(string $texto): array
{
    $parts = preg_split('/[\s,;]+/', trim($texto), -1, PREG_SPLIT_NO_EMPTY);
    if (!is_array($parts)) {
        return [];
    }
    $nums = [];
    foreach ($parts as $part) {
        if (!ctype_digit($part)) {
            return [];
        }
        $nums[] = (int)$part;
    }
    return $nums;
}

/**
 * Genera 3 filas válidas para un cartón aleatorio de bingo español de 90 bolas.
 *
 * @return array<int, array<int, int>>
 */
function generate_random_carton_filas(): array
{
    $colCounts = array_fill(0, 9, 1);
    $remaining = 6;
    while ($remaining > 0) {
        $c = random_int(0, 8);
        if ($colCounts[$c] < 3) {
            $colCounts[$c]++;
            $remaining--;
        }
    }

    $mask = [
        array_fill(0, 9, false),
        array_fill(0, 9, false),
        array_fill(0, 9, false),
    ];

    $rowNeeds = [5, 5, 5];

    $colsOrder = range(0, 8);
    usort($colsOrder, static function (int $a, int $b) use ($colCounts): int {
        return $colCounts[$b] <=> $colCounts[$a];
    });

    foreach ($colsOrder as $col) {
        $count = $colCounts[$col];
        $rows = [0, 1, 2];
        shuffle($rows);
        usort($rows, static function (int $r1, int $r2) use ($rowNeeds): int {
            return $rowNeeds[$r2] <=> $rowNeeds[$r1];
        });
        for ($i = 0; $i < $count; $i++) {
            $r = $rows[$i];
            $mask[$r][$col] = true;
            $rowNeeds[$r]--;
        }
    }

    $grid = [
        array_fill(0, 9, null),
        array_fill(0, 9, null),
        array_fill(0, 9, null),
    ];

    for ($col = 0; $col < 9; $col++) {
        $min = $col === 0 ? 1 : $col * 10;
        $max = $col === 8 ? 90 : ($col * 10 + 9);
        $pool = range($min, $max);
        shuffle($pool);

        $chosen = array_slice($pool, 0, $colCounts[$col]);
        sort($chosen);

        $idx = 0;
        for ($r = 0; $r < 3; $r++) {
            if ($mask[$r][$col]) {
                $grid[$r][$col] = $chosen[$idx++];
            }
        }
    }

    $filas = [];
    for ($r = 0; $r < 3; $r++) {
        $rowNums = [];
        for ($c = 0; $c < 9; $c++) {
            if ($grid[$r][$c] !== null) {
                $rowNums[] = $grid[$r][$c];
            }
        }
        $filas[] = $rowNums;
    }

    return $filas;
}

/**
 * Guarda un nuevo cartón con el siguiente ID disponible.
 *
 * @param array<int, array<int, int>> $filas
 * @return array{0: bool, 1: int|string}
 */
function save_new_custom_carton(array $filas, string $origen, string $tema = 'azul-rojo'): array
{
    [$valid, $result] = validate_carton_filas($filas);
    if (!$valid) {
        return [false, (string)$result];
    }

    $rawAll = load_all_cartones_raw();
    $nextId = empty($rawAll) ? 1 : (max(array_keys($rawAll)) + 1);

    $rawAll[$nextId] = [
        'tira' => 0,
        'tema' => ($tema === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo',
        'origen' => $origen,
        'filas' => $result,
    ];

    [$ok, $err] = persist_all_cartones_raw($rawAll);
    if (!$ok) {
        return [false, $err];
    }
    return [true, $nextId];
}

/**
 * Actualiza un cartón existente por su ID.
 *
 * @param array<int, array<int, int>> $filas
 * @return array{0: bool, 1: string}
 */
function update_existing_carton(int $id, array $filas, string $tema): array
{
    $rawAll = load_all_cartones_raw();
    if (!isset($rawAll[$id])) {
        return [false, "El cartón {$id} no existe."];
    }

    [$valid, $result] = validate_carton_filas($filas);
    if (!$valid) {
        return [false, (string)$result];
    }

    $rawAll[$id]['filas'] = $result;
    $rawAll[$id]['tema'] = ($tema === 'rojo-azul') ? 'rojo-azul' : 'azul-rojo';
    if ($rawAll[$id]['origen'] === 'Original') {
        $rawAll[$id]['origen'] = 'Editado';
    }

    return persist_all_cartones_raw($rawAll);
}

/**
 * Elimina un cartón existente por su ID.
 *
 * @return array{0: bool, 1: string}
 */
function delete_existing_carton(int $id): array
{
    $rawAll = load_all_cartones_raw();
    if (!isset($rawAll[$id])) {
        return [false, "El cartón {$id} no existe."];
    }

    unset($rawAll[$id]);
    return persist_all_cartones_raw($rawAll);
}
