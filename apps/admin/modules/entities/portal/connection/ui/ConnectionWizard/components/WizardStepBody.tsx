'use client';

import {
    CabinetAuthModeBlock,
    CabinetClientBlock,
    CabinetOwnerBlock,
} from '@/modules/entities/portal/cabinet';
import { PeoplePanel } from '@/modules/entities/portal/people';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';
import { isConnectionStepCode } from '../../../lib/view/connection-wizard.view';
import type { ConnectionOrigin, ConnectionStepStatus } from '../../../model';
import { CabinetCardGate } from './CabinetCardGate';
import { ConnectionAppKeysStep } from './ConnectionAppKeysStep';
import { ConnectionEntitiesStep } from './ConnectionEntitiesStep';
import { ConnectionInstallStep } from './ConnectionInstallStep';
import { ConnectionWebhookStep } from './ConnectionWebhookStep';
import { ConnectionWidgetsStep } from './ConnectionWidgetsStep';

interface WizardStepBodyProps {
    portalId: number;
    code: string;
    status: ConnectionStepStatus | null;
    origin: ConnectionOrigin | null;
}

/**
 * Рабочий блок шага — уже существующие блоки «Кабинета», «Ключей» и
 * «Сотрудников». Шаг, о котором админка ещё не знает, показывается подсказкой
 * сервера без формы. Владельца заводят до вебхука, когда сотрудников портала
 * ещё не видно, поэтому у его шага свой блок: только владелец.
 */
export const WizardStepBody = ({
    portalId,
    code,
    status,
    origin,
}: WizardStepBodyProps) => {
    if (!isConnectionStepCode(code)) {
        return (
            <p className="text-sm text-muted-foreground">{TEXT.unknownStep}</p>
        );
    }

    switch (code) {
        case 'client':
            return (
                <CabinetCardGate portalId={portalId}>
                    {card => <CabinetClientBlock card={card} />}
                </CabinetCardGate>
            );
        case 'owner':
            return (
                <CabinetCardGate portalId={portalId}>
                    {card => <CabinetOwnerBlock card={card} />}
                </CabinetCardGate>
            );
        case 'employees':
            return <PeoplePanel portalId={portalId} />;
        case 'webhook':
            return (
                <ConnectionWebhookStep portalId={portalId} status={status} />
            );
        case 'app_keys':
            return <ConnectionAppKeysStep portalId={portalId} />;
        case 'install':
            return <ConnectionInstallStep portalId={portalId} />;
        case 'widgets':
            return <ConnectionWidgetsStep portalId={portalId} />;
        case 'entities':
            return (
                <ConnectionEntitiesStep
                    portalId={portalId}
                    status={status}
                    origin={origin}
                />
            );
        case 'auth_mode':
            return <CabinetAuthModeBlock portalId={portalId} />;
    }
};
