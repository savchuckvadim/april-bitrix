import { PLANS_BY_DAY_TEXT } from './plans-by-day.texts';

/** Итог кнопки «Записать планы в поля сейчас» для экрана. */
export interface PlanMirrorRunResult {
    tone: 'success' | 'warning' | 'error';
    text: string;
}

/**
 * Ответ сервера → текст: задача поставлена (или уже ждала) — поля
 * обновятся за несколько минут; очередь недоступна — обновятся ночью.
 */
export const planMirrorRunResult = (queued: boolean): PlanMirrorRunResult =>
    queued
        ? { tone: 'success', text: PLANS_BY_DAY_TEXT.mirror.queued }
        : { tone: 'warning', text: PLANS_BY_DAY_TEXT.mirror.notQueued };
