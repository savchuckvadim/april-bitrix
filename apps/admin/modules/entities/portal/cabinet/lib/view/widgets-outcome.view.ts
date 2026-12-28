import { WIDGETS_OUTCOME_TEXT as TEXT } from '../../consts/portal-widgets.const';

export interface WidgetsOutcome {
    tone: 'success' | 'warning';
    title: string;
    description?: string;
}

/** Ответ сервера приложений: сколько поставлено, снято и сколько должно быть. */
interface WidgetsReport {
    bound: number;
    unbound: number;
    errors: number;
    total: number;
}

const count = (value: unknown): number =>
    typeof value === 'number' && Number.isFinite(value) ? value : 0;

const parseReport = (details: string | undefined): WidgetsReport | null => {
    if (!details) return null;
    try {
        const parsed: unknown = JSON.parse(details);
        if (!parsed || typeof parsed !== 'object') return null;
        const report = parsed as Record<keyof WidgetsReport, unknown>;
        return {
            bound: count(report.bound),
            unbound: count(report.unbound),
            errors: count(report.errors),
            total: count(report.total),
        };
    } catch {
        return null;
    }
};

/**
 * Что сказать после «Обновить» и «Переустановить». Пустой список виджетов
 * сервер принимает без ошибки и ничего не делает — это не «готово».
 */
export const widgetsOutcome = (
    details: string | undefined,
    force: boolean,
): WidgetsOutcome => {
    const done = force ? TEXT.reinstalled : TEXT.refreshed;
    const report = parseReport(details);
    // Ответ незнакомого вида: ошибки не было, а сказать подробнее нечего.
    if (!report) return { tone: 'success', title: done };

    if (report.total === 0) {
        return {
            tone: 'warning',
            title: TEXT.nothing,
            description: TEXT.nothingHint,
        };
    }
    const counts = TEXT.counts(report.bound, report.unbound);
    if (report.errors > 0) {
        return {
            tone: 'warning',
            title: TEXT.partly,
            description: `${counts}, ${TEXT.errors(report.errors)}`,
        };
    }
    return {
        tone: 'success',
        title: done,
        description:
            report.bound === 0 && report.unbound === 0
                ? TEXT.alreadyRight(report.total)
                : counts,
    };
};
