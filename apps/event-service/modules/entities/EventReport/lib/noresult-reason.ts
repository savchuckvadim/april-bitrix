import type {
    EventReportSelect,
    EventReportSelectItem,
} from '../type/event-report-type';

const NORESULT_REASONS: EventReportSelectItem[] = [
    { id: 0, code: 'secretar', name: 'Секретарь', isActive: true },
    {
        id: 1,
        code: 'nopickup',
        name: 'Недозвон - трубку не берут',
        isActive: true,
    },
    {
        id: 2,
        code: 'nonumber',
        name: 'Недозвон - номер не существует',
        isActive: true,
    },
    { id: 3, code: 'busy', name: 'Занято', isActive: true },
    {
        id: 4,
        code: 'noresult_notime',
        name: 'Перенос - не было времени',
        isActive: true,
    },
    {
        id: 5,
        code: 'nocontact',
        name: 'Контактера нет на месте',
        isActive: true,
    },
    {
        id: 6,
        code: 'giveup',
        name: 'Просят оставить свой номер',
        isActive: true,
    },
    {
        id: 7,
        code: 'bay',
        name: 'Не интересует, до свидания',
        isActive: true,
    },
    {
        id: 8,
        code: 'wrong',
        name: 'По телефону отвечает не та организация',
        isActive: true,
    },
    { id: 9, code: 'auto', name: 'Автоответчик', isActive: true },
];

const DEFAULT_REASON = NORESULT_REASONS[1];

/**
 * Причина нерезультативного звонка. В форме сервиса её не выбирают, но бэк
 * ждёт весь набор в отчёте — поэтому уходит всегда «трубку не берут».
 */
export const getInitialNoresultReason = (): EventReportSelect => ({
    items: NORESULT_REASONS.map(reason => ({ ...reason })),
    current: { ...DEFAULT_REASON },
    default: { ...DEFAULT_REASON },
    isActive: false,
    isChanged: false,
});
