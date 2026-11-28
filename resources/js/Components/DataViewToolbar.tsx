import { ReactNode } from 'react';
import { LayoutGrid, List, Search, X } from 'lucide-react';

interface DataViewToolbarProps {
    title?: string;
    subtitle?: string;
    searchable?: boolean;
    searchValue?: string;
    onSearchChange?: (val: string) => void;
    searchPlaceholder?: string;
    viewMode: 'list' | 'card';
    onViewModeChange: (mode: 'list' | 'card') => void;
    actions?: ReactNode;
}

export default function DataViewToolbar({
    title,
    subtitle,
    searchable = false,
    searchValue = '',
    onSearchChange,
    searchPlaceholder = 'Search records...',
    viewMode,
    onViewModeChange,
    actions,
}: DataViewToolbarProps) {
    return (
        <div className="border border-slate-200 rounded-xl bg-white p-3 sm:p-4 space-y-3 font-sans shadow-xs">
            {/* Title & View Switcher Row */}
            {(title || subtitle) && (
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                    <div>
                        {subtitle && (
                            <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                {subtitle}
                            </span>
                        )}
                        {title && (
                            <h3 className="font-serif text-lg sm:text-2xl font-bold text-slate-900 tracking-tight">
                                {title}
                            </h3>
                        )}
                    </div>

                    {/* View Switcher Toggle */}
                    <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50 font-sans text-xs shrink-0">
                        <button
                            type="button"
                            onClick={() => onViewModeChange('list')}
                            aria-pressed={viewMode === 'list'}
                            aria-label="Switch to list view"
                            className={`px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-md flex items-center gap-1 font-semibold transition-all cursor-pointer ${
                                viewMode === 'list'
                                    ? 'bg-slate-900 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                            title="Switch to List View"
                        >
                            <List className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <span className="hidden sm:inline">List</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onViewModeChange('card')}
                            aria-pressed={viewMode === 'card'}
                            aria-label="Switch to card view"
                            className={`px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-md flex items-center gap-1 font-semibold transition-all cursor-pointer ${
                                viewMode === 'card'
                                    ? 'bg-slate-900 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                            title="Switch to Card View"
                        >
                            <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <span className="hidden sm:inline">Grid</span>
                        </button>
                    </div>
                </div>
            )}

            {/* Search Input, View Switcher & Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
                <div className="flex items-center justify-between gap-2 w-full sm:w-auto flex-1">
                    {searchable && (
                        <div className="relative flex-1 sm:w-64 md:max-w-xs font-mono text-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <input
                                type="text"
                                value={searchValue}
                                onChange={(e) => onSearchChange?.(e.target.value)}
                                placeholder={searchPlaceholder}
                                aria-label={searchPlaceholder}
                                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-9 pr-8 text-xs font-sans text-slate-900 focus:bg-white focus:border-slate-900 focus:outline-none transition-colors"
                            />
                            {searchValue && (
                                <button
                                    type="button"
                                    onClick={() => onSearchChange?.('')}
                                    aria-label="Clear search"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    )}

                    {/* View Switcher Toggle (Always visible on right) */}
                    {!title && !subtitle && (
                        <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 font-sans text-xs shrink-0">
                            <button
                                type="button"
                                onClick={() => onViewModeChange('list')}
                                aria-pressed={viewMode === 'list'}
                                aria-label="Switch to list view"
                                className={`px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer ${
                                    viewMode === 'list'
                                        ? 'bg-slate-900 text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Switch to List View"
                            >
                                <List className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">List</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onViewModeChange('card')}
                                aria-pressed={viewMode === 'card'}
                                aria-label="Switch to card view"
                                className={`px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer ${
                                    viewMode === 'card'
                                        ? 'bg-slate-900 text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Switch to Card View"
                            >
                                <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">Grid</span>
                            </button>
                        </div>
                    )}
                </div>

                {actions && (
                    <div className="flex flex-wrap items-center gap-2">
                        {actions}
                    </div>
                )}
            </div>
        </div>
    );
}
