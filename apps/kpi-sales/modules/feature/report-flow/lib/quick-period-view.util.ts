import type { ReportPeriod } from '@/modules/entities/report/model/types/report/report-type';
import {
    canShiftShownPeriod,
    isShownPeriodShifted,
} from '@/modules/entities/report/lib/period-navigation.util';
import {
    isQuickPeriodMode,
    type QuickPeriodMode,
} from '@/modules/entities/report/lib/quick-period.util';
import {
    quickPeriodInlineLabel,
    quickPeriodLabel,
} from '@/modules/entities/report/lib/quick-period-label.util';
import type { ReportDataNeeds } from './report-data-needs.util';

/** Что нужно для вида компоненты периодов в шапке. */
export interface QuickPeriodViewInput {
    /** Портал включил «Быстрые периоды в шапке отчёта». */
    enabled: boolean;
    /** Нужды вкладки: компонента — там, где период управляет событиями или звонками. */
    needs: Pick<ReportDataNeeds, 'events' | 'callings'>;
    /** Показанный период (state.report.date). */
    shown: ReportPeriod;
    /** Период фильтра (state.report.filterPeriod). */
    filter: ReportPeriod;
    today: Date;
}

/** Вид компоненты периодов в шапке и подсказки в панели фильтров. */
export interface QuickPeriodView {
    /**
     * Компонента в шапке видна: портал её включил и вкладка читает период
     * («Дайджест», «Финансы», «AI аналитика» живут своими запросами). Не
     * видна — в шапке прежняя подпись «с … по …».
     */
    isVisible: boolean;
    /** Выбранный режим; у «Диапазона» — null (ни одна кнопка не нажата). */
    mode: QuickPeriodMode | null;
    /** Подпись показанного периода: «Декабрь 2026», «14–20 декабря 2026». */
    label: string;
    /** Та же подпись внутри фразы: «ноябрь 2026». */
    inlineLabel: string;
    canBack: boolean;
    canForward: boolean;
    /** Показан не период фильтра (пролистали) — кнопка «К текущему». */
    isShifted: boolean;
}

/** Вид компоненты периодов — чистый расчёт для хука useQuickPeriod. */
export const buildQuickPeriodView = ({
    enabled,
    needs,
    shown,
    filter,
    today,
}: QuickPeriodViewInput): QuickPeriodView => ({
    isVisible: enabled && (needs.events || needs.callings),
    mode: isQuickPeriodMode(shown.mode) ? shown.mode : null,
    label: quickPeriodLabel(shown, today),
    inlineLabel: quickPeriodInlineLabel(shown, today),
    canBack: canShiftShownPeriod(shown, -1, today),
    canForward: canShiftShownPeriod(shown, 1, today),
    isShifted: isShownPeriodShifted(shown, filter, today),
});
