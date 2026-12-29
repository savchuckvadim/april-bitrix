'use client';

import { ABadge } from '@workspace/april-ui';
import { InstallStatusBadge } from '@/modules/entities/marketplace/shared';
import { AUTH_MODE_TITLE } from '../../../consts/cabinet-app.const';
import type { CabinetAppStatus } from '../../../model';
import { PortalWidgetsBlock } from '../../PortalWidgets/PortalWidgetsBlock';
import { CabinetAuthModeBlock } from './CabinetAuthModeBlock';

interface CabinetAppBlockProps {
    portalId: number;
    app: CabinetAppStatus;
}

/**
 * Приложение April на портале: установлено ли, чем бэкенд ходит в портал и
 * какие виджеты должны стоять.
 */
export const CabinetAppBlock = ({ portalId, app }: CabinetAppBlockProps) => (
    <div className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">Приложение April на портале</h3>
        <div className="flex flex-wrap items-center gap-2 text-sm">
            <ABadge
                title={
                    app.installed
                        ? 'установлено'
                        : app.uninstalledAt
                          ? 'удалено'
                          : 'не установлено'
                }
                size="small"
                color={app.installed ? 'green' : 'grey'}
            />
            {app.installStatus && app.installStatus !== 'installed' && (
                <InstallStatusBadge status={app.installStatus} />
            )}
            <span className="text-muted-foreground">
                Бэкенд ходит в портал:{' '}
                {AUTH_MODE_TITLE[app.bitrixAuthMode] ?? app.bitrixAuthMode}
            </span>
        </div>
        {app.installed && <CabinetAuthModeBlock portalId={portalId} />}
        <PortalWidgetsBlock portalId={portalId} app={app} />
    </div>
);
