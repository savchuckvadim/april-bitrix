import type { ContractFormField } from '../model/dto';

/**
 * Поле общей формы договора «Количество месяцев действия договора» (легаси
 * init, группа forCalculation). Новая форма бэка его пока не отдаёт: пока поля
 * нет, срок бюджетника берётся из дат или из количества товара. Появится поле
 * в форме, окно подтверждения начнёт читать и править его без доработки.
 */
export const CONTRACT_QUANTITY_FIELD_CODE = 'contractQuantity';

/** Код поля формы: у сгенерированного типа `code` не описан, бэк его отдаёт. */
const isContractQuantityField = (field: ContractFormField): boolean =>
    'code' in field && field.code === CONTRACT_QUANTITY_FIELD_CODE;

/** Значение поля срока в форме: строка; поля нет — null, пустое значение — ''. */
export const contractFormMonthsOf = (form: readonly ContractFormField[]): string | null => {
    const field = form.find(isContractQuantityField);
    if (!field) return null;
    return typeof field.value === 'string' ? field.value : '';
};

/** Записывает значение в поле срока формы (черновик immer); поля в форме нет — форма остаётся как есть. */
export const setContractFormMonths = (form: ContractFormField[], value: string): void => {
    const field = form.find(isContractQuantityField);
    if (field) field.value = value;
};
