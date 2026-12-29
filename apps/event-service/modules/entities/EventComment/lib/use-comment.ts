import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { eventReportActions } from '@/modules/entities/EventReport';
import { saveComment } from '@/modules/entities/EventReport/model/EventReportThunk';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { eventActions } from '@/modules/processes/event';

/** Комментарий отчёта: текст, ошибка и черновик в браузере. */
export const useComment = () => {
    const dispatch = useAppDispatch();
    const text = useAppSelector(
        state => state.eventReport.report[EV_REPORT_PROP.COMMENT],
    );
    const error = useAppSelector(
        state => state.event.errors.current[EV_REPORT_PROP.COMMENT],
    );
    const currentTask = useAppSelector(state => state.eventTask.current);

    const changeText = (value: string) => {
        if (error) {
            dispatch(
                eventActions.setError({
                    code: EV_REPORT_PROP.COMMENT,
                    value: '',
                }),
            );
        }
        dispatch(eventReportActions.setComment(value));
    };

    return {
        text,
        error,
        currentTask,
        changeText,
        saveDraft: () => dispatch(saveComment()),
    };
};
