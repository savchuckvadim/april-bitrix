'use client';

import { FC, useState } from 'react';
import { shallowEqual } from 'react-redux';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectPresentationReportMissingIds } from '../lib/check-presentation.selectors';
import { PresentationReport } from './PresentationReport';

/**
 * Отчёт о презентации в окне «Осталось заполнить»: только пункты, пустые
 * В МОМЕНТ ОТКРЫТИЯ окна.
 *
 * Именно снимок, а не живой фильтр: иначе пункт исчезал бы из окна на
 * первой набранной букве, и поле размонтировалось бы под пальцами.
 * Заполненный в окне пункт остаётся на месте — как и пункты самого окна.
 * Снимок берётся при появлении пункта в окне (компонент монтируется вместе
 * с ним) тем же правилом, что держит отправку (`getMissingRequiredIds`).
 */
export const PreflightPresentationReport: FC = () => {
    const missing = useAppSelector(
        selectPresentationReportMissingIds,
        shallowEqual,
    );
    const [atOpen] = useState<readonly string[]>(missing);

    return <PresentationReport onlyIds={atOpen} />;
};
