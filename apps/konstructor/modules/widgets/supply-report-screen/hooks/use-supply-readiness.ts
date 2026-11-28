'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectSupplyReadiness, supplyReadinessEqual } from '@/modules/entities/supply-report-document';
import { scrollToSupplyBlock } from '../lib/supply-report-anchor.util';

/** Чек-лист готовности отчёта для итога: строки по блокам и переход к блоку по клику. */
export const useSupplyReadiness = () => {
    const rows = useAppSelector(selectSupplyReadiness, supplyReadinessEqual);

    return { rows, goTo: scrollToSupplyBlock };
};
