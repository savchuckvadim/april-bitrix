'use client';

import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { PAY_LINK_EMAIL_MAX_LENGTH } from '@/modules/entities/deal-invoice';

export interface PayLinkFormProps {
    email: string;
    onEmailChange: (email: string) => void;
    emailValid: boolean;
    /** Сумма к оплате готовой строкой: остаток у частично оплаченного счёта. */
    amountText: string;
    submitting: boolean;
    onSubmit: () => void;
}

/** Выдача ссылки: e-mail для чека, сумма к оплате и кнопка «Создать ссылку». */
export const PayLinkForm = ({
    email,
    onEmailChange,
    emailValid,
    amountText,
    submitting,
    onSubmit,
}: PayLinkFormProps) => (
    <form
        className="flex flex-col gap-3"
        onSubmit={event => {
            event.preventDefault();
            onSubmit();
        }}
    >
        <div className="flex flex-col gap-1.5">
            <Label htmlFor="pay-link-email">E-mail для чека</Label>
            <Input
                id="pay-link-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                maxLength={PAY_LINK_EMAIL_MAX_LENGTH}
                value={email}
                disabled={submitting}
                aria-invalid={email.trim() !== '' && !emailValid}
                onChange={event => onEmailChange(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">На этот адрес придёт чек об оплате (54-ФЗ)</p>
        </div>
        <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-muted-foreground">К оплате</span>
            <span className="font-medium tabular-nums text-foreground">{amountText}</span>
        </div>
        <Button type="submit" disabled={submitting || !emailValid}>
            {submitting ? 'Создаём…' : 'Создать ссылку'}
        </Button>
    </form>
);
