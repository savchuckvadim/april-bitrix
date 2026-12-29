import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { send } from '@/modules/processes/event';
import { getMissingFieldsText } from '@/modules/processes/event/lib/event-errors';
import { cancelResultMenu } from '../../model/EventItemThunk';

/** Отправка отчёта: действия и то, чем она закончилась. */
export const useEventItem = () => {
    const dispatch = useAppDispatch();
    const { isSending, sendError, errors } = useAppSelector(
        state => state.event,
    );

    return {
        isSending,
        /** Почему отчёт не ушёл: что заполнить или что случилось. */
        message: getMissingFieldsText(errors.current) || sendError,
        send: () => dispatch(send()),
        cancel: () => dispatch(cancelResultMenu()),
    };
};
