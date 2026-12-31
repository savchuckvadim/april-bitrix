import { findFieldItemByBitrixId, findPortalField, ufKey } from '@workspace/pbx';
import type { ProspectItem } from '@workspace/april-ui/entity';

/** Поля компании из слепка портала (portal.company.bitrixfields). */
export type CompanyChoiceFields = Parameters<typeof findPortalField>[0];

export interface ClientChoice {
    current: string | null;
    items: ProspectItem[];
}

/** Поле-список компании: код и название текущего значения, все варианты. */
export type CompanyChoice = ClientChoice & { currentName: string | null };

/**
 * Поле-список компании по pbx-коду (доктрина docs/pbx-fields-system.md); поля
 * нет на портале — null.
 */
export const readCompanyChoice = (
    fields: CompanyChoiceFields,
    company: Record<string, unknown>,
    code: string,
): CompanyChoice | null => {
    const field = findPortalField(fields, code);
    if (!field) return null;
    const item = findFieldItemByBitrixId(
        field,
        String(company[ufKey(field)] ?? ''),
    );
    return {
        current: item?.code ?? null,
        currentName: item?.name ?? null,
        items: (field.items ?? []).map(entry => ({
            code: entry.code,
            name: entry.name,
        })),
    };
};
