import { useState, useEffect, ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { router } from '@inertiajs/react';
import DataViewToolbar from './DataViewToolbar';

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
    onRowClick?: (item: T) => void;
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
    onRowClick,
}: DataViewProps<T>) {
    // Default to 'card' view on mobile screens (< 768px), otherwise 'list'
    const [userToggled, setUserToggled] = useState(false);
    const [viewMode, setViewMode] = useState<'list' | 'card'>(() => {
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
            return 'card';
        }
        return defaultView;
    });

    useEffect(() => {
        if (userToggled) return;
        const syncViewMode = () => {
            setViewMode(window.innerWidth < 768 ? 'card' : defaultView);
        };
        syncViewMode();
        window.addEventListener('resize', syncViewMode);
        return () => window.removeEventListener('resize', syncViewMode);
    }, [defaultView, userToggled]);

    const handleViewModeChange = (mode: 'list' | 'card') => {
        setUserToggled(true);
        setViewMode(mode);
    };

    const prevUrl = pagination?.links?.[0]?.url as string | null | undefined;
    const nextUrl =
        pagination?.links && pagination.links.length > 0
            ? (pagination.links[pagination.links.length - 1]?.url as string | null | undefined)
            : undefined;

    const renderPaginationControls = () => {
        if (!pagination || pagination.last_page <= 1) return null;
        return (
            <>
                <p className="text-slate-500 text-[10px] sm:text-xs">
                    PAGE <strong className="text-slate-900">{pagination.current_page}</strong> OF{' '}
                    <strong className="text-slate-900">{pagination.last_page}</strong>
                </p>
                {pagination.links && pagination.links.length > 0 && (
                    <div className="flex gap-2">
                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={pagination.current_page === 1 || !prevUrl}
                            onClick={() => prevUrl && router.get(prevUrl)}
                            className="p-1.5 sm:p-2 rounded-lg border border-slate-300 bg-white hover:border-slate-900 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-slate-900"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            aria-label="Next page"
                            disabled={pagination.current_page === pagination.last_page || !nextUrl}
                            onClick={() => nextUrl && router.get(nextUrl)}
                            className="p-1.5 sm:p-2 rounded-lg border border-slate-300 bg-white hover:border-slate-900 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-slate-900"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                )}
            </>
        );
    };

    return (
        <div className="space-y-4 font-sans">
            {/* Decoupled Toolbar Sub-component */}
            <DataViewToolbar
                title={title}
                subtitle={subtitle}
                searchable={searchable}
                searchValue={searchValue}
                onSearchChange={onSearchChange}
                searchPlaceholder={searchPlaceholder}
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                actions={headerActions}
            />

            {/* Empty State */}
            {data.length === 0 ? (
                <div className="border border-slate-200 rounded-xl bg-white p-8 sm:p-12 text-center space-y-3 shadow-xs">
                    <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 mx-auto flex items-center justify-center font-bold">
                        !
                    </div>
                    <h4 className="font-serif text-lg sm:text-xl font-bold text-slate-900">No Records Found</h4>
                    <p className="text-xs text-slate-600 max-w-sm mx-auto font-sans">
                        {emptyMessage}
                    </p>
                </div>
            ) : viewMode === 'list' ? (
                /* List Table View */
                <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-background border-b border-slate-200">
                                <tr>
                                    {columns.map((col) => (
                                        <th
                                            key={col.key}
                                            className={`px-4 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest ${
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
                                        onClick={onRowClick ? () => onRowClick(item) : undefined}
                                        tabIndex={onRowClick ? 0 : undefined}
                                        onKeyDown={
                                            onRowClick
                                                ? (e) => {
                                                      if (e.key === 'Enter' || e.key === ' ') {
                                                          e.preventDefault();
                                                          onRowClick(item);
                                                      }
                                                  }
                                                : undefined
                                        }
                                        className={`hover:bg-slate-50/80 transition-colors ${
                                            onRowClick
                                                ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-slate-900'
                                                : ''
                                        }`}
                                    >
                                        {columns.map((col) => (
                                            <td
                                                key={col.key}
                                                className={`px-4 sm:px-6 py-3 sm:py-4 text-xs ${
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
                        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-background border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                            {renderPaginationControls()}
                        </div>
                    )}
                </div>
            ) : (
                /* Card View Grid */
                <div className="space-y-4 sm:space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                        {data.map((item) => (
                            <div key={keyExtractor(item)}>
                                {cardRenderer(item)}
                            </div>
                        ))}
                    </div>

                    {/* Pagination Bar for Card View */}
                    {pagination && pagination.last_page > 1 && (
                        <div className="px-4 sm:px-6 py-3 sm:py-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between font-mono text-xs shadow-xs">
                            {renderPaginationControls()}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
