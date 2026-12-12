import {
    DATA_IMPORT_TEXT,
    type DataImportCompanyAction,
    type DataImportMatchedAction,
    type DataImportNewAction,
} from '@/modules/entities/data-import';

const A = DATA_IMPORT_TEXT.actions;

/** Решения для новых компаний: создать или не создавать (только дописать найденные). */
export const NEW_ACTION_OPTIONS: ReadonlyArray<{ value: DataImportNewAction; label: string }> = [
    { value: 'create', label: A.createNew },
    { value: 'skip', label: A.skipNew },
];

/** Решения для совпавших: дописать (по умолчанию), создать рядом, пропустить. */
export const MATCHED_ACTION_OPTIONS: ReadonlyArray<{ value: DataImportMatchedAction; label: string }> = [
    { value: 'merge', label: A.merge },
    { value: 'create', label: A.create },
    { value: 'skip', label: A.skip },
];

/** Совпал только контакт без компании — дописать некуда: создать или пропустить. */
export const NO_TARGET_ACTION_OPTIONS: ReadonlyArray<{ value: DataImportCompanyAction; label: string }> =
    MATCHED_ACTION_OPTIONS.filter(option => option.value !== 'merge');

/** Варианты решения по компании: дописывать есть куда — все три. */
export const companyActionOptions = (
    canMerge: boolean,
): ReadonlyArray<{ value: DataImportCompanyAction; label: string }> =>
    canMerge ? MATCHED_ACTION_OPTIONS : NO_TARGET_ACTION_OPTIONS;

const COMPANY_ACTIONS: readonly DataImportCompanyAction[] = ['merge', 'create', 'skip'];

/** Значение селекта → решение по компании; чужое значение — null. */
export const toCompanyAction = (value: string): DataImportCompanyAction | null =>
    COMPANY_ACTIONS.find(action => action === value) ?? null;
