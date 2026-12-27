<?php

namespace App\Contracts;

interface SmsNotificationAdapter
{
    public function send(string $to, string $message, array $context = []): bool;
}
