'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { BITRIX_APP_TEXT as TEXT } from '../../consts/bitrix-app.const';
import type { BitrixAppField } from '../../lib/view/bitrix-app.view';

/** Поле формы Битрикс24: как называется там и что в него ввести. */
export const BitrixAppFieldRow = ({
    label,
    value,
    copy,
    items,
}: BitrixAppField) => {
    const [copied, setCopied] = useState(false);

    const copyValue = async () => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
        } catch {
            toast.error(TEXT.copyFailed);
        }
    };

    return (
        <li className="text-sm">
            <span className="text-muted-foreground">«{label}»</span>{' '}
            {copy ? (
                <>
                    <code className="rounded bg-muted px-1 text-xs break-all">
                        {value}
                    </code>{' '}
                    <button
                        type="button"
                        className="text-xs text-primary underline underline-offset-2"
                        onClick={() => void copyValue()}
                    >
                        {copied ? TEXT.copied : TEXT.copy}
                    </button>
                </>
            ) : (
                <span className="font-medium">— {value}</span>
            )}
            {items && (
                <ul className="mt-1 flex flex-wrap gap-1">
                    {items.map(item => (
                        <li
                            key={item}
                            className="rounded bg-muted px-1.5 py-0.5 text-xs"
                        >
                            {item}
                        </li>
                    ))}
                </ul>
            )}
        </li>
    );
};
