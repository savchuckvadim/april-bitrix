import type {
    KonstructorInvoiceActionDto,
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

/** Что делаем со счётом: бэк знает три действия. */
export type DealInvoiceAction = 'cancel' | 'restore' | 'remove';

/** Загрузка списка: первая загрузка идёт, готова или не удалась; обновление статус не меняет. */
export type DealInvoicesStatus = 'loading' | 'ready' | 'error';
