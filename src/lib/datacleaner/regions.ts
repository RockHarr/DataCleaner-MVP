import { RawRow, RegionOptions, SummaryStats } from './types';

// Official Chilean Regions (short list for MVP)
export const CHILE_REGIONS = [
    "Arica y Parinacota",
    "Tarapacá",
    "Antofagasta",
    "Atacama",
    "Coquimbo",
    "Valparaíso",
    "Metropolitana de Santiago",
    "Libertador General Bernardo O'Higgins",
    "Maule",
    "Ñuble",
    "Biobío",
    "La Araucanía",
    "Los Ríos",
    "Los Lagos",
    "Aysén del General Carlos Ibáñez del Campo",
    "Magallanes y de la Antártica Chilena"
];

// Map for normalization (common variations -> official name)
const REGION_MAP: Record<string, string> = {
    "arica": "Arica y Parinacota",
    "tarapaca": "Tarapacá",
    "antofagasta": "Antofagasta",
    "atacama": "Atacama",
    "coquimbo": "Coquimbo",
    "valparaiso": "Valparaíso",
    "v region": "Valparaíso",
    "metropolitana": "Metropolitana de Santiago",
    "rm": "Metropolitana de Santiago",
    "santiago": "Metropolitana de Santiago",
    "ohiggins": "Libertador General Bernardo O'Higgins",
    "o'higgins": "Libertador General Bernardo O'Higgins",
    "vi region": "Libertador General Bernardo O'Higgins",
    "maule": "Maule",
    "nuble": "Ñuble",
    "biobio": "Biobío",
    "bio bio": "Biobío",
    "araucania": "La Araucanía",
    "los rios": "Los Ríos",
    "los lagos": "Los Lagos",
    "aysen": "Aysén del General Carlos Ibáñez del Campo",
    "magallanes": "Magallanes y de la Antártica Chilena"
};

/**
 * Calculates the Levenshtein distance between two strings.
 */
function levenshteinDistance(a: string, b: string): number {
    const matrix = [];

    // Increment along the first column of each row
    for (let i = 0; i <= b.length; i++) {
        matrix[i] = [i];
    }

    // Increment each column in the first row
    for (let j = 0; j <= a.length; j++) {
        matrix[0][j] = j;
    }

    // Fill in the rest of the matrix
    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1, // substitution
                    Math.min(
                        matrix[i][j - 1] + 1, // insertion
                        matrix[i - 1][j] + 1 // deletion
                    )
                );
            }
        }
    }

    return matrix[b.length][a.length];
}

export function normalizeRegion(value: string): string | null {
    if (!value) return null;

    const lower = value.trim().toLowerCase()
        .replace(/\./g, '') // remove dots
        .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // remove accents for matching

    // 1. Try exact matches first
    // 2. Try simple inclusion (substring)
    // 3. Try fuzzy match

    let bestMatch = null;
    let minDistance = Infinity;

    // Check against keys in REGION_MAP
    for (const key in REGION_MAP) {
        if (lower.includes(key)) {
             // If there are multiple matches, we might want the longest key that matches?
             // e.g. "bio" vs "bio bio"
             // But currently keys are distinct enough.
             // We return immediately on first inclusion match in the original code.
             // Let's improve: if exact match, return immediately.
             if (lower === key) return REGION_MAP[key];

             // If inclusion, keep track but maybe there is a better one?
             // Actually, if it includes the key, it's a very strong signal.
             return REGION_MAP[key];
        }

        // Fuzzy match calculation
        const distance = levenshteinDistance(lower, key);
        // Threshold: allow some errors.
        // For short words (e.g. "rm"), distance must be very small (0).
        // For longer words, we can allow 1 or 2 edits.

        const allowedErrors = key.length <= 3 ? 0 : Math.floor(key.length / 4) + 1;

        if (distance <= allowedErrors && distance < minDistance) {
            minDistance = distance;
            bestMatch = REGION_MAP[key];
        }
    }

    if (bestMatch) return bestMatch;

    return null;
}

export function processRegions(
    rows: RawRow[],
    regionColumn: string,
    options: RegionOptions
): { rows: RawRow[], stats: Partial<SummaryStats> } {

    const stats = {
        unknownRegion: 0,
        emptyRegion: 0
    };

    const processedRows = rows.map(row => {
        const rawRegion = row[regionColumn];

        if (!rawRegion || !rawRegion.trim()) {
            stats.emptyRegion++;
            return row;
        }

        const normalized = normalizeRegion(rawRegion);

        if (normalized) {
            if (options.normalize) {
                return { ...row, [regionColumn]: normalized };
            }
        } else {
            stats.unknownRegion++;
            if (options.flagUnknown) {
                // We could mark it, but RawRow is string->string. 
                // Maybe prepend "[UNKNOWN] "? For MVP let's just count them.
            }
        }

        return row;
    });

    return { rows: processedRows, stats };
}
