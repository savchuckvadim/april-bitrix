import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { EV_SERVICE_PLAN_CODE } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { setCurrentServiceResult } from '../model/ServiceResultsThunk';

/** Что сделано за звонок: отметки по типам событий. */
export const useServiceResults = () => {
    const dispatch = useAppDispatch();
    const results = useAppSelector(state => state.serviceResults);
    const taskEventType = useAppSelector(
        state => state.eventTask.current?.eventType,
    );

    return {
        results,
        /** Тип самой задачи: его отметку ставит форма, менеджер не меняет. */
        taskEventType,
        toggle: (code: EV_SERVICE_PLAN_CODE) =>
            dispatch(setCurrentServiceResult(code)),
    };
};
