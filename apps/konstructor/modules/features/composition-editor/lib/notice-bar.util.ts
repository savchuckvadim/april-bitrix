import type { CompositionMessageGroups } from './composition-messages.util';

/** error — отказ действия; alert — ошибка состава красным с пульсацией (строгость предупреждений) */
export type NoticeTone = 'error' | 'alert' | 'warning' | 'info';

export interface NoticeLine {
    id: string;
    tone: NoticeTone;
    text: string;
}

/** Что показать в зарезервированной строке оповещений */
export interface NoticeBarModel {
    lines: NoticeLine[];
    /** Самое важное: отказ действия, ошибки состава, подсказка комплекта и жёлтое, затем синее */
    lead: NoticeLine | null;
    /** Сколько ещё строк скрыто за раскрытием */
    more: number;
}

const PRIORITY: Record<NoticeTone, number> = { error: 0, alert: 1, warning: 2, info: 3 };

/**
 * Единый список оповещений экрана: ошибки, предупреждения, автоправки и
 * подсказка соответствия комплекта (`fitText`, жёлтая). Строка стабильной
 * высоты показывает первую по важности, остальные раскрываются по нажатию.
 */
export const buildNoticeBar = (groups: CompositionMessageGroups, fitText: string | null): NoticeBarModel => {
    const lines: NoticeLine[] = [
        ...groups.errors.map(item => ({ id: `e:${item.code}`, tone: 'error' as const, text: item.message })),
        ...groups.alerts.map(item => ({ id: `x:${item.code}`, tone: 'alert' as const, text: item.message })),
        ...(fitText ? [{ id: 'fit', tone: 'warning' as const, text: fitText }] : []),
        ...groups.warnings.map(item => ({ id: `w:${item.code}`, tone: 'warning' as const, text: item.message })),
        ...groups.autoFixes.map((text, index) => ({ id: `a:${index}`, tone: 'info' as const, text })),
    ].sort((a, b) => PRIORITY[a.tone] - PRIORITY[b.tone]);

    return { lines, lead: lines[0] ?? null, more: Math.max(0, lines.length - 1) };
};
