export function formatCurrency(
    val: number,
    currency: string = 'BDT',
    locale: string = 'en-BD'
): string {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currency,
        maximumFractionDigits: 0,
    }).format(val);
}

export function formatBDT(val: number): string {
    return formatCurrency(val, 'BDT', 'en-BD');
}

export function formatLakhs(val: number): string {
    const lakhs = val / 100000;
    return `৳ ${lakhs.toLocaleString('en-BD', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}L`;
}

export function formatDisplayDate(dateStrOrObj: string | Date): string {
    if (!dateStrOrObj) return '';
    const d = typeof dateStrOrObj === 'string' ? new Date(dateStrOrObj) : dateStrOrObj;
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDisplayDateTime(dateStrOrObj: string | Date): string {
    if (!dateStrOrObj) return '';
    const d = typeof dateStrOrObj === 'string' ? new Date(dateStrOrObj) : dateStrOrObj;
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

