'use client';

import { useSyncExternalStore } from 'react';
import type { SmallFrameSessionState } from '@workspace/bitrix';
import { smallFrameSession } from '../small-frame/small-frame';

const SERVER_STATE: SmallFrameSessionState = { enabled: false, running: false, hold: false };

const getServerSnapshot = (): SmallFrameSessionState => SERVER_STATE;

const expand = (): void => {
    void smallFrameSession.expand();
};

/**
 * Вкладка карточки (маленький экран): приложение само встаёт на весь экран.
 * Сессию запускает app-init, здесь только её состояние для экрана загрузки и
 * кнопки «Развернуть на весь экран». Вне вкладки карточки все признаки false.
 */
export const useSmallFrameAlign = () => {
    const state = useSyncExternalStore(
        smallFrameSession.subscribe,
        smallFrameSession.getSnapshot,
        getServerSnapshot,
    );

    return {
        /** Кнопка «Развернуть на весь экран» есть: вкладка карточки во фрейме */
        canExpand: state.enabled,
        /** Выравнивание идёт: кнопка выключена */
        isAligning: state.running,
        /** Идёт первое выравнивание: экран загрузки ещё не гасим */
        isHoldingLoader: state.hold,
        expand,
    };
};
