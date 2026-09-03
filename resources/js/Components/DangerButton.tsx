import { ButtonHTMLAttributes } from 'react';

export default function DangerButton({
    className = '',
    disabled,
    children,
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            {...props}
            className={
                `inline-flex items-center justify-center border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider text-rose-900 hover:bg-rose-100 focus:outline-none transition-colors cursor-pointer ${
                    disabled ? 'opacity-30 cursor-not-allowed' : ''
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
