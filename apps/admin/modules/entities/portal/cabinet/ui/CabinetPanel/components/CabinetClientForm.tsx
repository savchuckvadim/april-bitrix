'use client';

import type { StartConnectionResult } from '@/modules/entities/connect/model';
import { StartConnectionForm } from '@/modules/entities/connect/ui/StartConnectionForm/StartConnectionForm';
import { CABINET_TEXT as TEXT } from '../../../consts/cabinet.const';
import type { CabinetPortalCard } from '../../../model';
import { CabinetNoDomain } from './CabinetNoDomain';

interface CabinetClientFormProps {
    card: CabinetPortalCard;
    onStarted: (result: StartConnectionResult) => void;
}

/**
 * Портал без организации: завести новую или выбрать готовую и сразу —
 * владельца. Форма та же, что у нового подключения, только портал известен.
 */
export const CabinetClientForm = ({
    card: { portalId, domain },
    onStarted,
}: CabinetClientFormProps) => {
    if (!domain) return <CabinetNoDomain portalId={portalId} />;

    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">{TEXT.clientNone}</p>
            <StartConnectionForm
                clientId={null}
                portal={{ portalId, domain }}
                onStarted={onStarted}
            />
        </div>
    );
};
