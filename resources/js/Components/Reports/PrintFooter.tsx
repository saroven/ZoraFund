interface PrintFooterProps {
    assuranceText?: string;
    signeeLabel?: string;
}

export default function PrintFooter({
    assuranceText = 'This document represents an audited financial statement snapshot generated directly from the Personal Wealth System.',
    signeeLabel = 'Authorized Signature / Account Holder',
}: PrintFooterProps) {
    return (
        <div className="pt-6 border-t-2 border-slate-900 mt-8 space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 font-mono text-[10px]">
                <div className="max-w-md text-slate-500 leading-relaxed">
                    <p className="font-semibold text-slate-700 uppercase tracking-wider mb-0.5">System Audit Verification</p>
                    <p>{assuranceText}</p>
                </div>
                <div className="w-64 pt-8 border-t border-slate-900 text-center shrink-0">
                    <span className="block font-bold text-slate-900 uppercase tracking-wide">{signeeLabel}</span>
                    <span className="text-[9px] text-slate-500 block mt-1">Date: _________________________</span>
                </div>
            </div>
            <div className="text-center font-mono text-[8px] text-slate-400 border-t border-slate-200 pt-2">
                ZoraFund Encrypted Ledger • Official Document • Valid Without Seal
            </div>
        </div>
    );
}
