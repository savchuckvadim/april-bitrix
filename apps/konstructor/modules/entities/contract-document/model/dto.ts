import type {
    BxRqDto,
    ContractGenerateDto,
    ContractGenerateResponseDto,
    ContractSpecificationFormRequestDto,
    ContractSpecificationFormResponseDto,
    ContractSpecificationItemDto,
    ContractTemplateCapabilitiesDto,
    ContractTemplateCapabilitiesRequestDto,
    FormFieldDto,
    RegionDto,
    RegionsDto,
} from '@workspace/nest-konstructor-api';

/**
 * Алиасы generated DTO (паттерн CLAUDE.md): слайс, thunk и UI знают только
 * их — переименование на бэке трогает этот файл и helper.
 */
export type ContractFormField = FormFieldDto;
export type ContractSpecificationItem = ContractSpecificationItemDto;
export type ContractSpecificationFormRequest = ContractSpecificationFormRequestDto;
export type ContractSpecificationFormResponse = ContractSpecificationFormResponseDto;
/** Legal Tech договора: бесплатная часть и платные пакеты (paidPackets — по пакету). */
export type ContractLt = ContractSpecificationFormRequestDto['lt'];
/**
 * Запрос `contract/generate`. Срок договора в месяцах (`contractMonths`, выбран
 * в окне подтверждения) фронт шлёт всегда: у бюджетной организации с договором
 * услуг по нему считается общая стоимость, у остальных бэк сам решает, где его
 * применять.
 */
export type ContractGenerateRequest = ContractGenerateDto & { contractMonths: number };
/** Признаки выбора шаблона договора: те же, что уходят в `contract/generate`. */
export type ContractTemplateScope = ContractTemplateCapabilitiesRequestDto;
/** Что умеет печатать шаблон договора: несколько спецификаций, блок на каждый Гарант. */
export type ContractTemplateCapabilities = ContractTemplateCapabilitiesDto;
export type ContractGenerateResponse = ContractGenerateResponseDto;
export type ContractBxRq = BxRqDto;
export type DocRegion = RegionDto;
export type DocRegions = RegionsDto;
export type ContractLtype = ContractGenerateDto['contractType'];
export type ContractClientType = ContractGenerateDto['clientType'];
