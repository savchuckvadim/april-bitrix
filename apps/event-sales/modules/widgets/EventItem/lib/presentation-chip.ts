import { EventItemResultType } from '../model/EventItemSlice';

export interface PresentationChipInput {
    /** Кнопка презентации стоит в карточке комментария — чип её дублировал бы. */
    withPresentationButton: boolean;
    /** Событие планировалось презентацией. */
    isPresTask: boolean;
    /** Отметка «презентация проведена» уже стоит. */
    isPresentationDone: boolean;
    /** Тип открытой формы отчёта. */
    resultType: EventItemResultType | null;
}

/**
 * Показывать ли чип «презентация проведена» в пульте отчёта.
 *
 * Чип — запасной вход к отметке там, где кнопки в карточке комментария нет
 * (ТМЦ, лид, непрезентационное событие).
 *
 * В форме «Нерезультативно» по задаче-презентации чипа нет: нерезультативный
 * отчёт по презентации — это несостоявшаяся презентация. С отметкой KPI и
 * карточки получали «Презентация состоялась», а сделка и смарт презентации —
 * «Не состоялась» (garantservisvoronezh, компания 57433, 14.12.2026).
 * Сервер то же правило держит сам — для старых сборок фрейма.
 */
export const shouldShowPresentationChip = ({
    withPresentationButton,
    isPresTask,
    isPresentationDone,
    resultType,
}: PresentationChipInput): boolean => {
    if (withPresentationButton) return false;
    if (isPresTask && resultType === EventItemResultType.NORESULT) return false;
    return isPresTask || isPresentationDone;
};
