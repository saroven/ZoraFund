import AdminLayout from '@/Layouts/AdminLayout';
import { Head } from '@inertiajs/react';
import { Database, Cpu, HardDrive, Layers, AlertTriangle } from 'lucide-react';
import { WidgetShell, WidgetRow } from '@/Components/Dashboard/WidgetParts';
import { AdminKpi } from '@/Components/Admin/AdminWidgets';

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
                    <AdminKpi
                        label="DATABASE STATUS"
                        value={database.status.toUpperCase()}
                        sub={`Driver: ${database.driver} (${database.dbSize})`}
                        icon={Database}
                        valueTone={database.status === 'connected' ? 'text-emerald-800' : 'text-rose-800'}
                    />
                    <AdminKpi label="FAILED QUEUE JOBS" value={queue.failedJobs} sub={`Pending: ${queue.pendingJobs} Jobs`} icon={AlertTriangle} valueTone={queue.failedJobs > 0 ? 'text-rose-800' : 'text-slate-900'} />
                    <AdminKpi label="RUNTIME ENGINE" value={`PHP ${runtime.phpVersion.split('-')[0]}`} sub={`Laravel v${runtime.laravelVersion} (${runtime.environment})`} icon={Cpu} />
                    <AdminKpi label="DISK STORAGE USAGE" value={`${storage.usedPercentage}%`} sub={`Free: ${storage.freeSpaceFormatted}`} icon={HardDrive} />
                </div>

                {/* Telemetry Detail Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <WidgetShell
                        eyebrow="DATA ENGINE"
                        title="Database Architecture"
                        actionNode={
                            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border ${
                                database.status === 'connected' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-rose-300 bg-rose-50 text-rose-900'
                            }`}>
                                {database.status}
                            </span>
                        }
                    >
                        <div className="space-y-3">
                            <WidgetRow icon={Database} label="Database Driver" value={`${database.driver} (${database.connection})`} />
                            <WidgetRow icon={Database} label="Database Size" value={database.dbSize} />
                            <WidgetRow icon={Database} label="Public Schema Tables" value={`${database.tableCount} Tables`} />
                        </div>
                    </WidgetShell>

                    <WidgetShell
                        eyebrow="RUNTIME ENVIRONMENT"
                        title="PHP & Framework Stack"
                        actionNode={
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border border-slate-300 text-slate-900 bg-slate-100">
                                {runtime.environment}
                            </span>
                        }
                    >
                        <div className="space-y-3">
                            <WidgetRow icon={Cpu} label="PHP Version" value={runtime.phpVersion} />
                            <WidgetRow icon={Cpu} label="Laravel Framework" value={`v${runtime.laravelVersion}`} />
                            <WidgetRow
                                icon={Cpu}
                                label="Debug Mode"
                                value={runtime.debugMode ? 'ENABLED (DEBUG)' : 'DISABLED (SECURE)'}
                                valueTone={runtime.debugMode ? 'text-amber-800' : 'text-emerald-800'}
                            />
                            <WidgetRow icon={Cpu} label="Memory Limit / OS" value={`${runtime.memoryLimit} / ${runtime.serverOs}`} />
                        </div>
                    </WidgetShell>

                    <WidgetShell eyebrow="BACKGROUND & DRIVERS" title="Queue & Cache Drivers">
                        <div className="space-y-3">
                            <WidgetRow icon={Layers} label="Queue Connection" value={queue.queueDriver.toUpperCase()} />
                            <WidgetRow icon={Layers} label="Cache / Session Driver" value={`${queue.cacheDriver.toUpperCase()} / ${queue.sessionDriver.toUpperCase()}`} />
                            <WidgetRow icon={Layers} label="Pending Queue Jobs" value={`${queue.pendingJobs} Jobs`} />
                            <WidgetRow
                                icon={Layers}
                                label="Failed Jobs Count"
                                value={`${queue.failedJobs} Failed`}
                                valueTone={queue.failedJobs > 0 ? 'text-rose-700' : 'text-slate-900'}
                            />
                        </div>
                    </WidgetShell>

                    <WidgetShell eyebrow="STORAGE TELEMETRY" title="Disk Capacity & Usage">
                        <div className="space-y-3">
                            <WidgetRow
                                icon={HardDrive}
                                label="Storage Usage"
                                value={`${storage.usedPercentage}% Used`}
                                bar={{ pct: storage.usedPercentage, colorStyle: '#0f172a' }}
                                barLabel="Disk storage usage"
                            />
                            <WidgetRow icon={HardDrive} label="Free Disk Space" value={storage.freeSpaceFormatted} valueTone="text-emerald-800" />
                            <WidgetRow icon={HardDrive} label="Total Disk Capacity" value={storage.totalSpaceFormatted} />
                        </div>
                    </WidgetShell>
                </div>
            </div>
        </AdminLayout>
    );
}
