import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
// Прямой путь, не барель фичи: нужен один thunk (без UI и хуков планов).
import { receiveReportPlans } from '@/modules/feature/plans/model/ready-plans.thunks';
import {
    isPartialNewer,
    toReportProvisional,
} from '../lib/report-partial.util';
import { applyReportData } from './apply-report-data.thunk';
import type { ReportPartialPayload } from './report-partial.types';
import { isCurrentKey, markLoadedKey } from './report-queue.util';

/**
 * Промежуточный ответ отчёта (POST со status partial или WS
 * kpi-report:partial): показать предварительные цифры и ждать итог дальше —
 * опрос гасит только итог (П19 ревью). Цифры идут в стор тем же путём, что
 * итог, но с пометкой provisional: она даёт подпись «Данные на ЧЧ:ММ —
 * обновляем…» и «…» в колонках, которые ещё считаются, держит Excel
 * неактивным и не пускает цифры в снимок браузера. Планы по дням из ответа —
 * как у итога. Ключ помечается загруженным (как при показе снимка): запросы
 * «по необходимости» его не дублируют, опрос не стирает цифры.
 *
 * Опоздавший (старше показанного итога) и повторный (те же или более ранние
 * цифры) ответы не перерисовывают экран. Если на экране уже предварительные
 * цифры этого ключа, а загрузку начал повторный запрос того же ключа
 * («Применить»), не новее пришедший ответ её заканчивает: на экране то же
 * или свежее. Время до миллисекунды не сверяется — у WS и у ответа опроса
 * оно может разойтись (старый сервер ставил в WS время отправки), и
 * загрузка висела бы до итога.
 *
 * Возвращает: на экране предварительные цифры этого ключа — итога ждать
 * дальше (опрос нужен). Ответ чужого (устаревшего) ключа — false.
 */
export const receiveReportPartial =
    (payload: ReportPartialPayload) =>
    (dispatch: AppDispatch, getState: () => RootState): boolean => {
        if (!isCurrentKey('report', payload.requestKey)) return false;
        const provisional = toReportProvisional(payload);
        const shown = getState().report;
        if (isPartialNewer(shown, provisional.generatedAt)) {
            dispatch(applyReportData(payload.data ?? [], null, provisional));
            dispatch(receiveReportPlans(payload));
            markLoadedKey('report', payload.requestKey);
        } else if (shown.isLoading && shown.provisional !== null) {
            dispatch(reportActions.setLoadingReportStatus(false));
        }
        return getState().report.provisional !== null;
    };
