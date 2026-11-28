import { useState, useRef, useEffect, useMemo, useId } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { parseDateParts, formatDisplayDate } from '@/lib/formatters';

interface DatePickerProps {
    value?: string; // Format: YYYY-MM-DD
    onChange: (date: string) => void;
    placeholder?: string;
    className?: string;
    align?: 'left' | 'right' | 'auto';
    direction?: 'auto' | 'top' | 'bottom';
}

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];



export default function DatePicker({
    value = '',
    onChange,
    placeholder = 'Select Date',
    className = '',
    align = 'auto',
    direction = 'auto',
}: DatePickerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const popoverId = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);
    const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

    // Initial calendar view date (safely parsed from ISO or YYYY-MM-DD)
    const initialParsed = parseDateParts(value);
    const now = new Date();
    const [viewYear, setViewYear] = useState(initialParsed ? initialParsed.year : now.getFullYear());
    const [viewMonth, setViewMonth] = useState(initialParsed ? initialParsed.month : now.getMonth());

    const updatePosition = () => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();

        // Measure or use realistic dimensions for popover (~340px height, ~320px width)
        const popoverHeight = popoverRef.current ? popoverRef.current.offsetHeight : 340;
        const popoverWidth = popoverRef.current ? popoverRef.current.offsetWidth : 320;

        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;

        // Vertical collision detection: flip to top if space below is insufficient and more space above
        let top: number;
        if (direction === 'top') {
            top = rect.top - popoverHeight - 6;
        } else if (direction === 'bottom') {
            top = rect.bottom + 6;
        } else {
            const hasSpaceBelow = spaceBelow >= popoverHeight;
            const hasMoreSpaceAbove = spaceAbove > spaceBelow;
            if (!hasSpaceBelow && hasMoreSpaceAbove) {
                top = rect.top - popoverHeight - 6;
            } else {
                top = rect.bottom + 6;
            }
        }

        // Clamp top within viewport bounds
        top = Math.max(8, Math.min(top, window.innerHeight - popoverHeight - 8));

        // Horizontal collision detection & alignment
        let left: number;
        if (align === 'right') {
            left = rect.right - popoverWidth;
        } else if (align === 'left') {
            left = rect.left;
        } else {
            // 'auto': align left unless it would overflow the right edge of viewport
            if (rect.left + popoverWidth > window.innerWidth - 12 && rect.right >= popoverWidth) {
                left = rect.right - popoverWidth;
            } else {
                left = rect.left;
            }
        }

        // Clamp left within viewport bounds
        left = Math.max(8, Math.min(left, window.innerWidth - popoverWidth - 8));

        setCoords({ top, left });
    };

    const handleToggle = () => {
        if (!isOpen) {
            updatePosition();
        }
        setIsOpen(!isOpen);
    };

    useEffect(() => {
        if (isOpen) {
            updatePosition();
            const raf = requestAnimationFrame(() => {
                updatePosition();
                popoverRef.current?.focus();
            });

            window.addEventListener('resize', updatePosition);
            window.addEventListener('scroll', updatePosition, true);
            return () => {
                cancelAnimationFrame(raf);
                window.removeEventListener('resize', updatePosition);
                window.removeEventListener('scroll', updatePosition, true);
            };
        }
    }, [isOpen, direction, align, viewMonth, viewYear]);

    useEffect(() => {
        if (value) {
            const parsed = parseDateParts(value);
            if (parsed) {
                setViewYear(parsed.year);
                setViewMonth(parsed.month);
            }
        }
    }, [value]);

    const years = useMemo(() => {
        const currYear = new Date().getFullYear();
        const safeYear = isNaN(viewYear) ? currYear : viewYear;
        const minYear = Math.min(safeYear - 10, currYear - 20, 2000);
        const maxYear = Math.max(safeYear + 10, currYear + 20, 2045);
        const list: number[] = [];
        for (let y = minYear; y <= maxYear; y++) {
            list.push(y);
        }
        return list;
    }, [viewYear]);

    // Click outside handler spanning trigger and portal popover
    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node;
            if (
                containerRef.current && !containerRef.current.contains(target) &&
                popoverRef.current && !popoverRef.current.contains(target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);


    // Calendar math with safety guards against NaN
    const safeYear = isNaN(viewYear) ? new Date().getFullYear() : viewYear;
    const safeMonth = isNaN(viewMonth) ? new Date().getMonth() : viewMonth;
    const firstDayIndex = new Date(safeYear, safeMonth, 1).getDay();
    const daysInMonth = new Date(safeYear, safeMonth + 1, 0).getDate();
    const prevMonthLastDate = new Date(safeYear, safeMonth, 0).getDate();

    const handlePrevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear(viewYear - 1);
        } else {
            setViewMonth(viewMonth - 1);
        }
    };

    const handleNextMonth = () => {
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear(viewYear + 1);
        } else {
            setViewMonth(viewMonth + 1);
        }
    };

    const handleSelectDay = (day: number) => {
        const m = String(viewMonth + 1).padStart(2, '0');
        const d = String(day).padStart(2, '0');
        const formatted = `${viewYear}-${m}-${d}`;
        onChange(formatted);
        setIsOpen(false);
        triggerRef.current?.focus();
    };

    const handleSelectToday = () => {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        onChange(`${y}-${m}-${d}`);
        setViewYear(y);
        setViewMonth(now.getMonth());
        setIsOpen(false);
        triggerRef.current?.focus();
    };

    const handleClear = () => {
        onChange('');
        setIsOpen(false);
    };

    // Construct grid cells
    const calendarDays = [];

    // Previous month padding days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
        calendarDays.push({
            day: prevMonthLastDate - i,
            isCurrentMonth: false,
            key: `prev-${i}`
        });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
        calendarDays.push({
            day: i,
            isCurrentMonth: true,
            key: `curr-${i}`
        });
    }

    // Next month padding days to fill 35 or 42 grid cells
    const totalCells = calendarDays.length > 35 ? 42 : 35;
    const nextDaysNeeded = totalCells - calendarDays.length;
    for (let i = 1; i <= nextDaysNeeded; i++) {
        calendarDays.push({
            day: i,
            isCurrentMonth: false,
            key: `next-${i}`
        });
    }

    // Check if a day is currently selected
    const isDaySelected = (day: number) => {
        if (!value) return false;
        const parsed = parseDateParts(value);
        if (!parsed) return false;
        return parsed.year === viewYear && parsed.month === viewMonth && parsed.day === day;
    };

    // Check if day is today
    const isToday = (day: number) => {
        const now = new Date();
        return (
            now.getFullYear() === viewYear &&
            now.getMonth() === viewMonth &&
            now.getDate() === day
        );
    };

    const portalTarget =
        typeof document !== 'undefined'
            ? (triggerRef.current?.closest('[role="dialog"]') as HTMLElement | null) || document.body
            : null;

    return (
        <div
            ref={containerRef}
            className={`relative ${className.includes('w-full') ? 'flex' : 'inline-flex'} items-center h-9 border border-slate-300 bg-white hover:border-slate-900 focus-within:border-slate-900 transition-colors font-mono text-xs ${className}`}
        >
            {/* Input Trigger */}
            <div
                ref={triggerRef}
                role="combobox"
                tabIndex={0}
                onClick={handleToggle}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleToggle();
                    } else if (e.key === 'Escape') {
                        setIsOpen(false);
                    }
                }}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                aria-controls={popoverId}
                aria-label={`Select date, current value: ${value ? formatDisplayDate(value) : 'none'}`}
                className={`flex-1 min-w-0 h-full text-left px-3 ${value ? 'pr-1' : ''} flex items-center gap-2 cursor-pointer focus:outline-none select-none`}
            >
                <CalendarIcon className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span className={`flex-1 truncate ${value ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
                    {value ? formatDisplayDate(value) : placeholder}
                </span>
            </div>

            {value ? (
                <button
                    type="button"
                    onClick={handleClear}
                    className="pr-2.5 pl-1 h-full flex items-center text-slate-400 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
                    title="Clear Date"
                    aria-label="Clear Date"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            ) : null}

            {/* Flatpickr-Style Editorial Calendar Popover rendered via React Portal */}
            {isOpen && portalTarget && createPortal(
                <div
                    id={popoverId}
                    ref={popoverRef}
                    tabIndex={-1}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Date picker calendar"
                    style={{
                        position: 'fixed',
                        top: `${coords.top}px`,
                        left: `${coords.left}px`,
                        zIndex: 99999,
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                            e.stopPropagation();
                            setIsOpen(false);
                            triggerRef.current?.focus();
                        }
                    }}
                    className="w-72 sm:w-80 max-w-[calc(100vw-1rem)] border-2 border-slate-900 bg-white p-4 sm:p-5 shadow-2xl font-mono text-xs text-slate-900 space-y-3 select-none animate-in fade-in zoom-in-95 duration-100 focus:outline-none"
                >
                    {/* Month & Year Navigation Bar */}
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                        <button
                            type="button"
                            onClick={handlePrevMonth}
                            className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer border border-transparent hover:border-slate-300"
                            title="Previous Month"
                            aria-label="Previous Month"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>

                        <div className="flex items-center gap-1.5 font-mono">
                            {/* Month Dropdown */}
                            <select
                                value={viewMonth}
                                onChange={(e) => setViewMonth(Number(e.target.value))}
                                className="form-select-xs hover:border-slate-900"
                                aria-label="Select Month"
                            >
                                {MONTH_NAMES.map((name, idx) => (
                                    <option key={name} value={idx}>
                                        {name}
                                    </option>
                                ))}
                            </select>

                            {/* Year Dropdown */}
                            <select
                                value={viewYear}
                                onChange={(e) => setViewYear(Number(e.target.value))}
                                className="form-select-xs hover:border-slate-900"
                                aria-label="Select Year"
                            >
                                {years.map((y) => (
                                    <option key={y} value={y}>
                                        {y}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="button"
                            onClick={handleNextMonth}
                            className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer border border-transparent hover:border-slate-300"
                            title="Next Month"
                            aria-label="Next Month"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Day Names Header */}
                    <div className="grid grid-cols-7 text-center font-bold text-[10px] text-slate-600">
                        {DAY_NAMES.map((name) => (
                            <div key={name} className="py-1">
                                {name}
                            </div>
                        ))}
                    </div>

                    {/* Calendar Days Grid */}
                    <div className="grid grid-cols-7 gap-1 text-center">
                        {calendarDays.map((cell) => {
                            if (!cell.isCurrentMonth) {
                                return (
                                    <div
                                        key={cell.key}
                                        className="py-1 text-slate-400 select-none text-[11px]"
                                    >
                                        {cell.day}
                                    </div>
                                );
                            }

                            const selected = isDaySelected(cell.day);
                            const today = isToday(cell.day);

                            return (
                                <button
                                    key={cell.key}
                                    type="button"
                                    onClick={() => handleSelectDay(cell.day)}
                                    aria-label={`${cell.day} ${MONTH_NAMES[viewMonth]} ${viewYear}`}
                                    aria-pressed={selected}
                                    className={`py-1 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                                        selected
                                            ? 'bg-slate-900 text-white font-bold'
                                            : today
                                            ? 'border border-slate-900 text-slate-900 font-bold hover:bg-slate-900 hover:text-white'
                                            : 'hover:bg-slate-100 text-slate-900'
                                    }`}
                                >
                                    {cell.day}
                                </button>
                            );
                        })}
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-[11px] font-bold">
                        <button
                            type="button"
                            onClick={handleClear}
                            className="text-slate-500 hover:text-slate-900 hover:underline uppercase cursor-pointer"
                        >
                            Clear
                        </button>
                        <button
                            type="button"
                            onClick={handleSelectToday}
                            className="text-slate-900 hover:underline uppercase cursor-pointer"
                        >
                            Today
                        </button>
                    </div>
                </div>,
                portalTarget
            )}
        </div>
    );
}
