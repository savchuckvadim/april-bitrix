/**
 * Срок договора в месяцах: счёт по датам «Действие договора с / по» и выбор
 * источника срока. Чистые функции без стора; даты — строки `yyyy-MM-dd`
 * (значение input[type=date] и поля сделки), часовых поясов в счёте нет.
 *
 * Правило счёта: дата «по» входит в договор. Месяц периода заканчивается за
 * день до одноимённого числа следующего месяца (с 15.11 первый месяц
 * заканчивается 14.12), у начала с 1-го числа — в последний день месяца
 * (01.11.2026–31.10.2027 это ровно 12 месяцев). Если после целых месяцев
 * остаются дни, неполный месяц округляется вверх до целого.
 */

/** Верхняя граница срока: всё, что длиннее, считается ошибкой ввода. */
export const MAX_CONTRACT_MONTHS = 600;

const MS_PER_DAY = 86_400_000;
const MIN_YEAR = 1900;
const MAX_YEAR = 2200;

interface DateParts {
    year: number;
    month: number;
    day: number;
}

/** Целое число суток от эпохи для даты без времени. */
const dayNumber = ({ year, month, day }: DateParts): number => Math.round(Date.UTC(year, month - 1, day) / MS_PER_DAY);

const daysInMonth = (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** `yyyy-MM-dd` → части даты; пусто, мусор и несуществующая дата (30.02) — null. */
const parseIsoDate = (iso: string): DateParts | null => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
    if (!match) return null;
    const parts: DateParts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
    if (parts.year < MIN_YEAR || parts.year > MAX_YEAR || parts.month < 1 || parts.month > 12) return null;
    return parts.day >= 1 && parts.day <= daysInMonth(parts.year, parts.month) ? parts : null;
};

/** Последний день `months`-го месяца периода, начавшегося в `from` (сутки от эпохи). */
const periodEnd = (from: DateParts, months: number): number => {
    if (months === 0) return dayNumber(from) - 1;
    const target = from.year * 12 + (from.month - 1) + months;
    const year = Math.floor(target / 12);
    const month = (target % 12) + 1;
    if (from.day === 1) {
        // период с 1-го числа заканчивается в последний день предыдущего месяца
        const lastYear = month === 1 ? year - 1 : year;
        const lastMonth = month === 1 ? 12 : month - 1;
        return dayNumber({ year: lastYear, month: lastMonth, day: daysInMonth(lastYear, lastMonth) });
    }
    return dayNumber({ year, month, day: Math.min(from.day - 1, daysInMonth(year, month)) });
};

export interface ContractDatesTerm {
    /** Срок в месяцах: целые месяцы плюс один за неполный остаток */
    months: number;
    /** Целых месяцев в периоде */
    fullMonths: number;
    /** Дней сверх целых месяцев; больше нуля — неполный месяц округлён вверх */
    extraDays: number;
}

/**
 * Срок по датам договора. Нет одной из дат, дата неверна, «с» позже «по» или
 * срок больше MAX_CONTRACT_MONTHS — null.
 */
export const monthsBetweenDates = (startIso: string, endIso: string): ContractDatesTerm | null => {
    const from = parseIsoDate(startIso);
    const to = parseIsoDate(endIso);
    if (!from || !to) return null;
    const last = dayNumber(to);
    if (last < dayNumber(from)) return null;

    let fullMonths = 0;
    while (fullMonths < MAX_CONTRACT_MONTHS && periodEnd(from, fullMonths + 1) <= last) fullMonths += 1;
    if (fullMonths >= MAX_CONTRACT_MONTHS) return null;

    const extraDays = last - periodEnd(from, fullMonths);
    return { months: fullMonths + (extraDays > 0 ? 1 : 0), fullMonths, extraDays };
};

/** Срок из строки ввода: целое от 1 до MAX_CONTRACT_MONTHS; пусто и мусор — null. */
export const parseMonthsInput = (raw: string): number | null => {
    const text = raw.trim();
    if (!/^\d{1,3}$/.test(text)) return null;
    const months = Number(text);
    return months >= 1 && months <= MAX_CONTRACT_MONTHS ? months : null;
};

/** Целое число месяцев из количества товара: дробное округляется, меньше единицы — null. */
export const monthsFromQuantity = (quantityMonths: number): number | null => {
    if (!Number.isFinite(quantityMonths)) return null;
    const months = Math.round(quantityMonths);
    return months >= 1 && months <= MAX_CONTRACT_MONTHS ? months : null;
};

/** Откуда взят срок договора. */
export type ContractTermSource = 'dates' | 'form' | 'quantity';

/** Что не так с датами, когда по ним срок не посчитан. */
export type ContractDatesProblem = 'incomplete' | 'invalid';

export interface ContractTermInput {
    /** Действие договора с, `yyyy-MM-dd` */
    start: string;
    /** Действие договора по, `yyyy-MM-dd` */
    end: string;
    /** Поле формы договора «Количество месяцев действия договора»; null — поля в форме нет */
    formMonths: string | null;
    /** Срок по количеству товара главной строки (количество × месяцев договора) */
    quantityMonths: number;
}

export interface ContractTerm {
    months: number;
    source: ContractTermSource;
    /** Расчёт по датам: есть, когда source = dates */
    dates: ContractDatesTerm | null;
    /** Даты заданы, но срок по ним не получился (источником стал следующий по порядку) */
    datesProblem: ContractDatesProblem | null;
}

/**
 * Срок договора бюджетной организации. Порядок источников: даты договора →
 * поле формы «Количество месяцев действия договора» → количество товара
 * главной строки. Ни один не подошёл — null.
 */
export const resolveContractTerm = (input: ContractTermInput): ContractTerm | null => {
    const hasStart = input.start.trim() !== '';
    const hasEnd = input.end.trim() !== '';
    const dates = hasStart && hasEnd ? monthsBetweenDates(input.start, input.end) : null;
    if (dates) return { months: dates.months, source: 'dates', dates, datesProblem: null };

    const datesProblem: ContractDatesProblem | null = hasStart && hasEnd ? 'invalid' : hasStart || hasEnd ? 'incomplete' : null;
    const fromForm = input.formMonths === null ? null : parseMonthsInput(input.formMonths);
    if (fromForm !== null) return { months: fromForm, source: 'form', dates: null, datesProblem };

    const fromQuantity = monthsFromQuantity(input.quantityMonths);
    return fromQuantity === null
        ? null
        : { months: fromQuantity, source: 'quantity', dates: null, datesProblem };
};
