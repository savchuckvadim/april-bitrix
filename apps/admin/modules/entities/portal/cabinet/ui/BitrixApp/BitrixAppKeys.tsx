'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import { ToneBadge } from '@workspace/april-ui/badges';
import { BITRIX_APP_TEXT as TEXT } from '../../consts/bitrix-app.const';
import { keysSavedText } from '../../lib/view/bitrix-app.view';
import type { CabinetBitrixAppConnection } from '../../model';
import { BitrixAppKeysForm } from './BitrixAppKeysForm';

interface BitrixAppKeysProps {
    portalId: number;
    keys: CabinetBitrixAppConnection['keys'];
}

/**
 * Ключи приложения. Сохранённые показываются отметкой, а не пустыми полями:
 * пустая форма читается как «ключи пропали» и просит ввести их второй раз.
 */
export const BitrixAppKeys = ({ portalId, keys }: BitrixAppKeysProps) => {
    const [replacing, setReplacing] = useState(false);
    const showForm = !keys.set || replacing;

    return (
        <div className="flex flex-col gap-3">
            <h4 className="text-sm font-medium">{TEXT.keysTitle}</h4>
            {keys.set && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <ToneBadge tone="success">{keysSavedText(keys)}</ToneBadge>
                    {keys.clientId && (
                        <code className="rounded bg-muted px-1 text-xs break-all">
                            {keys.clientId}
                        </code>
                    )}
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setReplacing(open => !open)}
                    >
                        {replacing ? TEXT.keysCancel : TEXT.keysReplace}
                    </Button>
                </div>
            )}
            {keys.set && replacing && (
                <p className="text-xs text-muted-foreground">
                    {TEXT.keysReplaceHint}
                </p>
            )}
            {showForm && (
                <BitrixAppKeysForm
                    portalId={portalId}
                    onSaved={() => setReplacing(false)}
                />
            )}
        </div>
    );
};
