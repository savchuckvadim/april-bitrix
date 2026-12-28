'use client';

import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/modules/app';
import { selectMainRow } from '@/modules/entities/row-set';
import {
    useFlowFrameState,
    useFlowSurface,
    useInvoiceReturn,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';
import { resolveFlowBack } from '../lib/flow-back.util';

/** «Назад» в строке шагов; пока счёт выставляется, кнопка закрыта вместе с шагами. */
export const useFlowBack = () => {
    const pathname = usePathname();
    const surface = useFlowSurface();
    const ret = useInvoiceReturn();
    const nav = useKonstructorNavigation();
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const isBusy = useFlowFrameState()?.busy ?? false;
    const target = resolveFlowBack({ pathname, surface, ret, hasMainRow });

    return {
        isVisible: target !== null,
        isDisabled: isBusy,
        go: () => {
            if (target) nav.to(target.route, target.from);
        },
    };
};
