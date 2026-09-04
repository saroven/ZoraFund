import { InputHTMLAttributes } from 'react';

export default function Checkbox({
    className = '',
    ...props
}: InputHTMLAttributes<HTMLInputElement>) {
    return (
        <input
            {...props}
            type="checkbox"
            className={
                'rounded-xs border-slate-300 text-slate-900 shadow-2xs focus:ring-slate-900 focus:ring-offset-1 transition-colors cursor-pointer ' +
                className
            }
        />
    );
}
