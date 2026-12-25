'use client';

import type { ReactNode } from 'react';
import {
    useCabinetCard,
    type CabinetPortalCard,
} from '@/modules/entities/portal/cabinet';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';

interface CabinetCardGateProps {
    portalId: number;
    children: (card: CabinetPortalCard) => ReactNode;
}

/** Блоки кабинета, которым нужна карточка портала: ждёт её и показывает ошибку. */
export const CabinetCardGate = ({ portalId, children }: CabinetCardGateProps) => {
    const { data: card, isLoading, isError } = useCabinetCard(portalId);

    if (isLoading) return <p className="text-sm text-muted-foreground">{TEXT.cardLoading}</p>;
    if (isError || !card) return <p className="text-sm text-destructive">{TEXT.cardError}</p>;
    return <>{children(card)}</>;
};
