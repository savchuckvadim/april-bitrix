import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { v4 as uuid } from 'uuid';
import { getEventServiceCalling } from '@workspace/nest-event-service-api';
import { setCurrentReportContact } from '@/modules/entities/EventContact/model/EventContactThunk';
import { eventPlanServiceActions } from '@/modules/entities/EventPlan';
import { eventReportActions } from '@/modules/entities/EventReport';
import { clearComment } from '@/modules/entities/EventReport/model/EventReportThunk';
import { eventServiceTaskActions } from '@/modules/entities/EventServiceTask';
import { serviceResultsActions } from '@/modules/entities/ServiceResults';
import { finishResultMenu } from '@/modules/widgets/EventItem/model/EventItemThunk';
import { hasErrors } from '../lib/event-errors';
import { buildReportBody } from '../lib/report-body';
import { validateReport } from '../lib/validate-report';
import { eventActions } from './EventSlice';

const SEND_ERROR_TEXT =
    'Отчёт не отправлен. Всё, что вы ввели, осталось на месте: проверьте связь с интернетом и нажмите «Отправить» ещё раз.';

const cleanForm = () => (dispatch: AppDispatch) => {
    dispatch(setCurrentReportContact(null));
    dispatch(eventServiceTaskActions.setCleanTasks());
    dispatch(clearComment());
    dispatch(serviceResultsActions.clean());
    dispatch(eventReportActions.clean());
    dispatch(eventPlanServiceActions.clean());
};

/**
 * Отправить отчёт. Форма закрывается, только когда бэк его принял. Повтор
 * после сбоя идёт с тем же номером: дошедший отчёт второй раз не проведётся.
 */
export const send =
    () =>
    async (dispatch: AppDispatch, getState: AppGetState): Promise<void> => {
        const { isSending, operationId } = getState().event;
        if (isSending) return;

        const errors = validateReport(getState());
        dispatch(eventActions.setErrors(errors));
        if (hasErrors(errors)) return;

        dispatch(
            eventActions.startSending({ operationId: operationId || uuid() }),
        );
        try {
            await getEventServiceCalling().callEventHandle(
                buildReportBody(getState()),
            );
        } catch (error) {
            // Целиком ошибку не пишем: в ней тело отчёта с данными клиента.
            console.error(
                'Отчёт не отправлен',
                error instanceof Error ? error.message : '',
            );
            dispatch(eventActions.finishSending({ error: SEND_ERROR_TEXT }));
            return;
        }

        dispatch(eventActions.finishSending({ error: '' }));
        dispatch(finishResultMenu());
        dispatch(cleanForm());
    };
