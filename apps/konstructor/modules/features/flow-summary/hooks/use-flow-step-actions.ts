'use client';

import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/modules/app';
import { selectMainRow } from '@/modules/entities/row-set';
import {
    ROUTE_KONSTRUCTOR,
    findFlowNeighbours,
    isFlowNextLocked,
    useFlowFrameState,
    useFlowNextAction,
    useFlowSurface,
    useKonstructorNavigation,
    type FlowNextAction,
    type FlowRoute,
} from '@/modules/shared/lib/routing';

const NO_LOCKS: readonly FlowRoute[] = [];

/**
 * Соседи текущего шага по шагам поверхности. «Далее» сначала выполняет действие
 * экрана (применить параметры, собрать строку) и идёт дальше только по его
 * успеху; экран занят или следующий шаг закрыт для «Далее» поверхностью
 * (экспресс-счёт без сделки или счетов, ошибки в составе) — «Далее» закрыто, у
 * кнопки стоит причина, если поверхность её дала. Действие отдаётся и
 * рамке: клик по шагу в степпере может выполнить его так же. «Назад» с первого
 * шага — на старт, если он есть.
 */
export const useFlowStepActions = (onNext?: FlowNextAction) => {
    const pathname = usePathname();
    const nav = useKonstructorNavigation();
    const surface = useFlowSurface();
    const frame = useFlowFrameState();
    useFlowNextAction(onNext);
    // Комплект выбран — главная кнопка в его цвете (легаси complect--active)
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const isComplectTone = hasMainRow;
    const { prev, next, canGoBack } = findFlowNeighbours(pathname, surface);
    const isNextLocked = isFlowNextLocked({
        next,
        nextLockedSteps: frame?.nextLockedSteps ?? NO_LOCKS,
        busy: frame?.busy ?? false,
    });

    const goNext = async () => {
        if (!next || isNextLocked) return;
        if (onNext && !(await onNext())) return;
        nav.to(next.route);
    };

    return {
        hasMainRow,
        nextLabel: next?.label ?? null,
        isNextLocked,
        /** Почему «Далее» закрыто; null — открыто или пояснять нечего */
        lockReason: isNextLocked ? (frame?.nextLockReason ?? null) : null,
        isComplectTone,
        goNext,
        canGoBack,
        goBack: () => nav.to(prev?.route ?? ROUTE_KONSTRUCTOR.START),
    };
};
