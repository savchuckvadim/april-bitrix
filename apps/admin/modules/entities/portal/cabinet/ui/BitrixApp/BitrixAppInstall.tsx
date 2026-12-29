'use client';

import { AButton } from '@workspace/april-ui';
import { ToneBadge } from '@workspace/april-ui/badges';
import { BITRIX_APP_TEXT as TEXT } from '../../consts/bitrix-app.const';
import { useCheckCabinetBitrixApp } from '../../lib/hooks/use-cabinet-bitrix-app';
import { installMarks } from '../../lib/view/bitrix-app.view';
import type { CabinetBitrixAppConnection } from '../../model';

interface BitrixAppInstallProps {
    portalId: number;
    data: CabinetBitrixAppConnection;
}

/**
 * Установка приложения: что нажать в Битрикс24, стоит ли оно сейчас и
 * проверка ключей пробным обновлением доступа.
 */
export const BitrixAppInstall = ({ portalId, data }: BitrixAppInstallProps) => {
    const check = useCheckCabinetBitrixApp(portalId);
    const failure =
        data.lastRefresh?.ok === false ? data.lastRefresh.error : null;

    return (
        <div className="flex flex-col gap-3">
            <h4 className="text-sm font-medium">{TEXT.installTitle}</h4>
            <div className="flex flex-wrap items-center gap-2">
                {installMarks(data).map(mark => (
                    <ToneBadge key={mark.text} tone={mark.tone}>
                        {mark.text}
                    </ToneBadge>
                ))}
            </div>
            {failure && (
                <p className="text-xs text-destructive">
                    {TEXT.bitrixAnswer(failure)}
                </p>
            )}
            <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
                {TEXT.installSteps.map(step => (
                    <li key={step}>{step}</li>
                ))}
            </ol>
            <p className="text-xs text-muted-foreground">
                {TEXT.installReinstall}
            </p>
            <div className="flex flex-wrap items-center gap-3">
                <div className="w-52">
                    <AButton
                        title={check.isPending ? TEXT.checking : TEXT.check}
                        size="small"
                        isActive={!check.isPending}
                        clickHendler={() => check.mutate()}
                    />
                </div>
                {check.data && (
                    <span
                        className={
                            check.data.result === 'ok'
                                ? 'text-sm text-success'
                                : 'text-sm text-destructive'
                        }
                    >
                        {check.data.message}
                    </span>
                )}
            </div>
        </div>
    );
};
