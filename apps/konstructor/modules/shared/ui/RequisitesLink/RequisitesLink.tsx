'use client';

import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '../../lib/routing';

export interface RequisitesLinkProps {
    label?: string;
    /** Цвет под фон: в тултипе ссылка светлая. */
    className?: string;
}

/**
 * Ссылка на экран реквизитов: туда отправляют за ИНН и остальными данными
 * плательщика. Вернуться можно кнопкой «Назад» на самом экране реквизитов.
 */
export const RequisitesLink = ({ label = 'Открыть реквизиты', className }: RequisitesLinkProps) => {
    const nav = useKonstructorNavigation();

    return (
        <Button
            type="button"
            variant="link"
            size="sm"
            className={cn('h-auto w-fit p-0 text-xs', className)}
            onClick={() => nav.to(ROUTE_KONSTRUCTOR.REQUISITES)}
        >
            {label}
        </Button>
    );
};
