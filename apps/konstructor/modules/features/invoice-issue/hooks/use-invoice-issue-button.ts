'use client';

import { useAppSelector } from '@/modules/app';
import { selectInvoicesEnabled } from '@/modules/entities/app-settings';
import { useCurrentPeriodGuard } from '@/modules/features/service-period';
import {
    ROUTE_KONSTRUCTOR,
    useKonstructorNavigation,
    type ReturnPoint,
    type StepReturnPoint,
} from '@/modules/shared/lib/routing';

/**
 * Кнопка «Выставить счёт»: видна при настройке портала и открытой сделке, ведёт
 * на форму. `from` — откуда пришли: туда форма вернёт кнопкой «Назад»; `back` —
 * шаг, с которого открыта вкладка «Счета», форма вернёт его вкладке. В текущем
 * периоде отдела сервиса форма открывается после вопроса (`periodDialog`).
 */
export const useInvoiceIssueButton = (from: ReturnPoint, back: StepReturnPoint | null = null) => {
    const nav = useKonstructorNavigation();
    const enabled = useAppSelector(selectInvoicesEnabled);
    const hasDeal = useAppSelector(state => state.app.dealId !== null);
    const guard = useCurrentPeriodGuard('document');

    return {
        isVisible: enabled && hasDeal,
        open: () => guard.run(() => nav.to(ROUTE_KONSTRUCTOR.INVOICE_ISSUE, from, back)),
        periodDialog: guard.dialog,
    };
};
