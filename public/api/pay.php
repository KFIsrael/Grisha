<?php
// Регистрирует заказ в платёжном шлюзе Альфа-Банка и отдаёт ссылку на платёжную страницу банка.
// Сумму считает сервер по каталогу api/catalog.json: цены из браузера не принимаются.

define('GRISHA_API', true);
require __DIR__ . '/lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, array('error' => 'Метод не поддерживается.'));
}

$config = alfa_config();
if (!$config) {
    respond(503, array('error' => 'Оплата картой временно недоступна.'));
}

$raw = file_get_contents('php://input', false, null, 0, 20000);
$in = json_decode($raw, true);
if (!is_array($in) || !isset($in['items']) || !is_array($in['items'])) {
    respond(400, array('error' => 'Не удалось прочитать заказ.'));
}

function clean($v, $max)
{
    $v = is_string($v) ? trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v)) : '';
    return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
}

$name = clean(isset($in['name']) ? $in['name'] : '', 80);
$phone = clean(isset($in['phone']) ? $in['phone'] : '', 30);
$email = clean(isset($in['email']) ? $in['email'] : '', 100);
$address = clean(isset($in['address']) ? $in['address'] : '', 200);
$comment = clean(isset($in['comment']) ? $in['comment'] : '', 300);
$deliveryNames = array('pickup' => 'Самовывоз', 'moscow' => 'Доставка по Москве', 'russia' => 'Доставка по России');
$delivery = isset($in['delivery']) && isset($deliveryNames[$in['delivery']]) ? $in['delivery'] : '';

if ($name === '' || !preg_match('/\d{10,}/', preg_replace('/\D/', '', $phone)) || !filter_var($email, FILTER_VALIDATE_EMAIL) || $delivery === '') {
    respond(400, array('error' => 'Проверьте имя, телефон, почту и способ получения.'));
}
if ($delivery !== 'pickup' && $address === '') {
    respond(400, array('error' => 'Укажите адрес доставки.'));
}

$catalog = json_decode((string) @file_get_contents(__DIR__ . '/catalog.json'), true);
if (!is_array($catalog)) {
    respond(503, array('error' => 'Оплата картой временно недоступна.'));
}

$lines = array();
$cartItems = array();
$total = 0;
$pos = 1;
foreach ($in['items'] as $item) {
    $slug = isset($item['slug']) ? (string) $item['slug'] : '';
    $size = isset($item['size']) ? (string) $item['size'] : '';
    $qty = isset($item['qty']) ? (int) $item['qty'] : 0;
    if (!isset($catalog[$slug]) || $qty < 1 || $qty > 5 || !in_array($size, $catalog[$slug]['sizes'], true)) {
        respond(400, array('error' => 'Товар в корзине больше не продаётся или изменился. Обновите корзину.'));
    }
    $p = $catalog[$slug];
    $price = (int) round($p['price'] * 100); // копейки
    $total += $price * $qty;
    $lines[] = $p['name'] . ', ' . $p['color'] . ', ' . $size . ' x' . $qty;
    $cartItems[] = array(
        'positionId' => (string) $pos++,
        'name' => clean($p['name'] . ', ' . $p['color'] . ', р. ' . $size, 100),
        'quantity' => array('value' => $qty, 'measure' => 'шт'),
        'itemAmount' => $price * $qty,
        'itemPrice' => $price,
        'itemCode' => clean($slug . '-' . $size, 100),
        'tax' => array('taxType' => isset($config['taxType']) ? (int) $config['taxType'] : 0),
        'itemAttributes' => array('attributes' => array(
            array('name' => 'paymentMethod', 'value' => '1'), // полная предоплата
            array('name' => 'paymentObject', 'value' => '1'), // товар
        )),
    );
}
if (count($lines) === 0 || count($lines) > 20 || $total <= 0) {
    respond(400, array('error' => 'Корзина пуста.'));
}

$orderNumber = 'G' . date('ymdHis') . strtoupper(bin2hex(random_bytes(2)));
$description = clean('Заказ ' . $orderNumber . ' (' . $deliveryNames[$delivery] . '): ' . implode('; ', $lines), 590);

$params = array(
    'orderNumber' => $orderNumber,
    'amount' => $total,
    'currency' => '643',
    'language' => 'ru',
    'returnUrl' => site_url() . '/order/',
    'failUrl' => site_url() . '/order/',
    'description' => $description,
    'sessionTimeoutSecs' => 1800,
    'jsonParams' => json_encode(array(
        'name' => $name,
        'phone' => $phone,
        'email' => $email,
        'delivery' => $deliveryNames[$delivery],
        'address' => $address,
        'comment' => $comment,
    ), JSON_UNESCAPED_UNICODE),
);

// Корзина для чека 54-ФЗ. Включается, только если чеки формирует банк (vars ALFA_FISCAL=1).
if (!empty($config['fiscal'])) {
    $params['orderBundle'] = json_encode(array(
        'customerDetails' => array('email' => $email, 'phone' => preg_replace('/\D/', '', $phone)),
        'cartItems' => array('items' => $cartItems),
    ), JSON_UNESCAPED_UNICODE);
}

$res = alfa_call($config, 'register.do', $params);
if (!$res || !empty($res['errorCode']) || empty($res['formUrl'])) {
    if ($res) {
        error_log('alfa register.do error ' . (isset($res['errorCode']) ? $res['errorCode'] : '') . ': ' . (isset($res['errorMessage']) ? $res['errorMessage'] : ''));
    }
    respond(502, array('error' => 'Банк не принял заказ.'));
}

$host = parse_url($res['formUrl'], PHP_URL_HOST);
if (parse_url($res['formUrl'], PHP_URL_SCHEME) !== 'https' || !$host) {
    respond(502, array('error' => 'Банк не принял заказ.'));
}

respond(200, array('formUrl' => $res['formUrl'], 'orderNumber' => $orderNumber));
