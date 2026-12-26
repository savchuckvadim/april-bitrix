'use client';

import Link from 'next/link';
import { ABadge, AButton } from '@workspace/april-ui';
import { CONNECT_WIDGETS_PATH } from '@/modules/entities/connect/consts/connect-routes.const';
import { InstallStatusBadge } from '@/modules/entities/marketplace/shared';
import { CabinetAuthModeBlock } from './CabinetAuthModeBlock';
import { useRefreshCabinetWidgets } from '../../../lib/hooks/use-cabinet';
import type { CabinetAppStatus } from '../../../model';
import { AUTH_MODE_TITLE, WIDGET_TITLE } from '../../../consts/cabinet-app.const';

interface CabinetAppBlockProps {
    portalId: number;
    app: CabinetAppStatus;
    /** Блок «Перевод на OAuth» внутри; в «Подключении» он — отдельный шаг. */
    showAuthMode?: boolean;
}

/**
 * Приложение April на портале: установлено ли, чем бэкенд ходит в портал,
 * какие виджеты должны стоять — и кнопки «Обновить» / «Переустановить».
 * Список виджетов и режим меняются в «Настройках приложений» портала, адреса
 * фронтов — на странице «Виджеты приложения».
 */
export const CabinetAppBlock = ({ portalId, app, showAuthMode = true }: CabinetAppBlockProps) => {
    const refresh = useRefreshCabinetWidgets(portalId);

    const reinstall = () => {
        if (
            !window.confirm(
                'Переустановить виджеты? Все наши привязки на портале будут сняты и поставлены заново по списку. Чужие приложения не трогаются.',
            )
        )
            return;
        refresh.mutate(true);
    };

    return (
        <div className="flex flex-col gap-2">
            <h4 className="text-sm font-medium">Приложение April на портале</h4>
            <div className="flex flex-wrap items-center gap-2 text-sm">
                <ABadge
                    title={app.installed ? 'установлено' : app.uninstalledAt ? 'удалено' : 'не установлено'}
                    size="small"
                    color={app.installed ? 'green' : 'grey'}
                />
                {app.installStatus && app.installStatus !== 'installed' && (
                    <InstallStatusBadge status={app.installStatus} />
                )}
                <span className="text-muted-foreground">
                    Бэкенд ходит в портал: {AUTH_MODE_TITLE[app.bitrixAuthMode] ?? app.bitrixAuthMode}
                </span>
            </div>
            {showAuthMode && app.installed && <CabinetAuthModeBlock portalId={portalId} />}
            <p className="text-sm">
                Виджеты по списку:{' '}
                {app.widgets.length > 0 ? (
                    app.widgets.map(code => WIDGET_TITLE[code] ?? code).join(', ')
                ) : (
                    <span className="text-muted-foreground">
                        список пуст — привязки на портале не трогаются (так у действующих порталов)
                    </span>
                )}
            </p>
            <p className="text-xs text-muted-foreground">
                Список и режим — в разделе{' '}
                <Link href={`/portal/${portalId}/app-settings`} className="text-primary hover:underline">
                    «Настройки приложений»
                </Link>{' '}
                («Приложение April на портале»); адреса фронтов —{' '}
                <Link href={CONNECT_WIDGETS_PATH} className="text-primary hover:underline">
                    «Виджеты приложения»
                </Link>{' '}
                (действуют сразу на всех порталах, переустановка не нужна).
            </p>
            <div className="flex flex-wrap gap-2">
                <div>
                    <AButton
                        title="Обновить виджеты"
                        size="small"
                        isActive={app.installed && !refresh.isPending}
                        clickHendler={() => refresh.mutate(false)}
                    />
                </div>
                <div>
                    <AButton
                        title="Переустановить виджеты"
                        size="small"
                        color="grey"
                        isActive={app.installed && !refresh.isPending}
                        clickHendler={reinstall}
                    />
                </div>
            </div>
        </div>
    );
};
