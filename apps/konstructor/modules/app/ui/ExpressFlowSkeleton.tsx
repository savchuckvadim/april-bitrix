'use client';

import { BuildParamsSkeleton } from '@/modules/widgets/build-params/ui/BuildParamsSkeleton';
import { PriceTableSkeleton } from '@/modules/widgets/price-table/ui/PriceTableSkeleton';

export interface ExpressFlowSkeletonProps {
    /** Шаг, на который пришли */
    kind: 'params' | 'invoice';
}

/** Каркас экспресс-счёта, пока решается вход: тот же, что у загрузки его шага. */
export const ExpressFlowSkeleton = ({ kind }: ExpressFlowSkeletonProps) =>
    kind === 'invoice' ? <PriceTableSkeleton /> : <BuildParamsSkeleton />;
