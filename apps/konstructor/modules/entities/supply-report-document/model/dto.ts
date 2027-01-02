import type {
    DocumentSupplyReportGenerateDto,
    InitSupplyDto,
    InitSupplyFileDto,
    InitSupplyResponseDto,
    SupplyReportDto,
    SupplyReportFormRequestDto,
    SupplyReportGenerateResultDto,
    SupplyReportSelectItemDto,
} from '@workspace/nest-konstructor-api';
import type { SalesFlowFields } from '@/modules/app/lib/sales-flow.util';
import type { ComplectMode } from '../../complect-variant/model/dto';
import type { ContractLt } from '../../contract-document/model/dto';
import type { DocGarantSection, DocVariant } from '../../document-payload/model/dto';
import type { SupplyReportFormat } from './types';

/**
 * Алиасы generated DTO (паттерн CLAUDE.md): слайс, thunk и UI знают только
 * их — переименование на бэке трогает этот файл и helper.
 */
export type SupplyFormItem = SupplyReportDto;
export type SupplyFormSelectItem = SupplyReportSelectItemDto;
export type SupplyFormRequest = SupplyReportFormRequestDto;
/**
 * Комплект проданного набора: раздел договора и Legal Tech этого комплекта.
 * Поле `lt` сгенерированный клиент пока не знает; после `pnpm run generate`
 * расширение можно убрать.
 */
export type SupplyComplect = DocGarantSection & { lt?: ContractLt };
/** Проданный набор в отчёте и заявке: вариант или сборка сделки без вариантов. */
export type SupplyVariant = Omit<DocVariant, 'complects'> & { complects?: SupplyComplect[] };
/**
 * Запрос `generate-document`. Необязательные поля `format` (Word или сразу PDF,
 * без него бэк собирает Word) и `variants` (проданные наборы, см.
 * reportVariantsOf) сгенерированный клиент пока не знает; после
 * `pnpm run generate` расширение можно убрать.
 */
export type SupplyReportGenerateRequest = DocumentSupplyReportGenerateDto & {
    format?: SupplyReportFormat;
    variants?: SupplyVariant[];
};
export type SupplyReportGenerateResult = SupplyReportGenerateResultDto;
/**
 * Запрос `init-supply`. Необязательные поля `salesFlow` (сообщить о запуске
 * поставки в поток продаж) и `compositionMode` (один договор на все варианты
 * или свой у каждого) сгенерированный клиент пока не знает; после
 * `pnpm run generate` расширение можно убрать.
 */
export type InitSupplyRequest = Omit<InitSupplyDto, 'variants'> &
    SalesFlowFields & { variants?: SupplyVariant[]; compositionMode?: ComplectMode };
/**
 * Файл заявки. `isStored` — этот же файл уже лежит в поле периода, второй раз в
 * Битрикс его писать не нужно. Поля сгенерированный клиент пока не знает; после
 * `pnpm run generate` расширение можно убрать.
 */
export type InitSupplyFile = InitSupplyFileDto & { isStored?: boolean };
/**
 * Ответ `init-supply`. `timelineWarning` (состав записан в ленту заявки не
 * полностью) и `openRequestWarning` (открытую заявку
 * проверить не удалось либо присланная уже закрыта) сгенерированный клиент пока не знает; после
 * `pnpm run generate` расширение можно убрать.
 */
export type InitSupplyResult = InitSupplyResponseDto & { timelineWarning?: string; openRequestWarning?: string };
/** Поле сделки/компании в легаси-форме EntityFormFieldDto (bxDealItems / bxCompanyItems) */
export type PbxEntityItems = InitSupplyDto['bxDealItems'];
