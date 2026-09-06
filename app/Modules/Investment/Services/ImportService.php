<?php

namespace App\Modules\Investment\Services;

class ImportService
{
    public function parseCdblSms(string $text): array
    {
        $out = [];
        foreach (preg_split('/[;\\n]+/', $text) as $part) {
            if (preg_match('/([A-Z][A-Z0-9]{2,})\s+([0-9.]+)\s+(Cr|Dr)/i', trim($part), $m)) {
                $out[] = ['symbol' => strtoupper($m[1]), 'qty' => (float) $m[2], 'side' => strtolower($m[3]) === 'cr' ? 'BUY' : 'SELL'];
            }
        }
        return $out;
    }

    public function rowReference(string $userId, array $row): string
    {
        return 'TR-' . substr(md5(implode('|', [
            $userId, $row['executed_at'] ?? '', strtoupper($row['symbol'] ?? ''),
            $row['qty'] ?? '', $row['price'] ?? '', strtoupper($row['side'] ?? ''),
        ])), 0, 24);
    }
}
