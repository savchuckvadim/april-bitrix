import type {
    InvoiceGenerateSetsDto,
    KonstructorInvoiceActionDto,
    KonstructorInvoiceGenerateDto,
    KonstructorInvoiceGenerateDtoFormat,
    KonstructorInvoiceGenerateResponseDto,
    KonstructorInvoiceGeneratedItemDto,
    KonstructorInvoiceItemDto,
    KonstructorInvoiceItemDtoSetKind,
    KonstructorInvoiceItemDtoStatus,
    KonstructorInvoiceListDto,
    KonstructorInvoiceRowDto,
} from '@workspace/nest-konstructor-api';

/** Версия счёта из журнала сделки: замороженный снимок набора варианта на момент выставления. */
export type DealInvoice = KonstructorInvoiceItemDto;
export type DealInvoiceRow = KonstructorInvoiceRowDto;
export type DealInvoiceStatus = KonstructorInvoiceItemDtoStatus;
export type DealInvoiceSetKind = KonstructorInvoiceItemDtoSetKind;
export type DealInvoiceListRequest = KonstructorInvoiceListDto;
export type DealInvoiceActionRequest = KonstructorInvoiceActionDto;

/** Тело запроса «Выставить счёт» (ручка выдаёт счёт без КП). */
export type InvoiceGenerateRequest = KonstructorInvoiceGenerateDto;
/** Ответ выдачи: выданные счета, номер, предупреждения. */
export type InvoiceGenerateResponse = KonstructorInvoiceGenerateResponseDto;
export type InvoiceGeneratedItem = KonstructorInvoiceGeneratedItemDto;
export type InvoiceGenerateSets = InvoiceGenerateSetsDto;
/** Формат файла счёта: PDF или Word. */
export type InvoiceFileFormat = KonstructorInvoiceGenerateDtoFormat;

/** Что делаем со счётом: бэк знает три действия. */
export type DealInvoiceAction = 'cancel' | 'restore' | 'remove';

/** Загрузка списка: первая загрузка идёт, готова или не удалась; обновление статус не меняет. */
export type DealInvoicesStatus = 'loading' | 'ready' | 'error';
