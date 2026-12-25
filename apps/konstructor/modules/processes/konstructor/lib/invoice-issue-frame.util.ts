import { invoiceIssueShowsSteps, type InvoiceReturn } from '@/modules/shared/lib/routing';

export interface InvoiceIssueStepsDecisionInput extends InvoiceReturn {
    /** Слепок сделки прочитан (или его нет): сборка в памяти — сборка сделки */
    isSnapshotSettled: boolean;
    hasMainRow: boolean;
    /** Экспресс-счёт идёт: строка в памяти сборкой сделки не считается */
    isExpressActive: boolean;
}

/**
 * Нужен ли степпер полного потока над формой счёта; null — решать рано
 * (слепок не разложен, строки в памяти ещё нет). Решение берётся один раз.
 */
export const decideInvoiceIssueSteps = ({
    isSnapshotSettled,
    hasMainRow,
    isExpressActive,
    ...ret
}: InvoiceIssueStepsDecisionInput): boolean | null =>
    isSnapshotSettled ? invoiceIssueShowsSteps({ ...ret, hadBuild: hasMainRow && !isExpressActive }) : null;

export interface InvoiceIssueFrameInput {
    /** Решение о степпере; null — ещё не принято */
    decided: boolean | null;
    /** Степпер оболочки: полный, тонкий во вкладке карточки или скрыт */
    stepper: 'full' | 'slim' | 'hidden';
}

/**
 * Пропсы рамки формы. Рамка стоит всегда (форма не пересоздаётся, когда
 * решение принято), степпер показывается по решению. Объявления «Сделка не
 * сохранена» у рамки нет: его «Пересохранить» записало бы черновик формы.
 */
export const invoiceIssueFrameProps = ({ decided, stepper }: InvoiceIssueFrameInput) => ({
    showNav: decided === true && stepper !== 'hidden',
    compact: stepper === 'slim',
    notice: null,
});
