const UNITS = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ'] as const;

/** Размер в байтах по-человечески: «5,6 ГБ», «112 МБ». */
export function bytesLabel(bytes: number): string {
    let value = Math.max(0, bytes);
    let unit = 0;
    while (value >= 1024 && unit < UNITS.length - 1) {
        value /= 1024;
        unit += 1;
    }
    const digits = value >= 10 || unit === 0 ? 0 : 1;
    return `${value.toLocaleString('ru-RU', { maximumFractionDigits: digits })} ${UNITS[unit]}`;
}

/** Примерное число строк: «≈ 4,7 млн». */
export function rowsLabel(rows: number): string {
    if (rows >= 1_000_000) {
        return `≈ ${(rows / 1_000_000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} млн`;
    }
    if (rows >= 1_000) {
        return `≈ ${(rows / 1_000).toLocaleString('ru-RU', { maximumFractionDigits: 0 })} тыс.`;
    }
    return rows.toLocaleString('ru-RU');
}

/** Дата по Москве «26.10.2024»; пусто — прочерк. */
export function dateLabel(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('ru-RU', { timeZone: 'Europe/Moscow' });
}

/** Доля таблицы от всей базы в процентах, целым числом. */
export function sharePercent(part: number, total: number): number {
    if (total <= 0) return 0;
    return Math.round((part / total) * 100);
}

/** Подтверждение совпало с ключом (пробелы по краям не мешают). */
export function isConfirmed(input: string, target: string): boolean {
    return input.trim() === target;
}
