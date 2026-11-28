import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import { WidgetShell } from '@/Components/Dashboard/WidgetParts';
import { AdminKpi } from '@/Components/Admin/AdminWidgets';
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
    const [jsonDrafts, setJsonDrafts] = useState<Record<string, string>>({});
    const [jsonErrors, setJsonErrors] = useState<Record<string, string | null>>({});

    // Flatten server values for Inertia form state. Memoized so we can
    // detect when a save/reset returns fresh props.
    const serverSnapshot = useMemo(() => {
        const snapshot: Record<string, any> = {};
        Object.values(groupedSettings).forEach((group) => {
            group.forEach((setting) => {
                snapshot[setting.key] = setting.value;
            });
        });
        return snapshot;
    }, [groupedSettings]);

    let totalSettingsCount = 0;
    let publicSettingsCount = 0;

    Object.values(groupedSettings).forEach((group) => {
        group.forEach((setting) => {
            totalSettingsCount++;
            if (setting.is_public) publicSettingsCount++;
        });
    });

    const { data, setData, setDefaults, post, processing, isDirty, errors, reset } = useForm(serverSnapshot);

    // Sync form when the server returns fresh values (after save/reset)
    // without clobbering keys the admin is actively editing.
    const prevSnapshotRef = useRef<Record<string, any>>(serverSnapshot);
    useEffect(() => {
        const prev = prevSnapshotRef.current;
        const patch: Record<string, any> = {};
        let hasChanges = false;

        Object.entries(serverSnapshot).forEach(([key, value]) => {
            if (prev[key] !== value && data[key] === prev[key]) {
                patch[key] = value;
                hasChanges = true;
            }
        });

        // Drop form keys for settings deleted server-side.
        Object.keys(prev).forEach((key) => {
            if (!(key in serverSnapshot) && key in data) {
                patch[key] = undefined;
                hasChanges = true;
            }
        });

        setDefaults(serverSnapshot);
        if (hasChanges) {
            Object.entries(patch).forEach(([key, value]) => {
                setData(key as any, value);
            });
        }
        prevSnapshotRef.current = serverSnapshot;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serverSnapshot]);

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

                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            aria-label="Filter settings"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter settings..."
                            className="w-full border border-slate-300 pl-9 pr-4 py-2 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 bg-white"
                        />
                    </div>
                </div>

                {/* 4-KPI Metric Cards Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <AdminKpi label="TOTAL SETTINGS" value={totalSettingsCount} sub="Configured Parameters" icon={Settings} />
                    <AdminKpi
                        label="DOMAIN CATEGORIES"
                        value={Object.keys(groupedSettings).length}
                        sub="General, Security, Status"
                        icon={Sliders}
                    />
                    <AdminKpi label="PUBLIC PROPS" value={publicSettingsCount} sub="Shared to App Frontend" icon={Globe} valueTone="text-emerald-800" />
                    <AdminKpi
                        label="ANNOUNCEMENT"
                        value={data['announcement_enabled'] ? 'ACTIVE' : 'OFF'}
                        sub={data['announcement_enabled'] ? String(data['announcement_type'] ?? '').toUpperCase() : 'Banner Disabled'}
                        icon={Megaphone}
                        valueTone={data['announcement_enabled'] ? 'text-emerald-800' : 'text-slate-400'}
                    />
                </div>

                {/* Tabs Navigation */}
                <div role="tablist" className="border-b border-slate-200 flex overflow-x-auto gap-2 pb-0 no-scrollbar">
                    {tabConfig.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer border-b-2 whitespace-nowrap shrink-0 ${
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
                    <WidgetShell
                        eyebrow="SETTINGS SECTION"
                        title={`${tabConfig.find((t) => t.id === activeTab)?.label} Configuration`}
                    >
                        <div className="divide-y divide-slate-200">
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
                                        <div key={setting.key} className="py-6 first:pt-0 last:pb-0 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between font-sans">
                                            <div className="max-w-xl space-y-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <label htmlFor={`setting-${setting.key}`} className="font-bold text-sm text-slate-900">
                                                        {setting.label}
                                                    </label>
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

                                            <div className="flex flex-col items-end gap-2.5 w-full lg:w-72">
                                                {setting.type === 'boolean' && (
                                                    <div className="flex items-center gap-3">
                                                        <span className="font-mono text-xs font-bold text-slate-700">
                                                            {data[setting.key] ? 'ENABLED' : 'DISABLED'}
                                                        </span>
                                                        <button
                                                            id={`setting-${setting.key}`}
                                                            type="button"
                                                            role="switch"
                                                            aria-checked={!!data[setting.key]}
                                                            aria-label={setting.label}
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
                                                        id={`setting-${setting.key}`}
                                                        aria-label={setting.label}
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
                                                        id={`setting-${setting.key}`}
                                                        aria-label={setting.label}
                                                        type="number"
                                                        value={data[setting.key] ?? ''}
                                                        onChange={(e) => {
                                                            const raw = e.target.value;
                                                            if (raw === '') {
                                                                setData(setting.key, '');
                                                                return;
                                                            }
                                                            const parsed = parseInt(raw, 10);
                                                            if (!Number.isNaN(parsed)) {
                                                                setData(setting.key, parsed);
                                                            }
                                                        }}
                                                        className="w-full border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 bg-white"
                                                    />
                                                )}

                                                {setting.type === 'string' && (
                                                    <input
                                                        id={`setting-${setting.key}`}
                                                        aria-label={setting.label}
                                                        type="text"
                                                        value={data[setting.key] ?? ''}
                                                        onChange={(e) => setData(setting.key, e.target.value)}
                                                        className="w-full border border-slate-300 px-3 py-2 text-xs font-sans text-slate-900 focus:outline-none focus:border-slate-900 bg-white"
                                                    />
                                                )}

                                                {setting.type === 'json' && (
                                                    <div className="w-full space-y-1">
                                                        <textarea
                                                            id={`setting-${setting.key}`}
                                                            aria-label={setting.label}
                                                            rows={4}
                                                            value={
                                                                jsonDrafts[setting.key] ??
                                                                (typeof data[setting.key] === 'string'
                                                                    ? data[setting.key]
                                                                    : JSON.stringify(data[setting.key] ?? {}, null, 2))
                                                            }
                                                            onChange={(e) => {
                                                                const raw = e.target.value;
                                                                setJsonDrafts((prev) => ({ ...prev, [setting.key]: raw }));
                                                                try {
                                                                    const parsed = JSON.parse(raw);
                                                                    setJsonErrors((prev) => ({ ...prev, [setting.key]: null }));
                                                                    setData(setting.key, typeof setting.value === 'string' ? raw : parsed);
                                                                } catch {
                                                                    setJsonErrors((prev) => ({ ...prev, [setting.key]: 'Invalid JSON syntax' }));
                                                                }
                                                            }}
                                                            className="w-full border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 bg-white"
                                                        />
                                                        {jsonErrors[setting.key] && (
                                                            <p className="text-xs font-mono font-bold text-rose-700">
                                                                {jsonErrors[setting.key]}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {hasError && (
                                                    <p className="text-xs font-mono font-bold text-rose-700">
                                                        {errors[setting.key]}
                                                    </p>
                                                )}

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
                    </WidgetShell>

                    {/* Announcement Banner Live Preview */}
                    {activeTab === 'announcements' && (
                        <WidgetShell eyebrow="BANNER PREVIEW" title="Live Announcement Widget Preview">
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
                        </WidgetShell>
                    )}

                    {/* Sticky Action Toolbar */}
                    <div className="sticky bottom-6 z-20 border-2 border-slate-900 bg-white p-4 flex flex-wrap items-center justify-between gap-2">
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
                                    onClick={() => {
                                        reset();
                                        setJsonDrafts({});
                                        setJsonErrors({});
                                    }}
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
            <Modal show={!!historyModalTarget} onClose={() => setHistoryModalTarget(null)} maxWidth="xl">
                {historyModalTarget && (
                    <div className="p-6 sm:p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-start justify-between pb-4 border-b-2 border-slate-900">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                        SETTING REVISION TIMELINE
                                    </span>
                                    <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 border border-slate-300">
                                        {historyModalTarget.key}
                                    </span>
                                </div>
                                <h3 className="font-serif text-2xl font-bold text-slate-900 tracking-tight">
                                    {historyModalTarget.label}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setHistoryModalTarget(null)}
                                className="p-1.5 border border-slate-300 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                aria-label="Close modal"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {loadingHistory ? (
                            <div className="py-16 text-center font-mono text-xs text-slate-500 space-y-2">
                                <Clock className="mx-auto h-8 w-8 animate-spin text-slate-400" />
                                <p className="font-bold">Fetching setting audit trail...</p>
                            </div>
                        ) : historyItems.length === 0 ? (
                            <div className="py-12 text-center font-mono text-xs text-slate-500 border-2 border-dashed border-slate-300 p-8">
                                <Info className="mx-auto h-8 w-8 text-slate-400 mb-2" />
                                No revision history recorded for this setting key yet.
                            </div>
                        ) : (
                            <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                                {historyItems.map((item, index) => {
                                    const diffData = item.details?.diff && item.details.diff[historyModalTarget.key];
                                    const isResetAction = item.action === 'admin.setting_reset';

                                    const formatVal = (val: any) => {
                                        if (val === true) return 'ENABLED';
                                        if (val === false) return 'DISABLED';
                                        if (val === null || val === undefined) return 'NULL';
                                        return String(val);
                                    };

                                    const oldValueStr = diffData ? formatVal(diffData.old) : (item.details?.old_value !== undefined ? formatVal(item.details.old_value) : 'N/A');
                                    const newValueStr = diffData ? formatVal(diffData.new) : (item.details?.default_value !== undefined ? formatVal(item.details.default_value) : 'N/A');

                                    return (
                                        <div key={item.id} className="border-2 border-slate-900 bg-white p-5 space-y-3 font-sans">
                                            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border ${
                                                        isResetAction
                                                            ? 'border-amber-300 text-amber-900 bg-amber-50'
                                                            : 'border-emerald-300 text-emerald-900 bg-emerald-50'
                                                    }`}>
                                                        {isResetAction ? 'RESET TO DEFAULT' : 'SETTING UPDATED'}
                                                    </span>
                                                    <span className="font-mono text-[10px] text-slate-400 font-bold">
                                                        Revision #{historyItems.length - index}
                                                    </span>
                                                </div>

                                                <span className="font-mono text-xs text-slate-500 font-medium">
                                                    {formatDisplayDate(item.created_at)} at {new Date(item.created_at).toLocaleTimeString()}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between text-xs font-mono text-slate-600 bg-slate-50 p-2.5 border border-slate-200">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-5 w-5 bg-slate-200 text-slate-900 font-serif font-bold text-[10px] flex items-center justify-center border border-slate-400 shrink-0">
                                                        {item.admin_user?.name ? item.admin_user.name.charAt(0).toUpperCase() : 'S'}
                                                    </div>
                                                    <span className="font-bold text-slate-900">{item.admin_user?.email || 'System Operator'}</span>
                                                </div>
                                                <span className="text-[11px] text-slate-500">IP: {item.ip_address || 'N/A'}</span>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3 pt-1">
                                                <div className="border border-rose-300 bg-rose-50/70 p-3 space-y-1">
                                                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-800 block">
                                                        PREVIOUS VALUE
                                                    </span>
                                                    <p className="font-mono text-xs font-bold text-rose-950 truncate">
                                                        {oldValueStr}
                                                    </p>
                                                </div>

                                                <div className="border border-emerald-300 bg-emerald-50/70 p-3 space-y-1">
                                                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-800 block">
                                                        NEW APPLIED VALUE
                                                    </span>
                                                    <p className="font-mono text-xs font-bold text-emerald-950 truncate">
                                                        {newValueStr}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <div className="pt-2 flex items-center justify-between border-t border-slate-200 font-mono text-xs">
                            <span className="text-slate-500 text-[11px]">Showing up to 15 latest revisions</span>
                            <button
                                type="button"
                                onClick={() => setHistoryModalTarget(null)}
                                className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 font-bold uppercase tracking-wider transition-colors cursor-pointer"
                            >
                                Close History
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </AdminLayout>
    );
}
