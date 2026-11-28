<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Contact\Models\Contact;
use App\Modules\Debt\Models\Debt;
use App\Modules\Lending\Models\Lending;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ContactTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Account $account;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Main Wallet',
            'type' => 'wallet',
            'balance' => 20000,
            'initial_balance' => 20000,
        ]);
    }

    public function test_user_can_view_contacts_index_and_crud(): void
    {
        $this->actingAs($this->user)->post(route('contacts.store'), [
            'name' => 'Rahim',
            'phone' => '01711111111',
            'relationship' => 'Friend',
        ])->assertRedirect();

        $contact = Contact::where('user_id', $this->user->id)->where('name', 'Rahim')->firstOrFail();

        $this->actingAs($this->user)->get(route('contacts.index'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Contacts/Index')
                ->has('contacts', 1)
            );

        $this->actingAs($this->user)->put(route('contacts.update', $contact->id), [
            'name' => 'Rahim Bhai',
            'relationship' => 'Colleague',
        ])->assertRedirect();

        $this->assertEquals('Rahim Bhai', $contact->fresh()->name);

        $this->actingAs($this->user)->delete(route('contacts.destroy', $contact->id))
            ->assertRedirect();

        $this->assertSoftDeleted('contacts', ['id' => $contact->id]);
    }

    public function test_same_contact_tracks_both_loans_given_and_taken_with_net_balance(): void
    {
        // Lend 2000 to Rahim (auto-creates contact "Rahim")
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Rahim',
            'principal_amount' => 2000,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
        ])->assertRedirect();

        // Borrow 500 from Rahim (auto-links to same contact "Rahim"!)
        $this->actingAs($this->user)->post(route('debts.store'), [
            'name' => 'Quick Cash from Rahim',
            'type' => 'personal_loan',
            'lender_name' => 'Rahim',
            'total_amount' => 500,
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $this->assertEquals(1, Contact::where('user_id', $this->user->id)->count());

        $contact = Contact::where('user_id', $this->user->id)->with(['lendings', 'debts'])->firstOrFail();
        $this->assertEquals(2000.0, $contact->they_owe_you);
        $this->assertEquals(500.0, $contact->you_owe_them);
        $this->assertEquals(1500.0, $contact->net_balance);

        // Verify both records point to this contact
        $this->assertEquals($contact->id, Lending::where('user_id', $this->user->id)->first()->contact_id);
        $this->assertEquals($contact->id, Debt::where('user_id', $this->user->id)->first()->contact_id);
    }

    public function test_api_contacts_endpoints(): void
    {
        Sanctum::actingAs($this->user);

        $res = $this->postJson('/api/v1/contacts', [
            'name' => 'Karim',
            'relationship' => 'Family',
        ]);

        $res->assertStatus(201)->assertJsonPath('data.name', 'Karim');

        $this->getJson('/api/v1/contacts')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data.contacts');
    }
}
