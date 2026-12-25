import { isAtRoute, ROUTE_KONSTRUCTOR, type FlowSurface } from '@/modules/shared/lib/routing';

/**
 * Экраны, где стоит объявление: хаб «Документ» и экраны документов. Форма
 * счёта принадлежит шагу «Документ», но объявления на ней нет: «Пересохранить»
 * записало бы в сделку и вариант черновик формы, не ставший счётом.
 */
export const isDealSaveNoticeScreen = (pathname: string, surface?: Pick<FlowSurface, 'basePath'>): boolean =>
    isAtRoute(pathname, ROUTE_KONSTRUCTOR.DOCUMENT, surface);

export interface DealSaveFailureInput {
    /** Причина последнего сбоя сохранения, пока объявление не закрыто и сделка не сохранилась */
    failure: string | null;
    /** Сохранение идёт прямо сейчас (в том числе повторное) */
    isSending: boolean;
    /** Менеджер на шаге «Документ» */
    isDocumentStep: boolean;
}

export interface DealSaveFailureView {
    visible: boolean;
    /** «Сделка не сохранена: причина» */
    text: string;
    retryLabel: string;
    /** Повторная отправка идёт: кнопка «Пересохранить» закрыта */
    retryDisabled: boolean;
}

export const DEAL_SAVE_FAILURE_PREFIX = 'Сделка не сохранена';
export const DEAL_RESAVE_LABEL = 'Пересохранить';
export const DEAL_RESAVING_LABEL = 'Сохраняю…';

/** Причина без висящей точки и пустых краёв: текст объявления читается одной фразой. */
const tidyReason = (reason: string): string => reason.trim().replace(/[.\s]+$/u, '');

/**
 * Объявление «Сделка не сохранена: <причина>» на экранах документов. Висит,
 * пока сделка не сохранится или менеджер его не закроет; документы при этом
 * делаются как обычно. Пока идёт повторное сохранение, кнопка в загрузке.
 */
export const dealSaveFailureView = ({ failure, isSending, isDocumentStep }: DealSaveFailureInput): DealSaveFailureView => {
    const reason = failure === null ? '' : tidyReason(failure);
    return {
        visible: failure !== null && isDocumentStep,
        text: reason ? `${DEAL_SAVE_FAILURE_PREFIX}: ${reason}` : DEAL_SAVE_FAILURE_PREFIX,
        retryLabel: isSending ? DEAL_RESAVING_LABEL : DEAL_RESAVE_LABEL,
        retryDisabled: isSending,
    };
};
