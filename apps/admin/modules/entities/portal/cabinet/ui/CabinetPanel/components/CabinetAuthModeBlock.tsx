'use client';

import { ABadge, AButton } from '@workspace/april-ui';
import { useCabinetAuthMode } from '../../../lib/hooks/use-cabinet-auth-mode';
import { canRevertToWebhook, canSwitchToApp } from '../../../lib/view/auth-mode';
import { AUTH_CHECK_STATUS_VIEW, AUTH_MODE_TITLE } from '../../../consts/cabinet-app.const';

interface CabinetAuthModeBlockProps {
    portalId: number;
}

const CONFIRM_APP =
    'Перевести портал на OAuth? Все фоновые задачи и хуки портала пойдут через приложение April. Вернуть вебхук можно в любой момент.';
const CONFIRM_WEBHOOK = 'Вернуть портал на вебхук?';

/** Перевод портала на OAuth: проверка готовности, шаги, переключение и откат. */
export const CabinetAuthModeBlock = ({ portalId }: CabinetAuthModeBlockProps) => {
    const auth = useCabinetAuthMode(portalId);
    const busy = auth.isChecking || auth.isSwitching;

    const toApp = () => {
        if (window.confirm(CONFIRM_APP)) auth.switchTo('app');
    };
    const toWebhook = () => {
        if (window.confirm(CONFIRM_WEBHOOK)) auth.switchTo('webhook');
    };

    return (
        <div className="flex flex-col gap-2 rounded-md border p-3">
            <p className="text-sm">
                Сейчас:{' '}
                {auth.mode ? (AUTH_MODE_TITLE[auth.mode] ?? auth.mode) : 'загружается…'}
            </p>
            <div className="flex flex-wrap gap-2">
                <div>
                    <AButton
                        title={auth.isChecking ? 'Проверяем…' : 'Проверить готовность к OAuth'}
                        size="small"
                        color="grey"
                        isActive={!busy}
                        clickHendler={auth.runCheck}
                    />
                </div>
                <div>
                    <AButton
                        title="Перевести на OAuth"
                        size="small"
                        isActive={!busy && canSwitchToApp(auth.check, auth.mode)}
                        clickHendler={toApp}
                    />
                </div>
                {canRevertToWebhook(auth.mode) && (
                    <div>
                        <AButton
                            title="Вернуть вебхук"
                            size="small"
                            color="grey"
                            isActive={!busy}
                            clickHendler={toWebhook}
                        />
                    </div>
                )}
            </div>
            <p className="text-xs text-muted-foreground">Переключение действует в течение минуты</p>
            {auth.check && (
                <ul className="flex flex-col gap-2">
                    {auth.check.steps.map(step => {
                        const view = AUTH_CHECK_STATUS_VIEW[step.status];
                        return (
                            <li key={step.step} className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-2 text-sm">
                                    <ABadge title={view.title} size="small" color={view.color} />
                                    <span>{step.title}</span>
                                </div>
                                <span className="text-xs text-muted-foreground">{step.message}</span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};
