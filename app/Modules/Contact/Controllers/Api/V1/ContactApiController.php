<?php

namespace App\Modules\Contact\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Contact\Models\Contact;
use App\Modules\Contact\Requests\StoreContactRequest;
use App\Modules\Contact\Requests\UpdateContactRequest;
use App\Modules\Contact\Resources\V1\ContactResource;
use App\Modules\Contact\Services\ContactService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class ContactApiController extends BaseApiController
{
    public function __construct(
        private ContactService $contactService
    ) {}

    public function index(): JsonResponse
    {
        $contacts = $this->contactService->getAll();

        return $this->respondSuccess([
            'contacts' => ContactResource::collection($contacts),
            'summary' => $this->contactService->getSummary(),
        ]);
    }

    public function store(StoreContactRequest $request): JsonResponse
    {
        Gate::authorize('create', Contact::class);

        $contact = $this->contactService->create($request->validated());

        return $this->respondCreated(new ContactResource($contact), 'Contact created successfully.');
    }

    public function show(Contact $contact): JsonResponse
    {
        Gate::authorize('view', $contact);

        return $this->respondSuccess(new ContactResource($contact->load(['lendings', 'debts'])));
    }

    public function update(UpdateContactRequest $request, Contact $contact): JsonResponse
    {
        Gate::authorize('update', $contact);

        $updated = $this->contactService->update($contact, $request->validated());

        return $this->respondSuccess(new ContactResource($updated), 'Contact updated successfully.');
    }

    public function destroy(Contact $contact): JsonResponse
    {
        Gate::authorize('delete', $contact);

        $this->contactService->delete($contact);

        return $this->respondSuccess(null, 'Contact deleted successfully.');
    }
}
