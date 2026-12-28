'use client';

import { useState } from 'react';
import { AButton, AInput } from '@workspace/april-ui';
import { BITRIX_APP_TEXT as TEXT } from '../../consts/bitrix-app.const';
import { useSaveCabinetBitrixAppKeys } from '../../lib/hooks/use-cabinet-bitrix-app';

type Field = 'clientId' | 'clientSecret';
const EMPTY: Record<Field, string> = { clientId: '', clientSecret: '' };

interface BitrixAppKeysFormProps {
    portalId: number;
    onSaved: () => void;
}

/** Ввод ключей локального приложения: код и ключ из карточки Битрикс24. */
export const BitrixAppKeysForm = ({
    portalId,
    onSaved,
}: BitrixAppKeysFormProps) => {
    const save = useSaveCabinetBitrixAppKeys(portalId);
    const [form, setForm] = useState(EMPTY);
    const clientId = form.clientId.trim();
    const clientSecret = form.clientSecret.trim();

    const change = (name: Field, value: string) =>
        setForm(prev => ({ ...prev, [name]: value }));

    const submit = () =>
        save.mutate(
            { clientId, clientSecret },
            {
                onSuccess: () => {
                    setForm(EMPTY);
                    onSaved();
                },
            },
        );

    return (
        <div className="flex flex-col gap-3">
            <div className="grid gap-3 md:grid-cols-2">
                <AInput<Field>
                    label={TEXT.clientId}
                    errorMessage={null}
                    nameForHandler="clientId"
                    value={form.clientId}
                    autoComplete="off"
                    handleChange={change}
                    handleOnFocus={() => save.reset()}
                />
                <AInput<Field>
                    label={TEXT.clientSecret}
                    errorMessage={null}
                    nameForHandler="clientSecret"
                    value={form.clientSecret}
                    type="password"
                    autoComplete="off"
                    handleChange={change}
                    handleOnFocus={() => save.reset()}
                />
            </div>
            <div className="w-44">
                <AButton
                    title={save.isPending ? TEXT.saving : TEXT.save}
                    size="small"
                    isActive={!save.isPending && !!clientId && !!clientSecret}
                    clickHendler={submit}
                />
            </div>
        </div>
    );
};
