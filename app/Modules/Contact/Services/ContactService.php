<?php

namespace App\Modules\Contact\Services;

use App\Modules\Contact\Models\Contact;
use Illuminate\Support\Collection;

class ContactService
{
    public function getAll(): Collection
    {
        return Contact::where('user_id', auth()->id())
            ->with(['lendings', 'debts'])
            ->orderBy('name')
            ->get();
    }

    public function getSelectList(): Collection
    {
        return Contact::where('user_id', auth()->id())
            ->orderBy('name')
            ->get(['id', 'name', 'phone', 'relationship']);
    }

    public function create(array $data): Contact
    {
        $ownerId = $data['user_id'] ?? auth()->id();
        abort_unless($ownerId, 401);
        unset($data['user_id']);

        $contact = Contact::create($data);
        $contact->user_id = $contact->user_id ?: $ownerId;
        $contact->save();

        return $contact->fresh(['lendings', 'debts']);
    }

    public function update(Contact $contact, array $data): Contact
    {
        $contact->update($data);

        return $contact->fresh(['lendings', 'debts']);
    }

    public function delete(Contact $contact): bool
    {
        return (bool) $contact->delete();
    }

    /**
     * Find an existing contact by exact (case-insensitive) name or create one.
     * Used when creating a Lending or Debt with a typed name.
     */
    public function findOrCreateByName(string $userId, string $name, ?string $phone = null): Contact
    {
        $trimmed = trim($name);

        $existing = Contact::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->whereNull('deleted_at')
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($trimmed)])
            ->first();

        if ($existing) {
            if ($phone && ! $existing->phone) {
                $existing->update(['phone' => $phone]);
            }

            return $existing;
        }

        $contact = new Contact([
            'name' => $trimmed,
            'phone' => $phone,
        ]);
        $contact->user_id = $userId;
        $contact->save();

        return $contact;
    }

    public function getSummary(): array
    {
        $contacts = $this->getAll();

        $totalTheyOweYou = (float) $contacts->sum('they_owe_you');
        $totalYouOweThem = (float) $contacts->sum('you_owe_them');

        return [
            'total_contacts' => $contacts->count(),
            'total_they_owe_you' => round($totalTheyOweYou, 2),
            'total_you_owe_them' => round($totalYouOweThem, 2),
            'net_position' => round($totalTheyOweYou - $totalYouOweThem, 2),
        ];
    }
}
