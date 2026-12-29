'use client';

import { useState } from 'react';
import {
    WebhookCheckCard,
    WebhookKeyBlock,
} from '@/modules/entities/portal/keys';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    CONNECTION_TEXT as TEXT,
    connectionLinks,
} from '../../../consts/connection.const';
import type { ConnectionStepStatus } from '../../../model';
import { CabinetCardGate } from './CabinetCardGate';

interface ConnectionWebhookStepProps {
    portalId: number;
    status: ConnectionStepStatus | null;
}

/**
 * Шаг «Вебхук»: вставить, сохранить и проверить пробным запросом. Вебхук уже
 * сохранён — первой идёт проверка, а поле ввода открывается кнопкой.
 */
export const ConnectionWebhookStep = ({
    portalId,
    status,
}: ConnectionWebhookStepProps) => {
    // Новый вебхук сохранён — результат прошлой проверки больше не верен.
    const [saves, setSaves] = useState(0);
    const saved = status === 'done';
    const check = <WebhookCheckCard key={saves} portalId={portalId} />;

    return (
        <div className="flex flex-col gap-4">
            {saved && check}
            <CabinetCardGate portalId={portalId}>
                {card => (
                    <WebhookKeyBlock
                        portalId={portalId}
                        domain={card.domain}
                        saved={saved}
                        onSaved={() => setSaves(count => count + 1)}
                    />
                )}
            </CabinetCardGate>
            {!saved && check}
            <GuideLink
                link={{
                    title: TEXT.keysLink,
                    href: connectionLinks.keys(portalId),
                }}
            />
        </div>
    );
};
