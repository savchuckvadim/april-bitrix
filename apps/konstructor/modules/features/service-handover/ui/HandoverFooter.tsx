'use client';

import { Loader2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { BlockedHint } from '@/modules/shared/ui/BlockedHint/BlockedHint';
import type { HandoverDialogState } from '../model/types';

export interface HandoverFooterProps {
    state: HandoverDialogState;
    blocker: string | null;
    onClose: () => void;
    onReload: () => void;
    onSend: () => void;
    onOpenDeal: (dealId: number) => void;
    onFinish: () => void;
}

/** Кнопки окна по фазе: загрузка, форма, отправка, итог. */
export const HandoverFooter = ({
    state,
    blocker,
    onClose,
    onReload,
    onSend,
    onOpenDeal,
    onFinish,
}: HandoverFooterProps) => {
    if (state.phase === 'done') {
        return (
            <>
                <Button variant="outline" onClick={() => onOpenDeal(state.result.dealId)}>
                    Открыть сервисную сделку
                </Button>
                <Button onClick={onFinish}>Готово</Button>
            </>
        );
    }
    const isSending = state.phase === 'sending';
    return (
        <>
            <Button variant="outline" onClick={onClose} disabled={isSending}>
                Отмена
            </Button>
            {state.phase === 'failed' ? (
                <Button onClick={onReload}>Повторить</Button>
            ) : (
                <BlockedHint reason={blocker}>
                    <Button onClick={onSend} disabled={state.phase !== 'form' || Boolean(blocker)}>
                        {isSending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
                        {isSending ? 'Передаю…' : 'Передать'}
                    </Button>
                </BlockedHint>
            )}
        </>
    );
};
