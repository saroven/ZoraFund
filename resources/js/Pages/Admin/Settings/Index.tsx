import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import { formatDisplayDate } from '@/lib/formatters';
import {
    Sliders,
    Save,
    RotateCcw,
    Search,
    Shield,
    Globe,
    AlertTriangle,
    Megaphone,
    CheckCircle2,
    Info,
    Settings,
    History,
    X,
    Clock,
} from 'lucide-react';

interface SettingOption {
    value: string;
    label: string;
}

interface SettingItem {
    id: number;
    key: string;
    value: any;
    raw_value: string | null;
    default_value: any;
    type: 'boolean' | 'string' | 'integer' | 'select' | 'json';
    group: string;
    label: string;
    description: string | null;
    options: SettingOption[] | null;
    rules: string | null;
    is_public: boolean;
}

interface GroupedSettings {
    [key: string]: SettingItem[];
}

interface HistoryItem {
    id: string;
    action: string;
    created_at: string;
    ip_address: string | null;
    details: Record<string, any> | null;
    admin_user?: {
        name: string;
        email: string;
    } | null;
}

interface Props {
    groupedSettings: GroupedSettings;
}

export default function SettingsIndex({ groupedSettings }: Props) {
    const [activeTab, setActiveTab] = useState<string>('general');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [historyModalTarget, setHistoryModalTarget] = useState<SettingItem | null>(null);
    const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
    const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

    // Flatten initial values for Inertia form state
    const initialFormState: Record<string, any> = {};
    let totalSettingsCount = 0;
    let publicSettingsCount = 0;

    Object.values(groupedSettings).forEach((group) => {
        group.forEach((setting) => {
            initialFormState[setting.key] = setting.value;
            totalSettingsCount++;
            if (setting.is_public) publicSettingsCount++;
        });
    });

    const { data, setData, post, processing, isDirty, errors, reset } = useForm(initialFormState);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('admin.settings.update'), {
            preserveScroll: true,
        });
    };

    const handleResetSetting = (key: string) => {
        if (confirm(`Are you sure you want to reset setting '${key}' back to its factory default?`)) {
            router.post(
                route('admin.settings.reset', key),
                {},
                {
                    preserveScroll: true,
                }
            );
        }
    };

    const handleViewHistory = async (setting: SettingItem) => {
        setHistoryModalTarget(setting);
        setLoadingHistory(true);
        setHistoryItems([]);

        try {
            const res = await fetch(route('admin.settings.history', setting.key), {
                headers: {
                    Accept: 'application/json',
                },
            });
            if (res.ok) {
                const json = await res.json();
                setHistoryItems(json.history || []);
            }
        } catch (e) {
            console.error('Failed to load setting history', e);
        } finally {
            setLoadingHistory(false);
        }
    };

    const tabConfig = [
        { id: 'general', label: 'General Platform', icon: Globe, count: groupedSettings.general?.length || 0 },
        { id: 'security', label: 'Security & Governance', icon: Shield, count: groupedSettings.security?.length || 0 },
        { id: 'maintenance', label: 'Maintenance & Status', icon: AlertTriangle, count: groupedSettings.maintenance?.length || 0 },
        { id: 'announcements', label: 'Announcement Banner', icon: Megaphone, count: groupedSettings.announcements?.length || 0 },
    ];

    // Filter settings across categories if search query exists
    const filteredSettings = (groupKey: string) => {
        const items = groupedSettings[groupKey] || [];
        if (!searchQuery.trim()) return items;

        const q = searchQuery.toLowerCase();
        return items.filter(
            (item) =>
                item.key.toLowerCase().includes(q) ||
                item.label.toLowerCase().includes(q) ||
                (item.description && item.description.toLowerCase().includes(q))
        );
    };

    // Theme lookup for live banner preview matching system palette
    const getBannerStyle = (type: string) => {
        switch (type) {
            case 'warning':
                return 'bg-amber-50 text-amber-900 border-amber-300';
            case 'danger':
                return 'bg-rose-50 text-rose-900 border-rose-300';
            case 'success':
                return 'bg-emerald-50 text-emerald-900 border-emerald-300';
            case 'info':
            default:
                return 'bg-slate-900 text-white border-slate-900';
        }
    };

    return (
        <AdminLayout header="System Settings & Configuration">
            <Head title="Admin - System Settings" />

            <div className="space-y-6">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                            PLATFORM CONTROL
                        </span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                            System Settings & Configuration
                        </h2>
                    </div>

                    {/* Search Bar matching system standard */}
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter settings..."
                            className="w-full border border-slate-300 pl-9 pr-4 py-2 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 bg-white"
                        />
                    </div>
                </div>

                {/* 4-KPI Metric Cards Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                TOTAL SETTINGS
                            </span>
                            <Settings className="h-4 w-4 text-slate-700" />
                        </div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                            {totalSettingsCount}
                        </p>
                        <span className="text-[10px] font-mono text-slate-500 block truncate">Configured Parameters</span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                DOMAIN CATEGORIES
                            </span>
                            <Sliders className="h-4 w-4 text-slate-700" />
                        </div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                            {Object.keys(groupedSettings).length}
                        </p>
                        <span className="text-[10px] font-mono text-slate-500 block truncate">General, Security, Status</span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                PUBLIC PROPS
                            </span>
                            <Globe className="h-4 w-4 text-emerald-700" />
                        </div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold text-emerald-800 tabular-nums">
                            {publicSettingsCount}
                        </p>
                        <span className="text-[10px] font-mono text-slate-500 block truncate">Shared to App Frontend</span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                ANNOUNCEMENT
                            </span>
                            <Megaphone className="h-4 w-4 text-slate-700" />
                        </div>
                        <p className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${data['announcement_enabled'] ? 'text-emerald-800' : 'text-slate-400'}`}>
                            {data['announcement_enabled'] ? 'ACTIVE' : 'OFF'}
                        </p>
                        <span className="text-[10px] font-mono text-slate-500 block truncate">
                            {data['announcement_enabled'] ? data['announcement_type'].toUpperCase() : 'Banner Disabled'}
                        </span>
                    </div>
                </div>

                {/* Tabs Navigation */}
                <div className="border-b border-slate-200 flex overflow-x-auto gap-2 pb-0 scrollbar-none">
                    {tabConfig.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer border-b-2 ${
                                    isActive
                                        ? 'border-slate-900 text-slate-900 bg-slate-100'
                                        : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                <Icon className="h-4 w-4" />
                                {tab.label}
                                <span
                                    className={`px-1.5 py-0.5 text-[10px] font-mono ${
                                        isActive ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                                    }`}
                                >
                                    {tab.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Settings Form Container */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="border-2 border-slate-900 bg-white overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                            <div>
                                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">SETTINGS SECTION</span>
                                <h3 className="font-serif text-lg font-bold text-slate-900">
                                    {tabConfig.find((t) => t.id === activeTab)?.label} Configuration
                                </h3>
                            </div>
                        </div>

                        <div className="p-6 divide-y divide-slate-200 space-y-6">
                            {filteredSettings(activeTab).length === 0 ? (
                                <div className="py-12 text-center text-slate-500 font-mono text-xs">
                                    <Info className="mx-auto h-8 w-8 text-slate-400 mb-2" />
                                    No settings found matching "{searchQuery}".
                                </div>
                            ) : (
                                filteredSettings(activeTab).map((setting) => {
                                    const currentValue = data[setting.key];
                                    const hasError = !!errors[setting.key];
                                    const isModified = currentValue !== setting.value;

                                    return (
                                        <div key={setting.key} className="pt-6 first:pt-0 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between font-sans">
                                            {/* Meta & Descriptions */}
                                            <div className="max-w-xl space-y-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-bold text-sm text-slate-900">{setting.label}</span>
                                                    <span className="font-mono text-[10px] uppercase font-bold bg-slate-100 text-slate-600 px-2 py-0.5 border border-slate-200">
                                                        {setting.key}
                                                    </span>
                                                    {setting.is_public && (
                                                        <span className="font-mono text-[9px] uppercase font-bold bg-emerald-50 text-emerald-900 border border-emerald-300 px-2 py-0.5">
                                                            Public
                                                        </span>
                                                    )}
                                                    {isModified && (
                                                        <span className="font-mono text-[9px] uppercase font-bold bg-amber-50 text-amber-900 border border-amber-300 px-2 py-0.5">
                                                            Unsaved Change
                                                        </span>
                                                    )}
                                                </div>
                                                {setting.description && (
                                                    <p className="text-xs text-slate-600 font-normal leading-relaxed">
                                                        {setting.description}
                                                    </p>
                                                )}
                                                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 pt-0.5">
                                                    <span>Type: {setting.type}</span>
                                                    <span>•</span>
                                                    <span>Default: {String(setting.default_value)}</span>
                                                </div>
                                            </div>

                                            {/* Control Widgets & Action Buttons */}
                                            <div className="flex flex-col items-end gap-2.5 w-full lg:w-72">
                                                {setting.type === 'boolean' && (
                                                    <div className="flex items-center gap-3">
                                                        <span className="font-mono text-xs font-bold text-slate-700">
                                                            {data[setting.key] ? 'ENABLED' : 'DISABLED'}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setData(setting.key, !data[setting.key])}
                                                            className={`relative inline-flex h-6 w-12 items-center border border-slate-400 transition-colors focus:outline-none cursor-pointer ${
                                                                data[setting.key] ? 'bg-emerald-600' : 'bg-slate-200'
                                                            }`}
                                                        >
                                                            <span
                                                                className={`inline-block h-4 w-4 bg-white border border-slate-400 transition-transform ${
                                                                    data[setting.key] ? 'translate-x-6' : 'translate-x-1'
                                                                }`}
                                                            />
                                                        </button>
                                                    </div>
                                                )}

                                                {setting.type === 'select' && setting.options && (
                                                    <select
                                                        value={data[setting.key] || ''}
                                                        onChange={(e) => setData(setting.key, e.target.value)}
                                                        className="w-full border border-slate-300 px-3 py-2 text-xs font-mono font-medium text-slate-900 focus:outline-none focus:border-slate-900 bg-white"
                                                    >
                                                        {setting.options.map((opt) => (
                                                            <option key={opt.value} value={opt.value}>
                                                                {opt.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                )}

                                                {setting.type === 'integer' && (
                                                    <input
                                                        type="number"
                                                        value={data[setting.key] ?? ''}
                                                        onChange={(e) => setData(setting.key, parseInt(e.target.value) || 0)}
                                                        className="w-full border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 bg-white"
                                                    />
                                                )}

                                                {setting.type === 'string' && (
                                                    <input
                                                        type="text"
                                                        value={data[setting.key] ?? ''}
                                                        onChange={(e) => setData(setting.key, e.target.value)}
                                                        className="w-full border border-slate-300 px-3 py-2 text-xs font-sans text-slate-900 focus:outline-none focus:border-slate-900 bg-white"
                                                    />
                                                )}

                                                {hasError && (
                                                    <p className="text-xs font-mono font-bold text-rose-700">
                                                        {errors[setting.key]}
                                                    </p>
                                                )}

                                                {/* Actions: History & Reset */}
                                                <div className="flex items-center gap-3 font-mono text-[11px]">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleViewHistory(setting)}
                                                        className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 hover:underline transition-colors cursor-pointer"
                                                        title="View audit history"
                                                    >
                                                        <History className="h-3 w-3" />
                                                        History
                                                    </button>
                                                    <span className="text-slate-300">•</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleResetSetting(setting.key)}
                                                        className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 hover:underline transition-colors cursor-pointer"
                                                        title="Reset to factory default"
                                                    >
                                                        <RotateCcw className="h-3 w-3" />
                                                        Reset Default
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Announcement Banner Live Preview */}
                    {activeTab === 'announcements' && (
                        <div className="border-2 border-slate-900 bg-white p-6 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                <div>
                                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">BANNER PREVIEW</span>
                                    <h3 className="font-serif text-lg font-bold text-slate-900 flex items-center gap-2">
                                        <Megaphone className="h-4 w-4" /> Live Announcement Widget Preview
                                    </h3>
                                </div>
                            </div>

                            {data['announcement_enabled'] ? (
                                <div className={`border p-4 flex items-center justify-between font-sans ${getBannerStyle(data['announcement_type'])}`}>
                                    <div className="flex items-center gap-3">
                                        <Info className="h-5 w-5 shrink-0" />
                                        <span className="text-xs sm:text-sm font-medium">
                                            {data['announcement_text'] || 'No announcement text specified.'}
                                        </span>
                                    </div>
                                    {data['announcement_dismissible'] && (
                                        <span className="font-mono text-[10px] uppercase font-bold border border-current px-2 py-0.5">
                                            Dismiss [X]
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <div className="border border-dashed border-slate-300 p-6 text-center text-slate-400 font-mono text-xs">
                                    Banner is currently disabled. Toggle "Enable Announcement Banner" to activate preview.
                                </div>
                            )}
                        </div>
                    )}

                    {/* Sticky Action Toolbar */}
                    <div className="sticky bottom-6 z-20 border-2 border-slate-900 bg-white p-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            {isDirty ? (
                                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-900 bg-amber-50 px-3 py-1 border border-amber-300">
                                    <AlertTriangle className="h-3.5 w-3.5" /> Unsaved changes detected
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-900 bg-emerald-50 px-3 py-1 border border-emerald-300">
                                    <CheckCircle2 className="h-3.5 w-3.5" /> All settings synchronized
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-3 font-mono">
                            {isDirty && (
                                <button
                                    type="button"
                                    onClick={() => reset()}
                                    className="px-3 py-1.5 font-mono text-xs font-bold uppercase border border-slate-300 text-slate-900 bg-white hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
                                >
                                    Discard
                                </button>
                            )}

                            <button
                                type="submit"
                                disabled={processing}
                                className="px-6 py-2 bg-slate-900 text-white hover:bg-slate-800 text-xs font-mono font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                <Save className="h-4 w-4" />
                                {processing ? 'Saving...' : 'Save All Settings'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            {/* Setting Change Audit History Modal */}
            <Modal show={!!historyModalTarget} onClose={() => setHistoryModalTarget(null)} maxWidth="lg">
                {historyModalTarget && (
                    <div className="p-6 sm:p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">SETTING REVISION HISTORY</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">
                                    {historyModalTarget.label}
                                </h3>
                                <p className="font-mono text-xs text-slate-500 mt-0.5">{historyModalTarget.key}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setHistoryModalTarget(null)}
                                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                                aria-label="Close modal"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {loadingHistory ? (
                            <div className="py-12 text-center font-mono text-xs text-slate-500">
                                <Clock className="mx-auto h-6 w-6 animate-spin mb-2 text-slate-400" />
                                Loading revision history...
                            </div>
                        ) : historyItems.length === 0 ? (
                            <div className="py-10 text-center font-mono text-xs text-slate-500">
                                No revision history recorded for this setting.
                            </div>
                        ) : (
                            <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                                {historyItems.map((item) => (
                                    <div key={item.id} className="border border-slate-200 bg-slate-50 p-4 font-mono text-xs space-y-2">
                                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                            <span className="font-bold text-slate-900 uppercase">{item.action}</span>
                                            <span className="text-[11px] text-slate-500">{formatDisplayDate(item.created_at)}</span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                                            <div>
                                                <span className="text-slate-400 block uppercase">Operator</span>
                                                <span className="text-slate-800 font-semibold">{item.admin_user?.email || 'System'}</span>
                                            </div>
                                            <div>
                                                <span className="text-slate-400 block uppercase">IP Address</span>
                                                <span className="text-slate-800">{item.ip_address || '127.0.0.1'}</span>
                                            </div>
                                        </div>

                                        {item.details?.diff && item.details.diff[historyModalTarget.key] && (
                                            <div className="pt-2 border-t border-slate-200 text-[11px] grid grid-cols-2 gap-2">
                                                <div className="bg-rose-50 text-rose-900 p-2 border border-rose-200">
                                                    <span className="text-[9px] uppercase font-bold block text-rose-700">OLD VALUE</span>
                                                    <span>{String(item.details.diff[historyModalTarget.key].old)}</span>
                                                </div>
                                                <div className="bg-emerald-50 text-emerald-900 p-2 border border-emerald-200">
                                                    <span className="text-[9px] uppercase font-bold block text-emerald-700">NEW VALUE</span>
                                                    <span>{String(item.details.diff[historyModalTarget.key].new)}</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="pt-2 flex justify-end font-mono">
                            <button
                                type="button"
                                onClick={() => setHistoryModalTarget(null)}
                                className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold uppercase transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </AdminLayout>
    );
}
