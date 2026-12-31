// Глубокие импорты файлов-констант: баррель pbx-data тянет class-энтити
import { PBX_SALES_EVENT_FIELD_CODES as CODES } from '@workspace/pbx-data/entities/field/type/sales/event/pbx-sales-event-field.type';
import type { SupplyReportFieldsConfig } from '../../app-settings';
// прямым путём: баррель карточки клиента тянет хуки
import { readCompanyChoice, type CompanyChoiceFields } from '../../client-card/lib/company-choice.util';
import type { FillProgress } from '../../contract-document';
import { isReportFieldRequired } from './supply-report-fields.util';

/** Поле компании в блоке «Клиент». */
export interface SupplyCompanyField {
    code: string;
    label: string;
    required: boolean;
    /** Код выбранного варианта; null — не выбран */
    value: string | null;
    /** В компании выбрано значение, которого в `options` нет: поле заполнено, показать его нечем */
    isUnknownValue: boolean;
    options: readonly { code: string; name: string }[];
}

/**
 * Поля компании, которые портал может включить: подписи те же, что в настройке
 * портала, порядок — порядок на экране. «Менеджер ОП» и «Менеджер ТМЦ» из
 * прежнего конструктора сюда не входят: это сотрудники, их ведёт карточка
 * компании, а отчёт печатает как раньше.
 */
const COMPANY_FIELDS: readonly { code: string; label: string }[] = [
    { code: CODES.op_client_type, label: 'Особенности оплаты клиентом счетов' },
    { code: CODES.op_category, label: 'Финансы клиента' },
    { code: CODES.op_client_status, label: 'Статус клиента' },
    { code: CODES.op_source_select, label: 'Источник' },
    { code: CODES.op_concurents, label: 'Конкуренты' },
    { code: CODES.supply_information, label: 'Что известно' },
];

/**
 * Поля блока «Клиент»: включены настройкой портала и заведены у компании на
 * портале. Компании нет (сделка без клиента) — писать некуда, полей нет.
 */
export const buildSupplyCompanyFields = (
    portalFields: CompanyChoiceFields,
    company: object | null | undefined,
    config: SupplyReportFieldsConfig,
): SupplyCompanyField[] => {
    if (!company) return [];
    return COMPANY_FIELDS.filter(({ code }) => config.companyFields.includes(code)).flatMap(({ code, label }) => {
        const choice = readCompanyChoice(portalFields, company as Record<string, unknown>, code);
        if (!choice?.items.length) return [];
        return [
            {
                code,
                label,
                required: isReportFieldRequired(config, code, true),
                value: choice.current,
                isUnknownValue: choice.isUnknown,
                options: choice.items,
            },
        ];
    });
};

const isFilled = (field: SupplyCompanyField): boolean => Boolean(field.value) || field.isUnknownValue;

/** Подписи обязательных полей компании без значения. */
export const missingCompanyFields = (fields: readonly SupplyCompanyField[]): string[] =>
    fields.filter(field => field.required && !isFilled(field)).map(field => field.label);

/** Сколько обязательных полей компании заполнено. */
export const companyFieldsProgress = (fields: readonly SupplyCompanyField[]): FillProgress => {
    const required = fields.filter(field => field.required);
    return { filled: required.filter(isFilled).length, total: required.length };
};
