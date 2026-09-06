import { forwardRef, SelectHTMLAttributes } from 'react';

export interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
}

interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
    options?: SelectOption[];
}

export default forwardRef(function SelectInput(
    { className = '', children, options, ...props }: SelectInputProps,
    ref: any
) {
    return (
        <select
            {...props}
            ref={ref}
            className={
                'w-full border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:bg-white focus:border-slate-900 outline-none transition-colors cursor-pointer rounded-none appearance-none bg-[url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%230F172A%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")] bg-[length:9px_9px] bg-[right_12px_center] bg-no-repeat pr-8 ' +
                className
            }
        >
            {options
                ? options.map((opt) => (
                      <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                          {opt.label}
                      </option>
                  ))
                : children}
        </select>
    );
});
