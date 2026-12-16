import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { normalizeToISO } from '@/modules/entities/report/lib/date-util';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import {
    EReportDateMode,
    ReportDateType,
} from '@/modules/entities/report/model/types/report/report-type';
import { readActivePeriod } from '../lib/filter-draft.util';
import { reportFilterDraftActions } from './filter-draft/report-filter-draft.slice';
import { cancelScheduledPeriodRequest } from './quick-period.thunk';

/**
 * «Показать с даты» (пустая AI-матрица: разборы раньше даты сравнимости):
 * фильтр переходит в «Диапазон» с этой даты по конец показанного периода.
 * Раньше менялась одна дата начала, а режим «Неделя» / «Месяц» оставался —
 * подписи, подсказка «Сейчас открыт: …» и «Сохранить фильтр» показывали
 * не тот период.
 *
 * Листание сбрасывается (показан период фильтра), отложенный запрос стрелок
 * отменяется, открытая панель фильтров получает тот же период в черновик.
 * Дата позже конца периода — диапазон из одного этого дня. Данные
 * запрашивает вызывающий: ему известно, какие секции перезапросить.
 */
export const showReportFromDate =
    (date: string) => (dispatch: AppDispatch, getState: () => RootState) => {
        const from = normalizeToISO(date);
        if (!from) return;
        const shownTo = getState().report.date[ReportDateType.TO];
        const to = shownTo && shownTo >= from ? shownTo : from;

        dispatch(
            reportActions.setPeriod({
                mode: EReportDateMode.RANGE,
                [ReportDateType.FROM]: from,
                [ReportDateType.TO]: to,
            }),
        );
        dispatch(cancelScheduledPeriodRequest());
        if (getState().reportFilterDraft.isOpen) {
            dispatch(
                reportFilterDraftActions.periodReplaced(
                    readActivePeriod(getState().report),
                ),
            );
        }
    };
