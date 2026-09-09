import AdminLayout from '@/Layouts/AdminLayout';
import { Head } from '@inertiajs/react';
import { Activity, Database, Cpu, HardDrive, Layers, Server, ShieldCheck, AlertTriangle } from 'lucide-react';

interface TelemetryProps {
    telemetry: {
        database: {
            connection: string;
            driver: string;
            status: string;
            dbSize: string;
            tableCount: number;
        };
        runtime: {
            phpVersion: string;
            laravelVersion: string;
            environment: string;
            debugMode: boolean;
            timezone: string;
            memoryLimit: string;
            serverOs: string;
        };
        queue: {
            queueDriver: string;
            cacheDriver: string;
            sessionDriver: string;
            pendingJobs: number;
            failedJobs: number;
        };
        storage: {
            freeSpaceFormatted: string;
            totalSpaceFormatted: string;
            usedSpaceFormatted: string;
            usedPercentage: number;
        };
    };
}

export default function Index({ telemetry }: TelemetryProps) {
    const { database, runtime, queue, storage } = telemetry;

    return (
        <AdminLayout header="System Health Hub">
            <Head title="Admin - System Health & Telemetry" />

            <div className="space-y-6">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">INFRASTRUCTURE TELEMETRY</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">System Health & Environment</h2>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-wider border border-emerald-300 text-emerald-800 bg-emerald-50">
                            <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
                            TELEMETRY ONLINE
                        </span>
                    </div>
                </div>

                {/* 4-KPI Metric Summary Bar */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                DATABASE STATUS
                            </span>
                            <Database className="h-4 w-4 text-slate-700" />
                        </div>
                        <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-800 uppercase tabular-nums truncate">
                            {database.status}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Driver: {database.driver} ({database.dbSize})
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                FAILED QUEUE JOBS
                            </span>
                            <AlertTriangle className={`h-4 w-4 ${queue.failedJobs > 0 ? 'text-rose-700' : 'text-slate-700'}`} />
                        </div>
                        <p className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${queue.failedJobs > 0 ? 'text-rose-800' : 'text-slate-900'}`}>
                            {queue.failedJobs}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Pending: {queue.pendingJobs} Jobs
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                RUNTIME ENGINE
                            </span>
                            <Cpu className="h-4 w-4 text-slate-700" />
                        </div>
                        <p className="font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums truncate">
                            PHP {runtime.phpVersion.split('-')[0]}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Laravel v{runtime.laravelVersion} ({runtime.environment})
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                DISK STORAGE USAGE
                            </span>
                            <HardDrive className="h-4 w-4 text-slate-700" />
                        </div>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {storage.usedPercentage}%
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Free: {storage.freeSpaceFormatted}
                        </span>
                    </div>
                </div>

                {/* Telemetry Detail Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Database Architecture */}
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-900">
                                    <Database className="h-4 w-4" />
                                </div>
                                <div>
                                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">DATA ENGINE</span>
                                    <h3 className="font-serif text-lg font-bold text-slate-900">Database Architecture</h3>
                                </div>
                            </div>
                            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border ${
                                database.status === 'connected' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-rose-300 bg-rose-50 text-rose-900'
                            }`}>
                                {database.status}
                            </span>
                        </div>

                        <div className="font-mono text-xs space-y-2.5">
                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">Database Driver:</span>
                                <span className="font-bold text-slate-900">{database.driver} ({database.connection})</span>
                            </div>
                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">Database Size:</span>
                                <span className="font-bold text-slate-900">{database.dbSize}</span>
                            </div>
                            <div className="flex items-center justify-between py-1">
                                <span className="text-slate-500">Public Schema Tables:</span>
                                <span className="font-bold text-slate-900">{database.tableCount} Tables</span>
                            </div>
                        </div>
                    </div>

                    {/* PHP & Framework Runtime */}
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-900">
                                    <Cpu className="h-4 w-4" />
                                </div>
                                <div>
                                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">RUNTIME ENVIRONMENT</span>
                                    <h3 className="font-serif text-lg font-bold text-slate-900">PHP & Framework Stack</h3>
                                </div>
                            </div>
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border border-slate-300 text-slate-900 bg-slate-100">
                                {runtime.environment}
                            </span>
                        </div>

                        <div className="font-mono text-xs space-y-2.5">
                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">PHP Version:</span>
                                <span className="font-bold text-slate-900">{runtime.phpVersion}</span>
                            </div>
                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">Laravel Framework:</span>
                                <span className="font-bold text-slate-900">v{runtime.laravelVersion}</span>
                            </div>
                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">Debug Mode:</span>
                                <span className={`font-bold ${runtime.debugMode ? 'text-amber-800' : 'text-emerald-800'}`}>
                                    {runtime.debugMode ? 'ENABLED (DEBUG)' : 'DISABLED (SECURE)'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between py-1">
                                <span className="text-slate-500">Memory Limit / OS:</span>
                                <span className="font-bold text-slate-900">{runtime.memoryLimit} / {runtime.serverOs}</span>
                            </div>
                        </div>
                    </div>

                    {/* Queue & Cache Architecture */}
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-900">
                                    <Layers className="h-4 w-4" />
                                </div>
                                <div>
                                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">BACKGROUND & DRIVERS</span>
                                    <h3 className="font-serif text-lg font-bold text-slate-900">Queue & Cache Drivers</h3>
                                </div>
                            </div>
                        </div>

                        <div className="font-mono text-xs space-y-2.5">
                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">Queue Connection:</span>
                                <span className="font-bold text-slate-900 uppercase">{queue.queueDriver}</span>
                            </div>
                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">Cache / Session Driver:</span>
                                <span className="font-bold text-slate-900 uppercase">{queue.cacheDriver} / {queue.sessionDriver}</span>
                            </div>
                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">Pending Queue Jobs:</span>
                                <span className="font-bold text-slate-900">{queue.pendingJobs} Jobs</span>
                            </div>
                            <div className="flex items-center justify-between py-1">
                                <span className="text-slate-500">Failed Jobs Count:</span>
                                <span className={`font-bold ${queue.failedJobs > 0 ? 'text-rose-700' : 'text-slate-900'}`}>{queue.failedJobs} Failed</span>
                            </div>
                        </div>
                    </div>

                    {/* Storage & Disk Space Capacity */}
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-900">
                                    <HardDrive className="h-4 w-4" />
                                </div>
                                <div>
                                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">STORAGE TELEMETRY</span>
                                    <h3 className="font-serif text-lg font-bold text-slate-900">Disk Capacity & Usage</h3>
                                </div>
                            </div>
                        </div>

                        <div className="font-mono text-xs space-y-3">
                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-500">Storage Usage:</span>
                                    <span className="font-bold text-slate-900">{storage.usedPercentage}% Used</span>
                                </div>
                                <div className="h-3 border border-slate-900 bg-slate-100 overflow-hidden p-0.5">
                                    <div
                                        className="h-full bg-slate-900 transition-all duration-500"
                                        style={{ width: `${Math.min(storage.usedPercentage, 100)}%` }}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="text-slate-500">Free Disk Space:</span>
                                <span className="font-bold text-emerald-800">{storage.freeSpaceFormatted}</span>
                            </div>
                            <div className="flex items-center justify-between py-1">
                                <span className="text-slate-500">Total Disk Capacity:</span>
                                <span className="font-bold text-slate-900">{storage.totalSpaceFormatted}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
