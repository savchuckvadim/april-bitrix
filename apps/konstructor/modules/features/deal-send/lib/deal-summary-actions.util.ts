export interface DealSummaryActionsInput {
    /** Сделка уже есть в приложении (во фрейме сделки или создана из компании) */
    hasDeal: boolean;
    /** Есть что отправлять: собран главный товар */
    canSend: boolean;
}

export interface DealSummaryActions {
    /** Кнопка «Создать сделку» в карточке «Итог» (сделки ещё нет) */
    showDealSend: boolean;
    /** «Далее: Документ»: документам нужна сделка, поэтому без неё кнопки нет */
    showNext: boolean;
    /** «Далее» сначала сохраняет сделку и идёт на «Документ» только после успешного сохранения */
    nextSavesDeal: boolean;
}

/**
 * Что стоит под суммой в «Итоге» шага «Цены»: со сделкой остаётся одна кнопка
 * «Далее», она сама сохраняет сделку и ведёт к документам (отдельной «Сохранить
 * сделку» в итоге нет, сохранение без ухода живёт в блоке «Текущий комплект»);
 * без сделки (карточка компании без открытой сделки) — «Создать сделку» вместо
 * «Далее». Нечего отправлять — кнопки сделки нет и «Далее» остаётся, как было,
 * просто переходом.
 */
export const dealSummaryActions = ({
    hasDeal,
    canSend,
}: DealSummaryActionsInput): DealSummaryActions => ({
    showDealSend: canSend && !hasDeal,
    showNext: hasDeal || !canSend,
    nextSavesDeal: hasDeal && canSend,
});

export interface DealNextBusyInput {
    nextSavesDeal: boolean;
    isSending: boolean;
    /** Подпись отправки («Отправляю…», «Записываю в сделку…») */
    label: string;
}

/**
 * Подпись «Далее» на время сохранения: кнопка в загрузке и нажатие закрыто. Пока
 * сохранение не идёт или «Далее» ничего не сохраняет — null, кнопка обычная.
 */
export const dealNextBusyLabel = ({ nextSavesDeal, isSending, label }: DealNextBusyInput): string | null =>
    nextSavesDeal && isSending ? label : null;
