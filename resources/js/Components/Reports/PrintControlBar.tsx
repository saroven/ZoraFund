import { Printer, ShieldCheck } from 'lucide-react';

interface PrintControlBarProps {
    title: string;
    actionLabel?: string;
    onPrint?: () => void;
}

export default function PrintControlBar({
    title,
    actionLabel = 'Print / Save PDF',
    onPrint,
}: PrintControlBarProps) {
    const handlePrint = () => {
        if (onPrint) {
            onPrint();
        } else {
            window.print();
        }
    };

    return (
        <div className="max-w-4xl mx-auto mb-6 print:hidden flex flex-col sm:flex-row items-center justify-between gap-3 border-2 border-slate-900 bg-background p-3 font-mono text-xs">
            <div className="flex items-center gap-2 text-center sm:text-left">
                <ShieldCheck className="h-4 w-4 text-emerald-800 shrink-0" />
                <span className="font-semibold text-slate-900">{title}</span>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                    type="button"
                    onClick={handlePrint}
                    className="w-full sm:w-auto px-4 py-1.5 bg-slate-900 text-white font-bold uppercase hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer text-xs"
                >
                    <Printer className="h-3.5 w-3.5" />
                    <span>{actionLabel}</span>
                </button>
            </div>
        </div>
    );
}
