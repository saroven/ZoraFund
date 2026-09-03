import { ButtonHTMLAttributes } from 'react';

export default function PrimaryButton({
    className = '',
    disabled,
    children,
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            {...props}
            className={
                `inline-flex items-center justify-center bg-slate-900 px-5 py-3 text-xs font-mono font-bold uppercase tracking-wider text-white hover:bg-slate-800 focus:outline-none transition-colors cursor-pointer ${
                    disabled ? 'opacity-30 cursor-not-allowed' : ''
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
