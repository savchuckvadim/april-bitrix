'use client';

import { Button } from '@workspace/ui/components/button';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '../../lib/routing';

export interface RequisitesLinkProps {
    label?: string;
}

/**
 * Ссылка на экран реквизитов: туда отправляют за ИНН и остальными данными
 * плательщика. Вернуться можно кнопкой «Назад» на самом экране реквизитов.
 */
export const RequisitesLink = ({ label = 'Открыть реквизиты' }: RequisitesLinkProps) => {
    const nav = useKonstructorNavigation();

    return (
        <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto w-fit p-0 text-xs"
            onClick={() => nav.to(ROUTE_KONSTRUCTOR.REQUISITES)}
        >
            {label}
        </Button>
    );
};
