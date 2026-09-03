import { useState, ReactNode } from 'react';
import { LayoutGrid, List, Search, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { router } from '@inertiajs/react';

export interface Column<T> {
    key: string;
    header: string;
    align?: 'left' | 'center' | 'right';
    render: (item: T) => ReactNode;
    className?: string;
}

export interface PaginationProps {
    current_page: number;
    last_page: number;
    links?: any[];
}

interface DataViewProps<T> {
    data: T[];
    columns: Column<T>[];
    cardRenderer: (item: T) => ReactNode;
    keyExtractor: (item: T) => string | number;
    title?: string;
    subtitle?: string;
    searchable?: boolean;
    searchValue?: string;
    onSearchChange?: (val: string) => void;
    searchPlaceholder?: string;
    emptyMessage?: string;
    pagination?: PaginationProps;
    defaultView?: 'list' | 'card';
    headerActions?: ReactNode;
}

export default function DataView<T>({
    data = [],
    columns = [],
    cardRenderer,
    keyExtractor,
    title,
    subtitle,
    searchable = false,
    searchValue = '',
    onSearchChange,
    searchPlaceholder = 'Search records...',
    emptyMessage = 'No records found.',
    pagination,
    defaultView = 'list',
    headerActions,
}: DataViewProps<T>) {
    // Default to 'card' view on mobile screens (< 768px), otherwise 'list'
    const [viewMode, setViewMode] = useState<'list' | 'card'>(() => {
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
            return 'card';
        }
        return defaultView;
    });

    return (
        <div className="space-y-6 font-sans">
            {/* Header & Controls Toolbar */}
            <div className="border-2 border-slate-900 bg-white p-4 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Optional Title or Subtitle */}
                    {(title || subtitle) && (
                        <div>
                            {subtitle && (
                                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                    {subtitle}
                                </span>
                            )}
                            {title && (
                                <h3 className="font-serif text-2xl font-bold text-slate-900 tracking-tight">
                                    {title}
                                </h3>
                            )}
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 justify-end">
                        {/* Search Input */}
                        {searchable && (
                            <div className="relative flex-1 max-w-md font-mono text-xs">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchValue}
                                    onChange={(e) => onSearchChange?.(e.target.value)}
                                    placeholder={searchPlaceholder}
                                    className="h-10 w-full border border-slate-300 bg-[#FBFBFA] pl-10 pr-8 text-xs font-mono text-slate-900 focus:border-slate-900 focus:outline-none transition-colors"
                                />
                                {searchValue && (
                                    <button
                                        onClick={() => onSearchChange?.('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Extra Header Actions */}
                        {headerActions}

                        {/* View Switcher Toggle (List vs Card) */}
                        <div className="flex items-center border border-slate-900 font-mono text-xs self-end sm:self-auto shrink-0">
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                className={`px-3 py-2 flex items-center gap-1.5 font-bold uppercase transition-colors cursor-pointer ${
                                    viewMode === 'list'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                                title="Switch to List View"
                            >
                                <List className="h-4 w-4" />
                                <span className="hidden sm:inline">List</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('card')}
                                className={`px-3 py-2 flex items-center gap-1.5 font-bold uppercase transition-colors cursor-pointer ${
                                    viewMode === 'card'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                                title="Switch to Card View"
                            >
                                <LayoutGrid className="h-4 w-4" />
                                <span className="hidden sm:inline">Grid</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Empty State */}
            {data.length === 0 ? (
                <div className="border-2 border-slate-900 bg-white p-12 text-center space-y-3 font-mono">
                    <div className="h-12 w-12 border border-slate-900 bg-[#FBFBFA] text-slate-900 mx-auto flex items-center justify-center font-bold">
                        !
                    </div>
                    <h4 className="font-serif text-xl font-bold text-slate-900">No Records Found</h4>
                    <p className="text-xs text-slate-600 max-w-sm mx-auto font-sans">
                        {emptyMessage}
                    </p>
                </div>
            ) : viewMode === 'list' ? (
                /* List Table View */
                <div className="border-2 border-slate-900 bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-[#FBFBFA] border-b border-slate-200">
                                <tr>
                                    {columns.map((col) => (
                                        <th
                                            key={col.key}
                                            className={`px-6 py-4 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest ${
                                                col.align === 'right'
                                                    ? 'text-right'
                                                    : col.align === 'center'
                                                    ? 'text-center'
                                                    : 'text-left'
                                            } ${col.className || ''}`}
                                        >
                                            {col.header}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 font-sans">
                                {data.map((item) => (
                                    <tr
                                        key={keyExtractor(item)}
                                        className="hover:bg-[#FBFBFA] transition-colors"
                                    >
                                        {columns.map((col) => (
                                            <td
                                                key={col.key}
                                                className={`px-6 py-4 text-xs ${
                                                    col.align === 'right'
                                                        ? 'text-right'
                                                        : col.align === 'center'
                                                        ? 'text-center'
                                                        : 'text-left'
                                                } ${col.className || ''}`}
                                            >
                                                {col.render(item)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Bar */}
                    {pagination && pagination.last_page > 1 && (
                        <div className="px-6 py-4 bg-[#FBFBFA] border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                            <p className="text-slate-500">
                                PAGE <strong className="text-slate-900">{pagination.current_page}</strong> OF{' '}
                                <strong className="text-slate-900">{pagination.last_page}</strong>
                            </p>
                            {pagination.links && pagination.links.length > 0 && (
                                <div className="flex gap-2">
                                    <button
                                        disabled={pagination.current_page === 1}
                                        onClick={() =>
                                            pagination.links &&
                                            router.get(pagination.links[0].url)
                                        }
                                        className="p-2 border border-slate-300 bg-white hover:border-slate-900 disabled:opacity-30 cursor-pointer"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    <button
                                        disabled={pagination.current_page === pagination.last_page}
                                        onClick={() =>
                                            pagination.links &&
                                            router.get(
                                                pagination.links[
                                                    pagination.links.length - 1
                                                ].url
                                            )
                                        }
                                        className="p-2 border border-slate-300 bg-white hover:border-slate-900 disabled:opacity-30 cursor-pointer"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : (
                /* Card View Grid */
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {data.map((item) => (
                            <div key={keyExtractor(item)}>
                                {cardRenderer(item)}
                            </div>
                        ))}
                    </div>

                    {/* Pagination Bar for Card View */}
                    {pagination && pagination.last_page > 1 && (
                        <div className="px-6 py-4 border-2 border-slate-900 bg-white flex items-center justify-between font-mono text-xs">
                            <p className="text-slate-500">
                                PAGE <strong className="text-slate-900">{pagination.current_page}</strong> OF{' '}
                                <strong className="text-slate-900">{pagination.last_page}</strong>
                            </p>
                            {pagination.links && pagination.links.length > 0 && (
                                <div className="flex gap-2">
                                    <button
                                        disabled={pagination.current_page === 1}
                                        onClick={() =>
                                            pagination.links &&
                                            router.get(pagination.links[0].url)
                                        }
                                        className="p-2 border border-slate-300 bg-white hover:border-slate-900 disabled:opacity-30 cursor-pointer"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    <button
                                        disabled={pagination.current_page === pagination.last_page}
                                        onClick={() =>
                                            pagination.links &&
                                            router.get(
                                                pagination.links[
                                                    pagination.links.length - 1
                                                ].url
                                            )
                                        }
                                        className="p-2 border border-slate-300 bg-white hover:border-slate-900 disabled:opacity-30 cursor-pointer"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
