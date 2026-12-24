import type {
    DataImportCompanyAction,
    DataImportWriteForm,
} from '@/modules/entities/data-import';

/**
 * Решения по умолчанию — как у бэка: новые компании создаём, совпавшие
 * дописываем (пустые поля, «Сколько платит» и новые контакты). Ответственного нет:
 * его выбирают при запуске.
 */
export const initialWriteForm = (): DataImportWriteForm => ({
    responsibleIds: [],
    newCompanies: 'create',
    matchedCompanies: 'merge',
    overrides: {},
});

/** Решение по компании с совпадениями — как его применит запись. */
export interface DataImportCompanyDecision {
    /** Что запись сделает с компанией. */
    action: DataImportCompanyAction;
    /**
     * Решение по умолчанию для этой компании: есть куда дописать — общее для
     * совпавших; дописать некуда — общее для новых (так решает бэк).
     */
    base: DataImportCompanyAction;
    /** Есть компания портала, в которую можно дописать. */
    canMerge: boolean;
}

/**
 * Решение по компании. Дописать некуда (совпал только контакт без компании)
 * — запись считает её новой: «дописать» превращается в «создать».
 */
export const companyDecision = (
    form: DataImportWriteForm,
    groupKey: string,
    canMerge = true,
): DataImportCompanyDecision => {
    const base = canMerge ? form.matchedCompanies : form.newCompanies;
    const chosen = form.overrides[groupKey] ?? base;
    return {
        action: !canMerge && chosen === 'merge' ? 'create' : chosen,
        base,
        canMerge,
    };
};

/**
 * Точечное решение по компании. Совпадает с решением по умолчанию для неё
 * (base) — снимаем: точечным остаётся только отличающееся.
 */
export const withOverride = (
    form: DataImportWriteForm,
    groupKey: string,
    action: DataImportCompanyAction,
    base: DataImportCompanyAction = form.matchedCompanies,
): DataImportWriteForm => {
    const overrides = { ...form.overrides };
    if (action === base) delete overrides[groupKey];
    else overrides[groupKey] = action;
    return { ...form, overrides };
};

/** Сколько компаний со своим решением (отличным от общего для совпавших). */
export const overrideCount = (form: DataImportWriteForm): number =>
    Object.values(form.overrides).filter(action => action !== form.matchedCompanies).length;
