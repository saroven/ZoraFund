import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Phone,
    Mail,
    Eye,
    ArrowUpRight,
    ArrowDownLeft,
} from 'lucide-react';
import { useState, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import DataView, { Column } from '@/Components/DataView';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusPill from '@/Components/StatusPill';
import LoansSubNav from '@/Components/LoansSubNav';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { useCurrency } from '@/hooks/useCurrency';

interface ContactLending {
    id: string;
    purpose: string | null;
    principal_amount: number;
    outstanding_balance: number;
    lent_on: string;
    status: string;
}

interface ContactDebt {
    id: string;
    name: string;
    type: string;
    total_amount: number;
    current_balance: number;
    status: string;
}

interface Contact {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    relationship: string | null;
    notes: string | null;
    they_owe_you: number;
    you_owe_them: number;
    net_balance: number;
    lendings?: ContactLending[];
    debts?: ContactDebt[];
}

interface Summary {
    total_contacts: number;
    total_they_owe_you: number;
    total_you_owe_them: number;
    net_position: number;
}

interface Props {
    contacts: Contact[];
    summary: Summary;
}

export default function Index({ contacts = [], summary }: Props) {
    const { format } = useCurrency();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTab, setSelectedTab] = useState<string>('all');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingContact, setEditingContact] = useState<Contact | null>(null);

    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

    const { data, setData, post, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        phone: '',
        email: '',
        relationship: '',
        notes: '',
    });

    const openCreateModal = () => {
        reset();
        clearErrors();
        setEditingContact(null);
        setIsModalOpen(true);
    };

    const openEditModal = (contact: Contact) => {
        setEditingContact(contact);
        setData({
            name: contact.name,
            phone: contact.phone || '',
            email: contact.email || '',
            relationship: contact.relationship || '',
            notes: contact.notes || '',
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingContact(null);
        reset();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingContact) {
            router.put(route('contacts.update', editingContact.id), data, {
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('contacts.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);

    const handleDelete = (contact: Contact) => {
        setContactToDelete(contact);
    };

    const openDetailsModal = (contact: Contact) => {
        setSelectedContact(contact);
        setIsHistoryModalOpen(true);
    };

    const tabCounts = useMemo(() => {
        const counts = { all: contacts.length, owe_you: 0, you_owe: 0, settled: 0 };
        contacts.forEach((c) => {
            if (c.they_owe_you > 0) counts.owe_you++;
            if (c.you_owe_them > 0) counts.you_owe++;
            if (c.they_owe_you <= 0 && c.you_owe_them <= 0) counts.settled++;
        });
        return counts;
    }, [contacts]);

    const filteredContacts = useMemo(() => {
        return contacts.filter((c) => {
            const q = searchQuery.toLowerCase();
            const matchesSearch =
                c.name.toLowerCase().includes(q) ||
                (c.phone && c.phone.toLowerCase().includes(q)) ||
                (c.relationship && c.relationship.toLowerCase().includes(q));

            let matchesTab = true;
            if (selectedTab === 'owe_you') matchesTab = c.they_owe_you > 0;
            else if (selectedTab === 'you_owe') matchesTab = c.you_owe_them > 0;
            else if (selectedTab === 'settled') matchesTab = c.they_owe_you <= 0 && c.you_owe_them <= 0;

            return matchesSearch && matchesTab;
        });
    }, [contacts, searchQuery, selectedTab]);

    const renderNetBadge = (net: number) => {
        if (net > 0) {
            return <StatusPill variant="success">OWES YOU {format(net)}</StatusPill>;
        }
        if (net < 0) {
            return <StatusPill variant="danger">YOU OWE {format(Math.abs(net))}</StatusPill>;
        }
        return <StatusPill variant="neutral">NO DUES</StatusPill>;
    };

    const formatLoanStatus = (status: string) => {
        if (status === 'settled' || status === 'paid_off') return 'Paid Back';
        if (status === 'written_off') return 'Lost';
        if (status === 'paused') return 'Paused';
        return 'Active';
    };

    const columns: Column<Contact>[] = [
        {
            key: 'name',
            header: 'Person / Lender',
            render: (contact) => (
                <div>
                    <div className="flex items-center gap-2">
                        <h4 className="font-serif font-bold text-slate-900 text-sm">{contact.name}</h4>
                        {contact.relationship && (
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-300 bg-background text-slate-700 uppercase">
                                {contact.relationship}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-slate-500">
                        {contact.phone || contact.email || 'No contact info'}
                    </p>
                </div>
            ),
        },
        {
            key: 'they_owe_you',
            header: 'They Owe You',
            render: (contact) => (
                <span className={`font-mono text-xs font-bold tabular-nums ${contact.they_owe_you > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {format(contact.they_owe_you)}
                </span>
            ),
        },
        {
            key: 'you_owe_them',
            header: 'You Owe Them',
            render: (contact) => (
                <span className={`font-mono text-xs font-bold tabular-nums ${contact.you_owe_them > 0 ? 'text-rose-700' : 'text-slate-400'}`}>
                    {format(contact.you_owe_them)}
                </span>
            ),
        },
        {
            key: 'net_balance',
            header: 'Overall',
            render: (contact) => renderNetBadge(contact.net_balance),
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (contact) => (
                <div className="flex items-center justify-end gap-1.5">
                    <button
                        onClick={() => openDetailsModal(contact)}
                        className="px-2 py-1 border border-slate-900 bg-white text-slate-900 font-mono text-[10px] font-bold uppercase hover:bg-slate-100 transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                        <Eye className="h-3 w-3" /> Loans
                    </button>
                    <button
                        onClick={() => openEditModal(contact)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Contact"
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        onClick={() => handleDelete(contact)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        title="Delete Contact"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            ),
        },
    ];

    const renderContactCard = (contact: Contact) => (
        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 space-y-4 flex flex-col justify-between h-full font-sans">
            <div>
                <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-2">
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-serif font-bold text-slate-900 text-lg">{contact.name}</h4>
                            {contact.relationship && (
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-300 bg-background text-slate-700 uppercase">
                                    {contact.relationship}
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                            {contact.phone && (
                                <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {contact.phone}</span>
                            )}
                            {contact.email && (
                                <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {contact.email}</span>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <button
                            onClick={() => openEditModal(contact)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        >
                            <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                            onClick={() => handleDelete(contact)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 my-4 font-mono text-xs">
                    <div className="border border-slate-200 bg-background p-2.5">
                        <span className="text-[10px] text-slate-500 block uppercase">They Owe You</span>
                        <span className="font-bold text-emerald-700 text-sm tabular-nums">{format(contact.they_owe_you)}</span>
                    </div>
                    <div className="border border-slate-200 bg-background p-2.5">
                        <span className="text-[10px] text-slate-500 block uppercase">You Owe Them</span>
                        <span className="font-bold text-rose-700 text-sm tabular-nums">{format(contact.you_owe_them)}</span>
                    </div>
                </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                {renderNetBadge(contact.net_balance)}
                <button
                    onClick={() => openDetailsModal(contact)}
                    className="px-3 py-1 bg-slate-900 text-white font-mono text-xs font-bold uppercase hover:bg-slate-800 transition-colors cursor-pointer"
                >
                    View Loans
                </button>
            </div>
        </div>
    );

    return (
        <AppLayout header="People & Lenders">
            <Head title="People & Lenders" />

            <div className="space-y-6 font-sans">
                <LoansSubNav active="contacts" />

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">CONTACT BOOK</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">People & Lenders</h2>
                    </div>
                    <PrimaryButton onClick={openCreateModal} className="w-full sm:w-auto justify-center">
                        <Plus className="h-4 w-4 mr-1" />
                        <span>Add Person / Lender</span>
                    </PrimaryButton>
                </div>

                {/* KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Total People</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {summary?.total_contacts || 0}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">They Owe You</span>
                        <p className="text-xl sm:text-3xl font-bold text-emerald-700 tabular-nums truncate">
                            {format(summary?.total_they_owe_you || 0)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">You Owe Them</span>
                        <p className="text-xl sm:text-3xl font-bold text-rose-700 tabular-nums truncate">
                            {format(summary?.total_you_owe_them || 0)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Overall Balance</span>
                        <p className={`text-xl sm:text-3xl font-bold tabular-nums truncate ${(summary?.net_position || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {format(summary?.net_position || 0)}
                        </p>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {[
                            { key: 'all', label: `All (${tabCounts.all})` },
                            { key: 'owe_you', label: `They Owe You (${tabCounts.owe_you})` },
                            { key: 'you_owe', label: `You Owe Them (${tabCounts.you_owe})` },
                            { key: 'settled', label: `No Dues (${tabCounts.settled})` },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setSelectedTab(tab.key)}
                                aria-pressed={selectedTab === tab.key}
                                className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    selectedTab === tab.key
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* DataView */}
                <DataView<Contact>
                    data={filteredContacts}
                    columns={columns}
                    cardRenderer={renderContactCard}
                    keyExtractor={(c) => c.id}
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search person, phone, or relationship..."
                    emptyMessage="No contacts yet. Add a person or create a loan to build your contact book."
                    defaultView="list"
                />

                {/* Add / Edit Contact Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="lg">
                    <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">CONTACT BOOK</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">
                                    {editingContact ? 'Edit Person / Lender' : 'Add Person / Lender'}
                                </h3>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="contact_name" value="Name" />
                                <TextInput
                                    id="contact_name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Rahim, Cousin Karim, City Bank"
                                    required
                                />
                                <InputError message={errors.name} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel htmlFor="contact_phone" value="Phone (Optional)" />
                                <TextInput
                                    id="contact_phone"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.phone}
                                    onChange={(e) => setData('phone', e.target.value)}
                                    placeholder="e.g. 017xxxxxxxx"
                                />
                                <InputError message={errors.phone} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel htmlFor="contact_relationship" value="Who Are They? (Optional)" />
                                <TextInput
                                    id="contact_relationship"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.relationship}
                                    onChange={(e) => setData('relationship', e.target.value)}
                                    placeholder="e.g. Friend, Family, Bank"
                                />
                                <InputError message={errors.relationship} className="mt-1" />
                            </div>

                            <div className="md:col-span-2">
                                <InputLabel htmlFor="contact_email" value="Email (Optional)" />
                                <TextInput
                                    id="contact_email"
                                    type="email"
                                    className="w-full mt-1"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    placeholder="email@example.com"
                                />
                                <InputError message={errors.email} className="mt-1" />
                            </div>

                            <div className="md:col-span-2">
                                <InputLabel htmlFor="contact_notes" value="Notes (Optional)" />
                                <textarea
                                    id="contact_notes"
                                    rows={2}
                                    className="w-full mt-1 border border-slate-300 bg-background text-xs p-2.5 focus:border-slate-900 focus:ring-0"
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="Any extra note..."
                                />
                            </div>
                        </div>

                        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                            <SecondaryButton type="button" onClick={closeModal}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={processing}>
                                {editingContact ? 'Save Changes' : 'Save Contact'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Person's Loans Breakdown Modal */}
                <Modal show={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} maxWidth="2xl">
                    <div className="p-6 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">LOAN SUMMARY</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">
                                    {selectedContact?.name} — All Loans
                                </h3>
                            </div>
                            <button type="button" onClick={() => setIsHistoryModalOpen(false)} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {selectedContact && (
                            <div className="space-y-5 max-h-[28rem] overflow-y-auto">
                                {/* Loans Given to Them */}
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <h4 className="font-mono text-xs font-bold uppercase text-emerald-800 flex items-center gap-1">
                                            <ArrowUpRight className="h-3.5 w-3.5" /> Money You Lent Them
                                        </h4>
                                        <Link href={route('lendings.index')} className="text-[11px] font-mono underline text-slate-600 hover:text-slate-900">
                                            Go to Loans Given →
                                        </Link>
                                    </div>
                                    {selectedContact.lendings && selectedContact.lendings.length > 0 ? (
                                        <div className="space-y-2">
                                            {selectedContact.lendings.map((l) => (
                                                <div key={l.id} className="flex items-center justify-between p-3 border border-slate-200 bg-background text-xs">
                                                    <div>
                                                        <p className="font-bold text-slate-900">{l.purpose || 'Personal loan'}</p>
                                                        <p className="text-[11px] text-slate-500 font-mono">
                                                            Given: {l.lent_on ? l.lent_on.split('T')[0] : '—'} • {formatLoanStatus(l.status)}
                                                        </p>
                                                    </div>
                                                    <div className="text-right font-mono">
                                                        <span className="font-bold text-slate-900 block">{format(l.outstanding_balance)} owed</span>
                                                        <span className="text-[10px] text-slate-500">of {format(l.principal_amount)}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500 italic">No money lent to {selectedContact.name}.</p>
                                    )}
                                </div>

                                {/* Loans Taken from Them */}
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <h4 className="font-mono text-xs font-bold uppercase text-rose-800 flex items-center gap-1">
                                            <ArrowDownLeft className="h-3.5 w-3.5" /> Money You Borrowed From Them
                                        </h4>
                                        <Link href={route('debts.index')} className="text-[11px] font-mono underline text-slate-600 hover:text-slate-900">
                                            Go to Loans Taken →
                                        </Link>
                                    </div>
                                    {selectedContact.debts && selectedContact.debts.length > 0 ? (
                                        <div className="space-y-2">
                                            {selectedContact.debts.map((d) => (
                                                <div key={d.id} className="flex items-center justify-between p-3 border border-slate-200 bg-background text-xs">
                                                    <div>
                                                        <p className="font-bold text-slate-900">{d.name}</p>
                                                        <p className="text-[11px] text-slate-500 font-mono capitalize">
                                                            {d.type.replace(/_/g, ' ')} • {formatLoanStatus(d.status)}
                                                        </p>
                                                    </div>
                                                    <div className="text-right font-mono">
                                                        <span className="font-bold text-rose-700 block">{format(d.current_balance)} left</span>
                                                        <span className="text-[10px] text-slate-500">of {format(d.total_amount)}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500 italic">No money borrowed from {selectedContact.name}.</p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="pt-3 border-t border-slate-200 flex justify-end">
                            <SecondaryButton type="button" onClick={() => setIsHistoryModalOpen(false)}>Close</SecondaryButton>
                        </div>
                    </div>
                </Modal>
                <ConfirmDialog
                    isOpen={!!contactToDelete}
                    onClose={() => setContactToDelete(null)}
                    onConfirm={() => contactToDelete && destroy(route('contacts.destroy', contactToDelete.id))}
                    title="Remove Person"
                    message={contactToDelete ? `Remove "${contactToDelete.name}" from your contact book? Their loan records will still be kept.` : ''}
                    confirmLabel="Remove"
                />
            </div>
        </AppLayout>
    );
}
