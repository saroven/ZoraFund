import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import Checkbox from '@/Components/Checkbox';

interface Account {
    id: string;
    name: string;
    provider: string | null;
    account_number: string | null;
    type: string;
    balance: number;
    currency: string;
    color: string | null;
    icon: string | null;
    is_active: boolean;
    include_in_net_worth: boolean;
    notes: string | null;
}

interface Props {
    account: Account;
}

export default function Edit({ account }: Props) {
    const { data, setData, put, processing, errors, delete: destroy } = useForm({
        name: account.name,
        type: account.type,
        provider: account.provider || '',
        account_number: account.account_number || '',
        currency: account.currency,
        color: account.color || '#0f172a',
        icon: account.icon || '🏦',
        is_active: account.is_active,
        include_in_net_worth: account.include_in_net_worth,
        notes: account.notes || '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put(route('accounts.update', account.id));
    };

    const deleteAccount = () => {
        if (confirm('Are you sure you want to delete this account? All transaction history will be lost.')) {
            destroy(route('accounts.destroy', account.id));
        }
    };

    return (
        <AppLayout header={`Edit ${account.name}`}>
            <Head title={`Edit ${account.name}`} />

            <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 font-mono text-xs">
                    <Link 
                        href={route('accounts.show', account.id)}
                        className="inline-flex items-center gap-2 font-bold text-slate-500 hover:text-slate-900 uppercase transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Account Details
                    </Link>
                    <button
                        onClick={deleteAccount}
                        className="px-3.5 py-2 border border-rose-300 bg-rose-50 text-rose-900 font-bold uppercase hover:bg-rose-100 transition-colors inline-flex items-center gap-2 cursor-pointer"
                    >
                        <Trash2 className="h-4 w-4" />
                        <span>Delete Account</span>
                    </button>
                </div>

                <div className="border-2 border-slate-900 bg-white p-8 space-y-6">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">UPDATE RECORD</span>
                        <h2 className="font-serif text-3xl font-bold text-slate-900">Edit Account Parameters</h2>
                    </div>

                    <form onSubmit={submit} className="space-y-6 font-mono text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="name" value="Account Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="mt-1 block w-full"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    required
                                />
                                <InputError message={errors.name} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="type" value="Account Type" />
                                <select
                                    id="type"
                                    className="mt-1 block w-full border border-slate-300 bg-background px-3.5 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none"
                                    value={data.type}
                                    onChange={(e) => setData('type', e.target.value)}
                                    required
                                >
                                    <option value="bank">Bank Account</option>
                                    <option value="wallet">Mobile Wallet (e.g. bKash)</option>
                                    <option value="cash">Physical Cash</option>
                                    <option value="credit_card">Credit Card</option>
                                    <option value="investment">Investment Account</option>
                                    <option value="other">Other</option>
                                </select>
                                <InputError message={errors.type} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="provider" value="Provider / Bank Name" />
                                <TextInput
                                    id="provider"
                                    type="text"
                                    className="mt-1 block w-full"
                                    value={data.provider}
                                    onChange={(e) => setData('provider', e.target.value)}
                                />
                                <InputError message={errors.provider} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="account_number" value="Account Number" />
                                <TextInput
                                    id="account_number"
                                    type="text"
                                    className="mt-1 block w-full"
                                    value={data.account_number}
                                    onChange={(e) => setData('account_number', e.target.value)}
                                />
                                <InputError message={errors.account_number} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                            <label className="flex items-center cursor-pointer">
                                <Checkbox
                                    name="is_active"
                                    checked={data.is_active}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                />
                                <span className="ms-2 text-slate-900 font-bold">Account is Active</span>
                            </label>

                            <label className="flex items-center cursor-pointer">
                                <Checkbox
                                    name="include_in_net_worth"
                                    checked={data.include_in_net_worth}
                                    onChange={(e) => setData('include_in_net_worth', e.target.checked)}
                                />
                                <span className="ms-2 text-slate-900 font-bold">Include in Net Worth Calculations</span>
                            </label>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <button
                                type="button"
                                onClick={() => window.history.back()}
                                className="px-4 py-2 border border-slate-300 text-slate-700 uppercase font-bold hover:border-slate-900 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={processing}
                                className="px-5 py-2 bg-slate-900 text-white uppercase font-bold hover:bg-slate-800 transition-colors inline-flex items-center gap-2"
                            >
                                <Save className="h-4 w-4" />
                                <span>Save Changes</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
