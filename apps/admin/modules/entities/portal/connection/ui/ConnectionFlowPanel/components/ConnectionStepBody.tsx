'use client';

import {
    CabinetAppBlock,
    CabinetAuthModeBlock,
    CabinetBitrixAppBlock,
    CabinetClientBlock,
    CabinetMembersBlock,
} from '@/modules/entities/portal/cabinet';
import { WebhookCheckCard } from '@/modules/entities/portal/keys';
import { GuideLink } from '@/modules/shared/ui/guide';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';
import type { ConnectionStepCode } from '../../../model';
import { CabinetCardGate } from './CabinetCardGate';
import { ConnectionInstallHint } from './ConnectionInstallHint';

interface ConnectionStepBodyProps {
    portalId: number;
    code: ConnectionStepCode;
    /** Шаг «Установка» ведёт к шагу с ключами: там адреса и статус установки. */
    onOpenKeys: () => void;
}

/**
 * Рабочий блок шага — уже существующие блоки вкладок «Ключи» и «Кабинет»,
 * их логика не меняется. Незнакомый код шага — без блока.
 */
export const ConnectionStepBody = ({ portalId, code, onOpenKeys }: ConnectionStepBodyProps) => {
    switch (code) {
        case 'webhook':
            return (
                <div className="flex flex-col gap-3">
                    <WebhookCheckCard portalId={portalId} />
                    <GuideLink link={{ title: TEXT.keysLink, href: `/portal/${portalId}/keys` }} />
                </div>
            );
        case 'app_keys':
            return <CabinetBitrixAppBlock portalId={portalId} />;
        case 'install':
            return <ConnectionInstallHint onOpenKeys={onOpenKeys} />;
        case 'organization':
            return (
                <CabinetCardGate portalId={portalId}>
                    {card => (
                        <div className="flex flex-col gap-6">
                            <CabinetClientBlock card={card} />
                            <div className="border-t pt-4">
                                <CabinetMembersBlock card={card} />
                            </div>
                        </div>
                    )}
                </CabinetCardGate>
            );
        case 'widgets':
            return (
                <div className="flex flex-col gap-3">
                    <CabinetCardGate portalId={portalId}>
                        {card => (
                            <CabinetAppBlock portalId={portalId} app={card.app} showAuthMode={false} />
                        )}
                    </CabinetCardGate>
                    <GuideLink link={{ title: TEXT.widgetsSettingsLink, href: '/settings' }} />
                </div>
            );
        case 'entities':
            return (
                <div className="flex flex-col gap-2">
                    <p className="text-sm">{TEXT.entitiesText}</p>
                    <GuideLink link={{ title: TEXT.entitiesLink, href: `/portal/${portalId}/pbx` }} />
                </div>
            );
        case 'auth_mode':
            return <CabinetAuthModeBlock portalId={portalId} />;
        default:
            return null;
    }
};
