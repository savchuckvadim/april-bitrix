import type { SupplyReportFieldsConfig } from '../../app-settings';
import type { ContractDealField } from '../../contract-document';
import type { SupplyFormItem } from '../model/dto';

/** Обязательно ли поле: решает портал, а пока бэк настройки не знает — прежняя звёздочка. */
export const isReportFieldRequired = (
    { requiredFields }: SupplyReportFieldsConfig,
    code: string,
    fallback: boolean,
): boolean => (requiredFields ? requiredFields.includes(code) : fallback);

/**
 * Поля «Сделка и поставка» на экране отчёта. Скрытое порталом поле уходит с
 * экрана и из списка обязательных; значение, которое уже лежит в сделке, отчёт
 * и заявка берут как раньше.
 */
export const configuredDealFields = (
    fields: readonly ContractDealField[],
    config: SupplyReportFieldsConfig,
): ContractDealField[] =>
    fields
        .filter(field => !config.hiddenFields.includes(field.code))
        .map(field => ({ ...field, required: isReportFieldRequired(config, field.code, field.required) }));

/** Поля формы «Поставка» без скрытых порталом. Звёздочку у них ставит бэк, когда отдаёт форму. */
export const configuredSupplyItems = (
    items: readonly SupplyFormItem[],
    { hiddenFields }: SupplyReportFieldsConfig,
): SupplyFormItem[] => items.filter(item => !hiddenFields.includes(item.code));
