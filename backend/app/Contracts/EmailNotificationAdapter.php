<?php

namespace App\Contracts;

interface EmailNotificationAdapter
{
    public function send(string $to, string $subject, string $body, array $context = []): bool;
}
