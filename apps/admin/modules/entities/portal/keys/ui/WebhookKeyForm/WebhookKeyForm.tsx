'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { PortalKeyResponseDtoKeyName } from '@workspace/nest-admin-api';
import { AButton, AInput } from '@workspace/april-ui';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import {
    WEBHOOK_KEY_TEXT as TEXT,
    WEBHOOK_SAVE_ERROR,
} from '../../consts/webhook-key.const';
import { useSetPortalKey } from '../../lib/hooks';
import { parseWebhookInput } from '../../lib/webhook-input';

type Field = 'webhook';

interface WebhookKeyFormProps {
    portalId: number;
    /** Домен портала: вебхук обязан вести на него; неизвестен — `null`. */
    domain: string | null;
    /** Вебхук уже есть — новый его заменит. */
    replacing?: boolean;
    onSaved?: () => void;
}

/** Ввод вебхука портала: полный адрес из Битрикс24 или путь `rest/…`. */
export const WebhookKeyForm = ({
    portalId,
    domain,
    replacing = false,
    onSaved,
}: WebhookKeyFormProps) => {
    const [value, setValue] = useState('');
    const [error, setError] = useState<string | null>(null);
    const save = useSetPortalKey();

    const change = (_name: Field, next: string) => {
        setValue(next);
        setError(null);
    };

    const submit = () => {
        const parsed = parseWebhookInput(value, domain);
        if (!parsed.ok) {
            setError(parsed.error);
            return;
        }
        save.mutate(
            {
                portalId,
                keyName: PortalKeyResponseDtoKeyName.nestKey,
                value: parsed.key,
            },
            {
                onSuccess: () => {
                    setValue('');
                    toast.success(TEXT.saved, { description: TEXT.savedHint });
                    onSaved?.();
                },
                onError: failure =>
                    setError(russianApiErrorText(failure, WEBHOOK_SAVE_ERROR)),
            },
        );
    };

    return (
        <div className="flex max-w-xl flex-col gap-3">
            <AInput<Field>
                label={TEXT.label}
                errorMessage={error}
                nameForHandler="webhook"
                value={value}
                type="password"
                autoComplete="off"
                handleChange={change}
                handleOnFocus={() => undefined}
            />
            <p className="text-xs text-muted-foreground">
                {TEXT.hint}
                {replacing && ` ${TEXT.replaceHint}`}
            </p>
            <div className="w-48">
                <AButton
                    title={save.isPending ? TEXT.saving : TEXT.save}
                    size="small"
                    isActive={!save.isPending && value.trim().length > 0}
                    clickHendler={submit}
                />
            </div>
        </div>
    );
};
