import { digitsOf, isValidInn } from '@/modules/shared/lib/inn-validate.util';
import { RQ_ITEM_CODE, RQ_TYPE, type RqItem } from '../model/types';

/** Как читать результат проверки: ошибка, ввод ещё идёт, всё сходится. */
export type RqInnCheckTone = 'error' | 'pending' | 'ok';

export interface RqInnCheck {
    tone: RqInnCheckTone;
    text: string;
}

interface InnRule {
    /** Сколько цифр в ИНН. */
    length: number;
    /** Чей ИНН, для текста ошибки. */
    owner: string;
}

/** ИНН по типу реквизита: 10 цифр у организаций, 12 у ИП и физлиц. */
const INN_RULE: Partial<Record<RQ_TYPE, InnRule>> = {
    [RQ_TYPE.ORGANIZATION]: { length: 10, owner: 'организации' },
    [RQ_TYPE.BUDGET]: { length: 10, owner: 'организации' },
    [RQ_TYPE.IP]: { length: 12, owner: 'ИП' },
    [RQ_TYPE.FIZ]: { length: 12, owner: 'физлица' },
};

/** Длина ИНН вообще: 10 цифр у юрлица, 12 у ИП и физлица. */
const ANY_INN_LENGTHS = [10, 12];

const ONLY_DIGITS = 'В ИНН бывают только цифры';
const CHECKSUM_ERROR = 'ИНН не сходится по контрольной сумме: проверьте цифры';
const CHECKSUM_OK = 'Контрольная сумма сходится';

const lengthText = (rule: InnRule | undefined, count: number, verb: string): string =>
    rule
        ? `В ИНН ${rule.owner} ${rule.length} цифр, ${verb} ${count}`
        : `В ИНН 10 или 12 цифр, ${verb} ${count}`;

const checksumCheck = (digits: string): RqInnCheck =>
    isValidInn(digits) ? { tone: 'ok', text: CHECKSUM_OK } : { tone: 'error', text: CHECKSUM_ERROR };

/**
 * Проверка ИНН по мере ввода: посторонние знаки, число цифр под тип реквизита,
 * контрольная сумма. Пустое значение проверять нечего — null. Со счётом уходит
 * только ИНН с верной контрольной суммой (`invoiceInnProblem`), поэтому ошибку
 * показываем там, где ИНН вводят. Тип реквизита неизвестен — годится любая
 * длина ИНН, 10 или 12 цифр.
 */
export const checkRqInn = (raw: string, type: RQ_TYPE | null | undefined): RqInnCheck | null => {
    const value = raw.trim();
    if (!value) return null;
    if (/[^\d\s]/.test(value)) return { tone: 'error', text: ONLY_DIGITS };

    const digits = digitsOf(value);
    const count = digits.length;
    const rule = type ? INN_RULE[type] : undefined;
    const lengths = rule ? [rule.length] : ANY_INN_LENGTHS;
    if (lengths.includes(count)) return checksumCheck(digits);

    const longest = Math.max(...lengths);
    if (count > longest) return { tone: 'error', text: lengthText(rule, count, 'введено') };
    // ввод ещё идёт: 11 цифр без типа реквизита — путь к двенадцати
    return { tone: 'pending', text: rule ? `Введено цифр: ${count} из ${rule.length}` : `Введено цифр: ${count}` };
};

/**
 * Что не так с ИНН, который сохраняют или уже сохранили: незаконченный ввод
 * здесь тоже ошибка, поэтому «введено N из M» звучит как недостача цифр.
 * Пустой или верный ИНН — null.
 */
export const rqInnError = (raw: string, type: RQ_TYPE | null | undefined): string | null => {
    const check = checkRqInn(raw, type);
    if (!check || check.tone === 'ok') return null;
    if (check.tone === 'error') return check.text;
    return lengthText(type ? INN_RULE[type] : undefined, digitsOf(raw).length, 'записано');
};

/** Строковое значение поля ИНН; у остальных полей — null. */
export const innValueOf = (field: RqItem): string | null => {
    if (field.code !== RQ_ITEM_CODE.INN) return null;
    return typeof field.value === 'string' ? field.value : '';
};

/** Замечания к полям сохранённого реквизита по коду поля: пока только ИНН. */
export const rqFieldNotes = (fields: readonly RqItem[], type: RQ_TYPE): Record<string, string> => {
    const inn = fields.find(field => field.code === RQ_ITEM_CODE.INN);
    const value = inn ? innValueOf(inn) : null;
    const error = value ? rqInnError(value, type) : null;
    return error ? { [RQ_ITEM_CODE.INN]: error } : {};
};
