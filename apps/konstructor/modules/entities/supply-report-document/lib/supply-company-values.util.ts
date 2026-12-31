import { findUfKey } from '@workspace/pbx';
import type { RootState } from '@/modules/app/model/store';
import { SUPPLY_REPORT_COMPANY_CODES } from '../model/types';

/** Значения полей компании, которые печатает отчёт о поставке, одной строкой для сравнения. */
export const printedCompanyValuesOf = ({ app, portal }: RootState): string => {
    const company: Record<string, unknown> = { ...app.bitrix.company };
    const values = SUPPLY_REPORT_COMPANY_CODES.map(code => {
        const key = findUfKey(portal.current?.company?.bitrixfields, code);
        return key ? (company[key] ?? null) : null;
    });
    return JSON.stringify(values);
};
