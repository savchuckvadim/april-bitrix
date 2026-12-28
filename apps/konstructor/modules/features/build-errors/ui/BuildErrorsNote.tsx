'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { AlertRadar } from '@/modules/shared/ui';
import { selectBuildErrors } from '../model/build-errors.selectors';

/**
 * Ошибки состава в «Итоге»: красный блок с точкой-локатором и полным списком,
 * у товаров кроме главного — с названием набора. Ошибок нет или строгость
 * «предупреждения» — ничего не рисуется.
 */
export const BuildErrorsNote = () => {
    const errors = useAppSelector(selectBuildErrors);
    if (!errors.length) return null;

    return (
        <div
            role="alert"
            className="rounded-md border border-destructive bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
            <div className="flex items-center gap-2.5 text-sm font-semibold">
                <AlertRadar />
                {errors.length > 1 ? `Ошибки в составе: ${errors.length}` : 'Ошибка в составе'}
            </div>
            <ul className="mt-1.5 flex flex-col gap-1">
                {errors.map(error => (
                    <li key={error.id}>
                        {error.place ? <span className="font-semibold">{error.place}: </span> : null}
                        {error.message}
                    </li>
                ))}
            </ul>
        </div>
    );
};
