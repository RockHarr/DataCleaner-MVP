import { CleaningOptions } from './types';

export function cleanText(value: string, options: CleaningOptions): string {
    if (!value) return '';

    let cleaned = value;

    if (options.trim) {
        cleaned = cleaned.trim();
    }

    if (options.collapseSpaces) {
        cleaned = cleaned.replace(/\s+/g, ' ');
    }

    if (options.removeHangingPunctuation) {
        // Remove trailing dots, commas, etc if they are at the very end
        cleaned = cleaned.replace(/[.,;:]+$/, '');
    }

    // Name Normalization is NOT applied here intentionally.
    // It should be applied only to specific columns (names) by the caller using `normalizeName`.

    return cleaned;
}

export function normalizeName(value: string): string {
    if (!value) return '';

    // Split by space, lowercase everything, then capitalize first letter
    return value
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}
