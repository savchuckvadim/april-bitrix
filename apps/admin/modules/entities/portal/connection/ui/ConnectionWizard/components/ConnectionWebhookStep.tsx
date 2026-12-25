'use client';

import { useState } from 'react';
import {
    WebhookCheckCard,
    WebhookKeyForm,
} from '@/modules/entities/portal/keys';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    CONNECTION_TEXT as TEXT,
    connectionLinks,
} from '../../../consts/connection.const';
import { CabinetCardGate } from './CabinetCardGate';

/** Шаг «Вебхук»: вставить и сохранить, затем проверить пробным запросом. */
export const ConnectionWebhookStep = ({ portalId }: { portalId: number }) => {
    // Новый вебхук сохранён — результат прошлой проверки больше не верен.
    const [saves, setSaves] = useState(0);

    return (
        <div className="flex flex-col gap-4">
            <CabinetCardGate portalId={portalId}>
                {card => (
                    <WebhookKeyForm
                        portalId={portalId}
                        domain={card.domain}
                        onSaved={() => setSaves(count => count + 1)}
                    />
                )}
            </CabinetCardGate>
            <WebhookCheckCard key={saves} portalId={portalId} />
            <GuideLink
                link={{
                    title: TEXT.keysLink,
                    href: connectionLinks.keys(portalId),
                }}
            />
        </div>
    );
};
