<?php
// Статус заказа после возврата с платёжной страницы банка: /api/status.php?orderId=...

define('GRISHA_API', true);
require __DIR__ . '/lib.php';

$config = alfa_config();
if (!$config) {
    respond(503, array('error' => 'Оплата картой временно недоступна.'));
}

$orderId = isset($_GET['orderId']) ? (string) $_GET['orderId'] : '';
if (!preg_match('/^[0-9a-fA-F-]{10,64}$/', $orderId)) {
    respond(400, array('error' => 'Неверный номер заказа.'));
}

$res = alfa_call($config, 'getOrderStatusExtended.do', array('orderId' => $orderId, 'language' => 'ru'));
if (!$res || !isset($res['orderStatus'])) {
    respond(502, array('error' => 'Не удалось получить статус.'));
}

$status = (int) $res['orderStatus'];
respond(200, array(
    'paid' => $status === 1 || $status === 2,
    'orderNumber' => isset($res['orderNumber']) ? $res['orderNumber'] : '',
    'amount' => isset($res['amount']) ? (int) $res['amount'] : 0,
));
