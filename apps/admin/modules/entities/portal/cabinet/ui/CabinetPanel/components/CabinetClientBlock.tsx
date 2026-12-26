'use client';

import { useState } from 'react';
import type { StartConnectionResult } from '@/modules/entities/connect/model';
import { StartResult } from '@/modules/entities/connect/ui/StartResult/StartResult';
import type { CabinetPortalCard } from '../../../model';
import { CabinetClientForm } from './CabinetClientForm';
import { CabinetOrganization } from './CabinetOrganization';

interface CabinetClientBlockProps {
    card: CabinetPortalCard;
}

/**
 * Организация портала — в разделе «Кабинет» и на шаге «Клиент». Её нет —
 * форма; есть — какая. Итог отправки живёт здесь, а не в форме: организация
 * появляется в карточке сразу, и форма ушла бы вместе со ссылкой владельцу.
 */
export const CabinetClientBlock = ({ card }: CabinetClientBlockProps) => {
    const [started, setStarted] = useState<StartConnectionResult | null>(null);

    return (
        <div className="flex flex-col gap-4">
            {started && <StartResult result={started} isKnownPortal />}
            {card.clientId !== null && (
                <CabinetOrganization
                    card={card}
                    clientId={card.clientId}
                    onDetached={() => setStarted(null)}
                />
            )}
            {card.clientId === null && !started && (
                <CabinetClientForm card={card} onStarted={setStarted} />
            )}
        </div>
    );
};
