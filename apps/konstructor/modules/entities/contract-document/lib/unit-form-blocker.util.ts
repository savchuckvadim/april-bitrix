import type { ContractUnitState } from '../model/types';
import type { ContractUnit } from './contract-units';

/**
 * Готова ли спецификация варианта. Договор печатает её строки, поэтому ждёт
 * ответа бэка по нынешней сборке: до него в состоянии пусто или строки прежней.
 */

/** Причина неактивной кнопки, пока бэк собирает спецификации вариантов. */
export const SPECIFICATIONS_LOADING_REASON = 'Спецификации вариантов ещё загружаются';

/** Почему договор варианта рано формировать; null — спецификация готова. */
export const unitFormBlocker = (
    { title }: Pick<ContractUnit, 'title'>,
    form: ContractUnitState | undefined,
): string | null => {
    if (form?.formStatus === 'ready') return null;
    return form?.formStatus === 'error'
        ? `Спецификация варианта «${title}» не загрузилась: нажмите «Повторить» в его карточке`
        : `Спецификация варианта «${title}» ещё загружается`;
};

/** То же по всем вариантам. Сбой важнее ожидания: менеджеру есть что сделать. */
export const unitFormsBlocker = (
    units: readonly Pick<ContractUnit, 'key' | 'title'>[],
    forms: Record<string, ContractUnitState>,
): string | null => {
    const failed = units.find(unit => forms[unit.key]?.formStatus === 'error');
    if (failed) return unitFormBlocker(failed, forms[failed.key]);
    return units.every(unit => forms[unit.key]?.formStatus === 'ready') ? null : SPECIFICATIONS_LOADING_REASON;
};
