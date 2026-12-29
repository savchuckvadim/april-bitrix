import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import { send } from '@/modules/processes/event';
import { getMissingFieldsText } from '@/modules/processes/event/lib/event-errors';
import { cancelResultMenu } from '../../model/EventItemThunk';

/** Состояние и действия формы отчёта. */
export const useEventItem = () => {
    const dispatch = useAppDispatch();
    const displayMode = useAppSelector(state => state.app.display.mode);
    const isSignalOpen = useAppSelector(state => state.serviceSignal.isActive);
    const { isSending, sendError, errors } = useAppSelector(
        state => state.event,
    );

    return {
        isSignalOpen,
        inEntityCard: displayMode === APP_DISPLAY_MODE.ENTITY_CARD,
        inCallCard: displayMode === APP_DISPLAY_MODE.CALL_CARD,
        isSending,
        /** Почему отчёт не ушёл: что заполнить или что случилось. */
        message: getMissingFieldsText(errors.current) || sendError,
        send: () => dispatch(send()),
        cancel: () => dispatch(cancelResultMenu()),
    };
};
