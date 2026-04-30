import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import Checkbox from '@/Components/Checkbox';

export default function Create() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        type: 'bank',
        provider: '',
        account_number: '',
        initial_balance: '0',
        currency: 'BDT',
        color: '#3b82f6',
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

            <div className="max-w-3xl mx-auto">
                <div className="mb-8">
                    <Link 
                        href={route('accounts.index')}
                        className="flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Accounts
                    </Link>
                </div>

                <div className="card p-8">
                    <h2 className="text-2xl font-bold text-slate-900 mb-8">Add New Account</h2>

                    <form onSubmit={submit} className="space-y-6">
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
                                    isFocused
                                    placeholder="e.g. My Salary Account"
                                />
                                <InputError message={errors.name} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="type" value="Account Type" />
                                <select
                                    id="type"
                                    className="mt-1 block w-full rounded-xl border-slate-200 focus:border-primary focus:ring-primary shadow-sm"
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
                                <InputError message={errors.type} className="mt-2" />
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
                                <InputError message={errors.provider} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="account_number" value="Account Number" />
                                <TextInput
                                    id="account_number"
                                    type="text"
                                    className="mt-1 block w-full"
                                    value={data.account_number}
                                    onChange={(e) => setData('account_number', e.target.value)}
                                    placeholder="Last 4 digits or full number"
                                />
                                <InputError message={errors.account_number} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="initial_balance" value="Initial Balance (BDT)" />
                                <TextInput
                                    id="initial_balance"
                                    type="number"
                                    step="0.01"
                                    className="mt-1 block w-full font-mono"
                                    value={data.initial_balance}
                                    onChange={(e) => setData('initial_balance', e.target.value)}
                                    required
                                />
                                <InputError message={errors.initial_balance} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="color" value="Color Theme" />
                                <div className="flex items-center gap-3 mt-1">
                                    <input
                                        type="color"
                                        id="color"
                                        className="h-10 w-20 rounded-lg border-slate-200 cursor-pointer"
                                        value={data.color}
                                        onChange={(e) => setData('color', e.target.value)}
                                    />
                                    <TextInput
                                        type="text"
                                        className="flex-1 font-mono uppercase"
                                        value={data.color}
                                        onChange={(e) => setData('color', e.target.value)}
                                    />
                                </div>
                                <InputError message={errors.color} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="icon" value="Icon (Emoji)" />
                                <TextInput
                                    id="icon"
                                    type="text"
                                    className="mt-1 block w-full"
                                    value={data.icon}
                                    onChange={(e) => setData('icon', e.target.value)}
                                    placeholder="🏦, 📱, 💸, 💳"
                                />
                                <InputError message={errors.icon} className="mt-2" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                            <label className="flex items-center">
                                <Checkbox
                                    name="is_active"
                                    checked={data.is_active}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                />
                                <span className="ms-2 text-sm text-slate-600">Account is Active</span>
                            </label>

                            <label className="flex items-center">
                                <Checkbox
                                    name="include_in_net_worth"
                                    checked={data.include_in_net_worth}
                                    onChange={(e) => setData('include_in_net_worth', e.target.checked)}
                                />
                                <span className="ms-2 text-sm text-slate-600">Include in Net Worth</span>
                            </label>
                        </div>

                        <div className="pt-4">
                            <InputLabel htmlFor="notes" value="Notes" />
                            <textarea
                                id="notes"
                                className="mt-1 block w-full rounded-xl border-slate-200 focus:border-primary focus:ring-primary shadow-sm"
                                rows={3}
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                placeholder="Any additional details..."
                            />
                            <InputError message={errors.notes} className="mt-2" />
                        </div>

                        <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-50">
                            <SecondaryButton onClick={() => window.history.back()} type="button">
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton disabled={processing} className="gap-2">
                                <Save className="h-4 w-4" />
                                Create Account
                            </PrimaryButton>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
