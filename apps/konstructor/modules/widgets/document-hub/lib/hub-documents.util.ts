import type { DocumentKindInfo } from '@/modules/shared/lib/routing';

export interface HubDocument extends DocumentKindInfo {
    isDisabled: boolean;
}

export interface HubDocumentsState {
    /** Закрыты все документы: ошибки состава при строгости «не пропускать» или открывается другой период */
    isClosed: boolean;
    /** Текущий период отдела сервиса: клиент с этим комплектом уже работает */
    isCurrentPeriod: boolean;
}

/** Подпись плитки, закрытой в текущем периоде: чем её открыть. */
const NEXT_PERIOD_ONLY = 'Делается для следующего периода: переключите период справа.';

/**
 * Плитки документов. Отчёт о поставке у отдела сервиса запускает
 * перезаключение, поэтому в текущем периоде его плитка закрыта.
 */
export const hubDocuments = (
    documents: readonly DocumentKindInfo[],
    { isClosed, isCurrentPeriod }: HubDocumentsState,
): HubDocument[] =>
    documents.map(document => {
        const isNextPeriodOnly = isCurrentPeriod && document.kind === 'supply-report';
        return {
            ...document,
            description: isNextPeriodOnly ? NEXT_PERIOD_ONLY : document.description,
            isDisabled: isClosed || isNextPeriodOnly,
        };
    });
