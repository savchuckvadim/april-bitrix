import { readFieldValue } from '@workspace/pbx';
// Глубокий импорт файла-констант: баррель pbx-data тянет class-энтити
import { PBX_SALES_KONSTRUCTOR_FIELD_CODES } from '@workspace/pbx-data/entities/field/type/sales/konstructor/pbx-sales-konstructor-field.type';

const INN_CODE: string = PBX_SALES_KONSTRUCTOR_FIELD_CODES.op_inn;

type Fields = Parameters<typeof readFieldValue>[0];

/** `op_inn` компании по pbx-коду через слепок портала; поля или значения нет — null. */
export const readCompanyInn = (
    company: Record<string, unknown> | null | undefined,
    companyFields: Fields,
): string | null => {
    if (!company) return null;
    const value = readFieldValue(companyFields, company, INN_CODE);
    return typeof value === 'string' ? value.trim() || null : null;
};
