/*
 * Быстрый ввод времени с клавиатуры (режим `quickInput` у TimePicker).
 *
 * Менеджер печатает только цифры — двоеточие ставится само: `11` → `11:`,
 * затем `03` → `11:03`. Первая цифра 3–9 — это уже час (`9` → `09:`),
 * первая цифра минут 6–9 — уже минуты (`11:7` → `11:07`). Вставка и ввод с
 * любым привычным разделителем (`11.03`, `11,03`, `11 03`, `11-03`, `1103`,
 * `11:3`) сводятся к `ЧЧ:ММ`. Чистые функции — без React, чтобы проверять
 * их тестами отдельно от компонента.
 */

/** Разделители, которыми люди отделяют часы от минут. */
const SEPARATOR = /[:.,\-\s]/;
/** Всё, кроме цифр и разделителей, из ввода выбрасывается. */
const NOT_TIME_CHAR = /[^\d:.,\-\s]/g;
const NOT_DIGIT = /\D/g;
const LEADING_SEPARATORS = /^[:.,\-\s]+/;
const COMPLETE_TIME = /^\d{2}:\d{2}$/;
const COMMITTABLE_TIME = /^(\d{2}):(\d{1,2})$/;

const MAX_HOUR = 23;
const MAX_MINUTE = 59;

interface HourSplit {
    /** Час: две цифры, если он уже понятен; одна — если ещё нет. */
    hour: string;
    /** Час определён — пора ставить двоеточие. */
    done: boolean;
    /** Цифры, ушедшие в минуты. */
    rest: string;
}

/**
 * Отделяет час от цифр. `separatorTyped` — после цифр часа стоит
 * разделитель: одна цифра тогда тоже законченный час (`1:` → `01`).
 */
const splitHour = (digits: string, separatorTyped: boolean): HourSplit => {
    const first = digits.charAt(0);
    if (!first) return { hour: '', done: false, rest: '' };
    // Часа 30+ не бывает: 3–9 — это уже `03`–`09`.
    if (Number(first) > 2) {
        return { hour: `0${first}`, done: true, rest: digits.slice(1) };
    }
    if (digits.length === 1) {
        return separatorTyped
            ? { hour: `0${first}`, done: true, rest: '' }
            : { hour: first, done: false, rest: '' };
    }
    const twoDigits = digits.slice(0, 2);
    if (Number(twoDigits) <= MAX_HOUR) {
        return { hour: twoDigits, done: true, rest: digits.slice(2) };
    }
    // `25` — не час: значит `02`, а `5` — начало минут.
    return { hour: `0${first}`, done: true, rest: digits.slice(1) };
};

/** Минуты: не больше двух цифр; первая 6–9 — уже `06`–`09`. */
const maskMinutes = (digits: string): string => {
    const first = digits.charAt(0);
    if (!first) return '';
    if (Number(first) > 5) return `0${first}`;
    return digits.slice(0, 2);
};

/**
 * Маска при наборе/вставке: из сырого текста поля — строка вида
 * `''`, `1`, `11:`, `11:0`, `11:03`.
 */
export const maskTimeInput = (raw: string): string => {
    const cleaned = raw
        .replace(NOT_TIME_CHAR, '')
        .replace(LEADING_SEPARATORS, '');
    const separatorIndex = cleaned.search(SEPARATOR);
    const hasSeparator = separatorIndex !== -1;
    const head = hasSeparator ? cleaned.slice(0, separatorIndex) : cleaned;
    const tail = hasSeparator
        ? cleaned.slice(separatorIndex + 1).replace(NOT_DIGIT, '')
        : '';

    const { hour, done, rest } = splitHour(head, hasSeparator);
    if (!done) return hour;
    return `${hour}:${maskMinutes(rest + tail)}`;
};

/**
 * Следующее значение поля после правки. Стирание не дописывает двоеточие
 * обратно: Backspace по `11:` уносит и двоеточие, и цифру перед ним (`1`),
 * иначе маска тут же вернула бы `11:` и стереть было бы нельзя.
 */
export const nextTimeDraft = (
    previous: string,
    raw: string,
    isDeletion: boolean,
): string => {
    if (!isDeletion) return maskTimeInput(raw);
    if (previous.endsWith(':') && raw === previous.slice(0, -1)) {
        return raw.slice(0, -1);
    }
    return raw.replace(/[^\d:]/g, '');
};

/** Набрано полное время `ЧЧ:ММ` — его можно применять, не дожидаясь Enter. */
export const isCompleteTime = (draft: string): boolean =>
    COMPLETE_TIME.test(draft);

/**
 * Окончательный разбор (Enter, уход из поля): `ЧЧ:ММ` или `null`, если
 * время неполное/неверное. Одна цифра минут допустима (`11:3` → `11:03`).
 */
export const parseTimeInput = (raw: string): string | null => {
    const match = COMMITTABLE_TIME.exec(maskTimeInput(raw));
    if (!match) return null;
    const [, hours = '', minutes = ''] = match;
    if (Number(hours) > MAX_HOUR || Number(minutes) > MAX_MINUTE) return null;
    return `${hours}:${minutes.padStart(2, '0')}`;
};
