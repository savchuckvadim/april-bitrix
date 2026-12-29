import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { useIsSmallDisplay } from '@/modules/app/lib/hooks/use-is-small-display';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import { send } from '@/modules/processes/event';
import { cancelResultMenu } from '../../model/EventItemThunk';

/** Состояние и действия формы отчёта. */
export const useEventItem = () => {
    const dispatch = useAppDispatch();
    const displayMode = useAppSelector(state => state.app.display.mode);
    const isSignalOpen = useAppSelector(state => state.serviceSignal.isActive);
    const isSmallDisplay = useIsSmallDisplay();

    return {
        isSignalOpen,
        isSmallDisplay,
        inEntityCard: displayMode === APP_DISPLAY_MODE.ENTITY_CARD,
        inCallCard: displayMode === APP_DISPLAY_MODE.CALL_CARD,
        send: () => dispatch(send()),
        cancel: () => dispatch(cancelResultMenu()),
    };
};
