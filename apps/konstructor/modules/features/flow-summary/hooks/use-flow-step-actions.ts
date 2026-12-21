'use client';

import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/modules/app';
import { selectMainRow } from '@/modules/entities/row-set';
import {
    ROUTE_KONSTRUCTOR,
    findFlowNeighbours,
    useFlowSurface,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';

/**
 * Соседи текущего шага по шагам поверхности. «Далее» сначала выполняет действие
 * экрана (применить параметры, собрать строку) и идёт дальше только по его
 * успеху. «Назад» с первого шага — на старт, если он есть.
 */
export const useFlowStepActions = (
    onNext?: () => boolean | Promise<boolean>,
) => {
    const pathname = usePathname();
    const nav = useKonstructorNavigation();
    const surface = useFlowSurface();
    // Комплект выбран — главная кнопка в его цвете (легаси complect--active)
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const isComplectTone = hasMainRow;
    const { prev, next, canGoBack } = findFlowNeighbours(pathname, surface);

    const goNext = async () => {
        if (!next) return;
        if (onNext && !(await onNext())) return;
        nav.to(next.route);
    };

    return {
        hasMainRow,
        nextLabel: next?.label ?? null,
        isComplectTone,
        goNext,
        canGoBack,
        goBack: () => nav.to(prev?.route ?? ROUTE_KONSTRUCTOR.START),
    };
};
