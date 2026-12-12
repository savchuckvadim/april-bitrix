import {
    DATA_IMPORT_TEXT,
    type DataImportCompanyAction,
    type DataImportMatchedAction,
    type DataImportNewAction,
} from '@/modules/entities/data-import';

const A = DATA_IMPORT_TEXT.actions;

/** Решения для новых компаний: создать или пропустить. */
export const NEW_ACTION_OPTIONS: ReadonlyArray<{ value: DataImportNewAction; label: string }> = [
    { value: 'create', label: A.createNew },
    { value: 'skip', label: A.skip },
];

/** Решения для совпавших: дописать (по умолчанию), создать рядом, пропустить. */
export const MATCHED_ACTION_OPTIONS: ReadonlyArray<{ value: DataImportMatchedAction; label: string }> = [
    { value: 'merge', label: A.merge },
    { value: 'create', label: A.create },
    { value: 'skip', label: A.skip },
];

const COMPANY_ACTIONS: readonly DataImportCompanyAction[] = ['merge', 'create', 'skip'];

/** Значение селекта → решение по компании; чужое значение — null. */
export const toCompanyAction = (value: string): DataImportCompanyAction | null =>
    COMPANY_ACTIONS.find(action => action === value) ?? null;
