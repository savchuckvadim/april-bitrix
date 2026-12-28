'use client';

import { useState } from 'react';
import { AButton } from '@workspace/april-ui';

/** Скопировать в буфер; во фрейме Битрикса буфер может быть закрыт — тогда false. */
async function copyText(value: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(value);
        return true;
    } catch {
        return false;
    }
}

/** Текст для копирования: только чтение, выделяется кликом, кнопка «Скопировать». */
export const CopyField = ({ label, value }: { label: string; value: string }) => {
    const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
    const copy = async () => setState((await copyText(value)) ? 'copied' : 'manual');
    return (
        <div className="flex flex-col gap-1">
            <span className="text-sm">{label}</span>
            <div className="flex flex-wrap items-center gap-2">
                <input
                    readOnly
                    value={value}
                    onFocus={(event) => event.currentTarget.select()}
                    className="min-w-0 flex-1 rounded-md border bg-muted/40 px-2 py-1 font-mono text-xs"
                />
                <div>
                    <AButton title="Скопировать" size="small" color="grey" clickHendler={() => void copy()} />
                </div>
            </div>
            {state === 'copied' && <span className="text-xs text-muted-foreground">Скопировано</span>}
            {state === 'manual' && (
                <span className="text-xs text-muted-foreground">
                    Выделите текст в поле и скопируйте сочетанием Ctrl+C
                </span>
            )}
        </div>
    );
};
