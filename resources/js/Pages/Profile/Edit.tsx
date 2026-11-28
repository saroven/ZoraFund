import AppLayout from '@/Layouts/AppLayout';
import { PageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import ReminderPreferencesForm, { ReminderRule } from './Partials/ReminderPreferencesForm';
import { User, KeyRound, AlertTriangle, Download, BellRing } from 'lucide-react';
import { useState } from 'react';

type TabKey = 'profile' | 'security' | 'reminders' | 'data' | 'danger';

function initialTab(): TabKey {
    try {
        const tab = new URLSearchParams(window.location.search).get('tab');
        if (tab === 'profile' || tab === 'security' || tab === 'reminders' || tab === 'data' || tab === 'danger') {
            return tab;
        }
    } catch {
        /* non-browser render */
    }
    return 'profile';
}

export default function Edit({
    mustVerifyEmail,
    status,
    reminderRules = [],
}: PageProps<{ mustVerifyEmail: boolean; status?: string; reminderRules?: ReminderRule[] }>) {
    const user = usePage().props.auth.user;
    const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

    const handleTabChange = (tab: TabKey) => {
        setActiveTab(tab);
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('tab', tab);
            window.history.replaceState({}, '', url.toString());
        } catch {
            /* non-browser render */
        }
    };

    return (
        <AppLayout header="Profile & Security">
            <Head title="Profile & Security" />

            <div className="space-y-6">
                {/* Profile Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ACCOUNT SECURITY</span>
                        <h2 className="font-serif text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">Profile & Credentials</h2>
                    </div>
                </div>

                {/* Profile Overview Banner */}
                <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-4 sm:p-6 lg:p-8 space-y-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            {user.avatar_url ? (
                                <img
                                    src={user.avatar_url}
                                    alt="Profile photo"
                                    className="h-12 w-12 sm:h-16 sm:w-16 rounded-full object-cover shrink-0"
                                />
                            ) : (
                                <div className="h-12 w-12 sm:h-16 sm:w-16 bg-slate-900 text-white font-serif font-bold text-xl sm:text-2xl flex items-center justify-center shrink-0">
                                    {user.name.charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div className="min-w-0">
                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 truncate">{user.name}</h3>
                                <p className="text-xs font-mono text-slate-500 mt-0.5 truncate">{user.email}</p>
                            </div>
                        </div>

                        <div className="w-full sm:w-auto text-left sm:text-right font-mono text-xs border border-slate-300 bg-background p-3">
                            <span className="text-slate-500 uppercase block text-[10px]">SECURITY STATUS</span>
                            <span className="font-bold text-emerald-800">ENCRYPTED LEDGER ACCESS</span>
                        </div>
                    </div>
                </div>

                {/* Profile Navigation Tabs (5-Column Grid — 100% Visible on Mobile) */}
                <div className="grid grid-cols-5 border border-slate-900 text-[10px] sm:text-xs font-mono w-full sm:max-w-2xl divide-x divide-slate-900 bg-white">
                    <button
                        type="button"
                        onClick={() => handleTabChange('profile')}
                        aria-pressed={activeTab === 'profile'}
                        className={`min-w-0 py-2 sm:py-2.5 px-1 sm:px-3 font-bold uppercase transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center ${
                            activeTab === 'profile' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                        <span className="truncate max-w-full">Profile</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('security')}
                        aria-pressed={activeTab === 'security'}
                        className={`min-w-0 py-2 sm:py-2.5 px-1 sm:px-3 font-bold uppercase transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center ${
                            activeTab === 'security' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <KeyRound className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                        <span className="truncate max-w-full">Security</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('reminders')}
                        aria-pressed={activeTab === 'reminders'}
                        className={`min-w-0 py-2 sm:py-2.5 px-1 sm:px-3 font-bold uppercase transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center ${
                            activeTab === 'reminders' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <BellRing className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                        <span className="truncate max-w-full sm:hidden">Alerts</span>
                        <span className="hidden sm:inline truncate">Reminders</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('data')}
                        aria-pressed={activeTab === 'data'}
                        className={`min-w-0 py-2 sm:py-2.5 px-1 sm:px-3 font-bold uppercase transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center ${
                            activeTab === 'data' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                        <span className="truncate max-w-full">Data</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('danger')}
                        aria-pressed={activeTab === 'danger'}
                        className={`min-w-0 py-2 sm:py-2.5 px-1 sm:px-3 font-bold uppercase transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center ${
                            activeTab === 'danger' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <AlertTriangle className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${activeTab === 'danger' ? 'text-rose-400' : 'text-rose-600'}`} />
                        <span className="truncate max-w-full">Danger</span>
                    </button>
                </div>

                {/* Form Sections */}
                {activeTab === 'profile' && (
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-4 sm:p-6 lg:p-8">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                            className="max-w-2xl"
                        />
                    </div>
                )}

                {activeTab === 'security' && (
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-4 sm:p-6 lg:p-8">
                        <UpdatePasswordForm className="max-w-2xl" />
                    </div>
                )}

                {activeTab === 'reminders' && (
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-4 sm:p-6 lg:p-8">
                        <ReminderPreferencesForm rules={reminderRules} />
                    </div>
                )}

                {activeTab === 'data' && (
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-4 sm:p-6 lg:p-8">
                        <div className="space-y-6 max-w-2xl">
                            <div className="pb-4 border-b border-slate-200">
                                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Data & Privacy</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">Export Your Data</h3>
                            </div>
                            <div className="space-y-3">
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    Download a complete archive of your ZoraFund data including accounts, transactions, goals, debts, budgets, and more. Your data is exported as structured JSON files inside a ZIP archive.
                                </p>
                                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                                    <p className="text-xs text-slate-500">
                                        Includes: profile, accounts, categories, transactions, debts, goals, budgets, recurring schedules, snapshots, and insights.
                                    </p>
                                </div>
                            </div>
                            <div className="pt-2">
                                <a
                                    href={route('account.export-data')}
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                                >
                                    <Download className="h-4 w-4" />
                                    <span>Download Full Export</span>
                                </a>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'danger' && (
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-4 sm:p-6 lg:p-8">
                        <DeleteUserForm className="max-w-2xl" />
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
