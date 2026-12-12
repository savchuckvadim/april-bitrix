import type {
    DataImportCompanyAction,
    DataImportWriteForm,
} from '@/modules/entities/data-import';

/**
 * Решения по умолчанию — как у бэка: новые компании создаём, совпавшие
 * дописываем (только пустые поля и новые контакты). Ответственного нет:
 * его выбирают при запуске.
 */
export const initialWriteForm = (): DataImportWriteForm => ({
    responsibleIds: [],
    newCompanies: 'create',
    matchedCompanies: 'merge',
    overrides: {},
});

/**
 * Точечное решение по компании. Совпадает с решением для совпавших — снимаем:
 * точечным остаётся только отличающееся.
 */
export const withOverride = (
    form: DataImportWriteForm,
    groupKey: string,
    action: DataImportCompanyAction,
): DataImportWriteForm => {
    const overrides = { ...form.overrides };
    if (action === form.matchedCompanies) delete overrides[groupKey];
    else overrides[groupKey] = action;
    return { ...form, overrides };
};

/** Решение по компании: точечное или общее для совпавших. */
export const companyAction = (
    form: DataImportWriteForm,
    groupKey: string,
): DataImportCompanyAction => form.overrides[groupKey] ?? form.matchedCompanies;

/** Сколько компаний со своим решением (отличным от общего). */
export const overrideCount = (form: DataImportWriteForm): number =>
    Object.values(form.overrides).filter(action => action !== form.matchedCompanies).length;
