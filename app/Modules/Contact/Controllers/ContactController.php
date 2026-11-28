<?php

namespace App\Modules\Contact\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Contact\Models\Contact;
use App\Modules\Contact\Requests\StoreContactRequest;
use App\Modules\Contact\Requests\UpdateContactRequest;
use App\Modules\Contact\Services\ContactService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ContactController extends Controller
{
    public function __construct(
        private ContactService $contactService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Contacts/Index', [
            'contacts' => $this->contactService->getAll(),
            'summary' => $this->contactService->getSummary(),
            'accounts' => Account::where('user_id', auth()->id())
                ->active()
                ->select('id', 'name', 'type', 'balance')
                ->get(),
        ]);
    }

    public function store(StoreContactRequest $request): RedirectResponse
    {
        Gate::authorize('create', Contact::class);

        $this->contactService->create($request->validated());

        return redirect()->back()
            ->with('success', 'Person / lender added to your contact book.');
    }

    public function update(UpdateContactRequest $request, Contact $contact): RedirectResponse
    {
        Gate::authorize('update', $contact);

        $this->contactService->update($contact, $request->validated());

        return redirect()->back()
            ->with('success', 'Contact updated successfully.');
    }

    public function destroy(Contact $contact): RedirectResponse
    {
        Gate::authorize('delete', $contact);

        $this->contactService->delete($contact);

        return redirect()->back()
            ->with('success', 'Contact removed from your book.');
    }
}
