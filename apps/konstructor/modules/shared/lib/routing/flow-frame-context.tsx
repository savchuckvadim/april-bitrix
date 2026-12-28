'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject, ReactNode } from 'react';
import type { FlowRoute } from './routes';

/** «Далее» экрана шага: false — остаться на шаге. */
export type FlowNextAction = () => boolean | Promise<boolean>;

/** Меняющееся состояние рамки: его читают степпер и «Далее». */
export interface FlowFrameState {
    /** Шаги, закрытые поверхностью в степпере (без сделки — «Документ», без счетов — «Счёт») */
    lockedSteps: readonly FlowRoute[];
    /** Шаги, к которым не ведёт и «Далее» экрана (экспресс-счёт без сделки, ошибки в составе) */
    nextLockedSteps: readonly FlowRoute[];
    /** Почему «Далее» закрыто: текст у кнопки; null — без пояснения */
    nextLockReason: string | null;
    /** Экран занят (счёт выставляется): по степперу никуда не уйти */
    busy: boolean;
    /** Строка шагов с «Назад» показана: своя кнопка экрану не нужна */
    hasNav: boolean;
}

/** Стабильная часть рамки: через неё экран занимает рамку и отдаёт ей «Далее», не перерисовываясь от busy. */
export interface FlowFrameControl {
    setBusy: (busy: boolean) => void;
    /** «Далее» текущего экрана: степпер может выполнить его перед переходом */
    nextRef: MutableRefObject<FlowNextAction | null>;
}

const FlowFrameStateContext = createContext<FlowFrameState | null>(null);
const FlowFrameControlContext = createContext<FlowFrameControl | null>(null);

const NO_LOCKS: readonly FlowRoute[] = [];

export interface FlowFrameProviderProps {
    lockedSteps?: readonly FlowRoute[];
    nextLockedSteps?: readonly FlowRoute[];
    nextLockReason?: string | null;
    hasNav?: boolean;
    children: ReactNode;
}

/**
 * Связь рамки шагов с экраном внутри неё: закрытые шаги видны «Далее» экрана,
 * а экран сообщает рамке, что занят, и отдаёт ей своё «Далее».
 */
export const FlowFrameProvider = ({
    lockedSteps = NO_LOCKS,
    nextLockedSteps = NO_LOCKS,
    nextLockReason = null,
    hasNav = true,
    children,
}: FlowFrameProviderProps) => {
    const [busy, setBusy] = useState(false);
    const nextRef = useRef<FlowNextAction | null>(null);
    const control = useMemo(() => ({ setBusy, nextRef }), [setBusy]);
    const state = useMemo(
        () => ({ lockedSteps, nextLockedSteps, nextLockReason, busy, hasNav }),
        [lockedSteps, nextLockedSteps, nextLockReason, busy, hasNav],
    );
    return (
        <FlowFrameControlContext.Provider value={control}>
            <FlowFrameStateContext.Provider value={state}>{children}</FlowFrameStateContext.Provider>
        </FlowFrameControlContext.Provider>
    );
};

/** Состояние рамки шагов вокруг экрана; null — экран без степпера. */
export const useFlowFrameState = (): FlowFrameState | null => useContext(FlowFrameStateContext);

/** Стабильная часть рамки; null — экран без степпера. */
export const useFlowFrameControl = (): FlowFrameControl | null => useContext(FlowFrameControlContext);

/** Экран занят (запрос в полёте): пока флаг стоит, шаги степпера закрыты. Без рамки — ничего. */
export const useFlowBusy = (busy: boolean) => {
    const setBusy = useContext(FlowFrameControlContext)?.setBusy;
    useEffect(() => {
        if (!setBusy) return;
        setBusy(busy);
        return () => setBusy(false);
    }, [setBusy, busy]);
};

/** Экран отдаёт рамке своё «Далее»; без действия — ничего не отдаёт. */
export const useFlowNextAction = (onNext?: FlowNextAction) => {
    const nextRef = useContext(FlowFrameControlContext)?.nextRef;
    useEffect(() => {
        if (!nextRef || !onNext) return;
        nextRef.current = onNext;
        return () => {
            if (nextRef.current === onNext) nextRef.current = null;
        };
    }, [nextRef, onNext]);
};
