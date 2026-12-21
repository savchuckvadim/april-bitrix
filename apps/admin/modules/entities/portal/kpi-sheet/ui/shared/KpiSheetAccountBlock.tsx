'use client';

import { AButton } from '@workspace/april-ui';
import { ToneBadge } from '@workspace/april-ui/badges';
import { KPI_SHEET_ACCOUNT_TEXT } from '../../consts/kpi-sheet.const';
import { useCopyEmail } from '../../lib/hooks/use-copy-email';
import type { KpiSheetAccount } from '../../model';

const T = KPI_SHEET_ACCOUNT_TEXT;

/**
 * Служебная учётная запись Google: есть ли ключ на сервере, адрес с
 * кнопкой «Скопировать» и подсказкой, какие права дать в таблице клиента
 * (и какой доступ — нет); ключа нет или он не читается — почему.
 */
export const KpiSheetAccountBlock = ({
    account,
}: {
    account: KpiSheetAccount;
}) => {
    const copy = useCopyEmail();
    const email = account.serviceAccountEmail;

    return (
        <div className="space-y-1 rounded-md border px-3 py-2">
            <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
                {T.title}
                <ToneBadge
                    tone={account.keyPresent ? 'success' : 'destructive'}
                    variant="soft"
                    size="sm"
                >
                    {account.keyPresent ? T.keyPresent : T.keyMissing}
                </ToneBadge>
            </p>
            {!account.keyPresent && (
                <p className="text-sm text-destructive">{T.noKey}</p>
            )}
            {account.keyProblem && (
                <p className="text-sm text-destructive">{account.keyProblem}</p>
            )}
            {email && (
                <>
                    <div className="flex flex-wrap items-center gap-2">
                        <code className="break-all rounded bg-muted px-2 py-0.5 text-xs">
                            {email}
                        </code>
                        <AButton
                            title={T.copy}
                            size="xsmall"
                            color="grey"
                            clickHendler={() => copy(email)}
                        />
                    </div>
                    <p className="text-xs">{T.grantHint}</p>
                    <p className="text-xs text-warning">{T.linkWarning}</p>
                </>
            )}
            <p className="text-xs text-muted-foreground">
                {account.viaProxy ? T.viaProxy : T.direct}
            </p>
        </div>
    );
};
