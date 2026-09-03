import { LabelHTMLAttributes } from 'react';

export default function InputLabel({
    value,
    className = '',
    children,
    ...props
}: LabelHTMLAttributes<HTMLLabelElement> & { value?: string }) {
    return (
        <label
            {...props}
            className={
                `block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5 ` +
                className
            }
        >
            {value ? value : children}
        </label>
    );
}
