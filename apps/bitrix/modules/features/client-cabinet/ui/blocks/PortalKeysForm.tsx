'use client';

import { useState } from 'react';
import { AButton, AInput } from '@workspace/april-ui';
import {
    savePortalKeys,
    type CabinetPortalKeys,
    type CabinetPortalKeysPayload,
} from '@workspace/bitrix';
import { useCabinetAction } from '../../lib/cabinet-hooks';
import { PORTAL_KEYS_TEXT } from '../../lib/cabinet-texts';

type Field = 'webhook' | 'vibeKey';
const EMPTY: Record<Field, string> = { webhook: '', vibeKey: '' };

/** Только заполненные поля: пустое не меняет сохранённое. */
function buildPayload(form: Record<Field, string>): CabinetPortalKeysPayload {
    const webhook = form.webhook.trim();
    const vibeKey = form.vibeKey.trim();
    return {
        ...(webhook ? { webhook } : {}),
        ...(vibeKey ? { vibeKey } : {}),
    };
}

/** Форма ключей портала: вебхук и ключ VibeCode. Значения обратно не показываются. */
export const PortalKeysForm = ({
    portalId,
    keys,
    onSaved,
}: {
    portalId: number;
    keys: CabinetPortalKeys;
    onSaved: (next: CabinetPortalKeys) => void;
}) => {
    const [form, setForm] = useState(EMPTY);
    const action = useCabinetAction();
    const payload = buildPayload(form);
    const hasChanges = Object.keys(payload).length > 0;
    const set = (name: Field, value: string) => setForm((prev) => ({ ...prev, [name]: value }));

    const submit = async () => {
        const result = await action.run(() => savePortalKeys(portalId, payload));
        if (result) {
            setForm(EMPTY);
            onSaved(result);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <AInput<Field>
                    label={PORTAL_KEYS_TEXT.webhookLabel}
                    errorMessage={null}
                    nameForHandler="webhook"
                    value={form.webhook}
                    autoComplete="off"
                    handleChange={set}
                    handleOnFocus={() => action.clearError()}
                />
                <p className="text-xs text-muted-foreground">{PORTAL_KEYS_TEXT.webhookHint}</p>
                <p className="text-sm">
                    {keys.webhook.set && keys.webhook.masked
                        ? `${PORTAL_KEYS_TEXT.set}: ${keys.webhook.masked}`
                        : PORTAL_KEYS_TEXT.notSet}
                </p>
            </div>
            <div className="flex flex-col gap-1">
                <AInput<Field>
                    label={PORTAL_KEYS_TEXT.vibeLabel}
                    errorMessage={null}
                    nameForHandler="vibeKey"
                    value={form.vibeKey}
                    type="password"
                    autoComplete="off"
                    handleChange={set}
                    handleOnFocus={() => action.clearError()}
                />
                <p className="text-sm">
                    {keys.vibeKey.set ? PORTAL_KEYS_TEXT.set : PORTAL_KEYS_TEXT.notSet}
                </p>
            </div>
            {action.error && <p className="text-sm text-destructive">{action.error}</p>}
            <div className="w-48">
                <AButton
                    title={action.busy ? PORTAL_KEYS_TEXT.saving : PORTAL_KEYS_TEXT.save}
                    isActive={!action.busy && hasChanges}
                    clickHendler={() => void submit()}
                />
            </div>
        </div>
    );
};
