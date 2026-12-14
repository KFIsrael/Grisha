<?php
// Общий код оплаты картой через интернет-эквайринг Альфа-Банка (REST API платёжного шлюза).
// Логин и пароль API лежат в config.php. Его пишет GitHub Actions при деплое из секретов репозитория,
// в git его нет. Пишется совместимо с PHP 7.4.

if (!defined('GRISHA_API')) {
    http_response_code(404);
    exit;
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond($code, $data)
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function alfa_config()
{
    $file = __DIR__ . '/config.php';
    if (!is_file($file)) {
        return null;
    }
    $c = require $file;
    if (!is_array($c) || empty($c['userName']) || empty($c['password']) || empty($c['gateway'])) {
        return null;
    }
    return $c;
}

// POST на метод шлюза (register.do, getOrderStatusExtended.do). Возвращает массив ответа или null.
function alfa_call($config, $method, $params)
{
    $params['userName'] = $config['userName'];
    $params['password'] = $config['password'];
    $url = rtrim($config['gateway'], '/') . '/' . $method;

    $ch = curl_init($url);
    $opts = array(
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($params),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => array('Content-Type: application/x-www-form-urlencoded'),
    );
    // Сертификаты Минцифры (Russian Trusted Root CA) кладутся рядом при деплое.
    $ca = __DIR__ . '/certs/ca.pem';
    if (is_file($ca)) {
        $opts[CURLOPT_CAINFO] = $ca;
    }
    curl_setopt_array($ch, $opts);
    $body = curl_exec($ch);
    $err = curl_error($ch);
    curl_close($ch);

    if ($body === false) {
        error_log('alfa ' . $method . ' curl error: ' . $err);
        return null;
    }
    $data = json_decode($body, true);
    if (!is_array($data)) {
        error_log('alfa ' . $method . ' bad response');
        return null;
    }
    return $data;
}

function site_url()
{
    return 'https://grisha.shop';
}
