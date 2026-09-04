import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import Checkbox from '@/Components/Checkbox';

export default function Create() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        type: 'bank',
        provider: '',
        account_number: '',
        initial_balance: '0',
        currency: 'BDT',
        color: '#0f172a',
        icon: '🏦',
        is_active: true,
        include_in_net_worth: true,
        notes: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('accounts.store'));
    };

    return (
        <AppLayout header="Create Account">
            <Head title="Create Account" />

            <div className="max-w-3xl mx-auto space-y-6">
                <div className="pb-4 border-b border-slate-200">
                    <Link 
                        href={route('accounts.index')}
                        className="inline-flex items-center gap-2 font-mono text-xs font-bold text-slate-500 hover:text-slate-900 uppercase transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Accounts Portfolio
                    </Link>
                </div>

                <div className="border-2 border-slate-900 bg-white p-8 space-y-6">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">NEW ASSET</span>
                        <h2 className="font-serif text-3xl font-bold text-slate-900">Add Account Record</h2>
                    </div>

                    <form onSubmit={submit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono text-xs">
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="name" value="Account Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="mt-1 block w-full"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    required
                                    placeholder="e.g. Primary Checking Account"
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
                                    placeholder="e.g. Dutch Bangla Bank"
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
                                    placeholder="Last 4 digits or reference ID"
                                />
                                <InputError message={errors.account_number} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="initial_balance" value="Initial Balance (BDT)" />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-xl font-bold text-slate-500 mr-2">৳</span>
                                    <input
                                        id="initial_balance"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xl font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.initial_balance}
                                        onChange={(e) => setData('initial_balance', e.target.value)}
                                        required
                                    />
                                </div>
                                <InputError message={errors.initial_balance} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200 font-mono text-xs">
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
                                <span>Create Account</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
