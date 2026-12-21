'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import {
    payLinkStatusLabel,
    type DealInvoicePayLink,
} from '@/modules/entities/deal-invoice';
import { formatRub } from '@/modules/shared/lib/money';
import { safeWebUrl } from '@/modules/shared/lib/safe-url.util';
import { usePayLinkResult } from '../../hooks/use-pay-link-result';

export interface PayLinkResultProps {
    link: DealInvoicePayLink;
    /** Предупреждения выдачи: ссылка выдана, но побочное действие не удалось. */
    warnings: readonly string[];
    /** Пометка устаревшей ссылки; null у действующей. */
    staleNote: string | null;
    /** Расхождение ссылки со счётом (оплачен, остаток изменился); null, когда сходится. */
    driftText: string | null;
}

/** Готовая ссылка: поле для чтения, «Скопировать», QR, статус при выдаче, сумма, расхождение и предупреждения. */
export const PayLinkResult = ({ link, warnings, staleNote, driftText }: PayLinkResultProps) => {
    const { inputRef, select, copy, hint } = usePayLinkResult(link.payUrl);
    // QR отдаёт сервис оплат: показываем только по https
    const qrUrl = safeWebUrl(link.qrUrl, { httpsOnly: true });

    return (
        <div className="flex flex-col gap-3">
            {staleNote ? <p className="text-xs text-warning">{staleNote}</p> : null}
            {driftText ? <p className="text-sm text-warning">{driftText}</p> : null}
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="pay-link-url">Ссылка на оплату</Label>
                <div className="flex gap-2">
                    <Input
                        id="pay-link-url"
                        ref={inputRef}
                        readOnly
                        value={link.payUrl}
                        onFocus={select}
                        onClick={select}
                    />
                    <Button type="button" variant="outline" onClick={copy}>
                        Скопировать
                    </Button>
                </div>
                {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
            </div>
            {qrUrl ? (
                <div className="flex justify-center">
                    {/* QR отдаёт сервис оплат по произвольному адресу: next/image с его оптимизацией не подходит */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrUrl} alt="QR-код для оплаты" className="size-44 rounded-md bg-card p-2" />
                </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <ToneBadge tone="muted" variant="soft" size="sm">
                    {payLinkStatusLabel(link.status)}
                </ToneBadge>
                <span className="tabular-nums text-foreground">{formatRub(link.amount)}</span>
                <span className="text-xs text-muted-foreground">Чек: {link.email}</span>
            </div>
            {warnings.length > 0 ? (
                <ul className="list-disc space-y-1 pl-5 text-xs text-warning">
                    {warnings.map(text => (
                        <li key={text}>{text}</li>
                    ))}
                </ul>
            ) : null}
        </div>
    );
};
