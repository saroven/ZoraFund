import AppLayout from '@/Layouts/AppLayout';
import { PageProps } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import { User, ShieldCheck, KeyRound, AlertTriangle, Mail } from 'lucide-react';
import { useState } from 'react';

export default function Edit({
    mustVerifyEmail,
    status,
}: PageProps<{ mustVerifyEmail: boolean; status?: string }>) {
    const user = usePage().props.auth.user;
    const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'danger'>('profile');

    return (
        <AppLayout header="Profile & Security">
            <Head title="Profile & Security" />

            <div className="space-y-8 max-w-5xl mx-auto">
                {/* Profile Overview Banner */}
                <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <div className="h-16 w-16 rounded-2xl bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 flex items-center justify-center font-black text-2xl shadow-inner shrink-0">
                            {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-xl font-bold text-white tracking-tight">{user.name}</h2>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                    <ShieldCheck className="h-3 w-3" />
                                    Verified
                                </span>
                            </div>
                            <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-1">
                                <Mail className="h-3.5 w-3.5 text-slate-400" />
                                {user.email}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                        <div className="px-4 py-2 rounded-2xl bg-slate-800/80 border border-slate-700/60 text-right">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Security Level</span>
                            <span className="text-xs font-bold text-indigo-400">High Security (SSL/TLS)</span>
                        </div>
                    </div>
                </div>

                {/* Profile Navigation Tabs */}
                <div className="flex p-1 bg-slate-100/80 rounded-2xl max-w-md">
                    <button
                        onClick={() => setActiveTab('profile')}
                        className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                            activeTab === 'profile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        <User className="h-4 w-4" />
                        <span>Profile Info</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('security')}
                        className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                            activeTab === 'security' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        <KeyRound className="h-4 w-4" />
                        <span>Password & Security</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('danger')}
                        className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                            activeTab === 'danger' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        <AlertTriangle className="h-4 w-4" />
                        <span>Danger Zone</span>
                    </button>
                </div>

                {/* Form Sections */}
                {activeTab === 'profile' && (
                    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                            className="max-w-2xl"
                        />
                    </div>
                )}

                {activeTab === 'security' && (
                    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
                        <UpdatePasswordForm className="max-w-2xl" />
                    </div>
                )}

                {activeTab === 'danger' && (
                    <div className="bg-white rounded-3xl border border-rose-200/80 p-6 sm:p-8 shadow-xs bg-rose-50/10">
                        <DeleteUserForm className="max-w-2xl" />
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
