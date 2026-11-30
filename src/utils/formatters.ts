export type DecimalInput = { $numberDecimal: string } | string | number | undefined | null;

export function parseDecimalValue(val: DecimalInput): number {
    if (val === undefined || val === null) return 0;
    const str = typeof val === 'object' ? val.$numberDecimal : String(val);
    const num = Number.parseFloat(str);
    return Number.isFinite(num) ? num : 0;
}

export function formatDecimalFixed(val: DecimalInput, currency = ''): string {
    if (val === undefined || val === null) {
        return currency ? `0.00 ${currency}` : '0.00';
    }
    const str = typeof val === 'object' ? val.$numberDecimal : String(val);
    const num = Number.parseFloat(str);
    const formatted = Number.isNaN(num) ? str : num.toFixed(2);
    return currency ? `${formatted} ${currency}` : formatted;
}

export function formatCurrencyAmount(val: DecimalInput): string {
    return parseDecimalValue(val).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export function formatDateShort(isoDate?: string | null): string {
    if (!isoDate) return '—';
    try {
        const date = new Date(isoDate);
        if (Number.isNaN(date.getTime())) return isoDate;
        return date.toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return isoDate;
    }
}

export function formatDateTime(isoDate?: string | null, includeSeconds = false): string {
    if (!isoDate) return '—';
    try {
        const date = new Date(isoDate);
        if (Number.isNaN(date.getTime())) return isoDate;
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            ...(includeSeconds ? { second: '2-digit' } : {}),
        });
    } catch {
        return isoDate;
    }
}

export function maskCardNumber(cardNumber?: string | null): string {
    if (!cardNumber) return '•••• •••• •••• ••••';
    const cleaned = cardNumber.replace(/\s+/g, '');
    return `${cleaned.slice(0, 4)} •••• •••• ••••`;
}

export function maskTransactionId(transactionId?: string | null): string {
    if (!transactionId) return '—';
    if (transactionId.length <= 8) return transactionId;
    return `${transactionId.slice(0, 4)}••••${transactionId.slice(-4)}`;
}

export function formatTransactionLabel(value?: string | null): string {
    if (!value) return '—';
    return value
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function isNotFoundError(isError: boolean, error: unknown): boolean {
    if (!isError || !error || typeof error !== 'object') return false;
    const err = error as { status?: unknown; data?: unknown };
    if (err.status !== 404) return false;
    if (typeof err.data === 'object' && err.data !== null && 'status' in err.data) {
        return (err.data as { status?: unknown }).status === 'NOT_FOUND';
    }
    return true;
}

export function extractApiErrorMessage(err: unknown, fallback: string): string {
    if (!err || typeof err !== 'object') return fallback;
    const e = err as { data?: { message?: unknown }; message?: unknown };
    if (Array.isArray(e.data?.message) && typeof e.data?.message[0] === 'string') {
        return e.data.message[0];
    }
    if (typeof e.data?.message === 'string' && e.data.message.trim().length > 0) {
        return e.data.message;
    }
    if (typeof e.message === 'string' && e.message.trim().length > 0) {
        return e.message;
    }
    return fallback;
}
