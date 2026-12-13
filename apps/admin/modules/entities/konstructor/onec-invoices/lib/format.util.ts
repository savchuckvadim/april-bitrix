const RUB = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

/** Сумма в рублях с копейками; пусто — прочерк. */
export const formatRub = (value: number | null | undefined): string =>
    value == null || !Number.isFinite(value) ? '—' : `${RUB.format(value)} ₽`;

/**
 * День из `yyyy-MM-dd` (или начала ISO-строки) → `dd.MM.yyyy` без перевода
 * через Date: дата документа не должна съезжать на сутки из-за пояса.
 */
export const formatDay = (value: string | null | undefined): string => {
    if (!value) return '—';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    return match ? `${match[3]}.${match[2]}.${match[1]}` : value;
};
