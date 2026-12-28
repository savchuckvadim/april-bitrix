'use client';

import { Spinner } from '@workspace/april-ui/feedback';
import type { HandoverResult } from '@/modules/entities/service-handover';
import { BlockerNote } from '@/modules/shared/ui/BlockerNote/BlockerNote';
import { PlainDialog } from '@/modules/shared/ui/PlainDialog/PlainDialog';
import { useHandoverDialog } from '../hooks/use-handover-dialog';
import { HandoverDone } from './HandoverDone';
import { HandoverFooter } from './HandoverFooter';
import { HandoverForm } from './HandoverForm';

export interface HandoverDialogProps {
    /** Файл готового отчёта: он уйдёт в сервисную сделку */
    reportFile: string;
    onClose: () => void;
    onDone: (result: HandoverResult) => void;
    onOpenDeal: (dealId: number) => void;
    onFinish: () => void;
}

/**
 * Окно «Передать в отдел сервиса»: сервисная сделка создаётся без заявки RPA.
 * Пока идёт отправка, окно не закрывается: итог нужно увидеть.
 */
export const HandoverDialog = ({ reportFile, onClose, onDone, onOpenDeal, onFinish }: HandoverDialogProps) => {
    const { state, blocker, rpaWarning, change, reload, send } = useHandoverDialog(reportFile, onDone);
    const isSending = state.phase === 'sending';

    return (
        <PlainDialog
            open
            onOpenChange={next => (next || isSending ? undefined : onClose())}
            title="Передать в отдел сервиса"
            description={
                state.phase === 'done'
                    ? 'Передача закончена.'
                    : 'Сервисная сделка получит товары, документы и состав комплекта.'
            }
            footer={
                <HandoverFooter
                    state={state}
                    blocker={blocker}
                    onClose={onClose}
                    onReload={reload}
                    onSend={send}
                    onOpenDeal={onOpenDeal}
                    onFinish={onFinish}
                />
            }
        >
            {state.phase === 'loading' ? (
                <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                    <Spinner size="sm" />
                    Читаю данные сделки…
                </div>
            ) : null}
            {state.phase === 'form' || state.phase === 'sending' ? (
                <HandoverForm
                    prepared={state.prepared}
                    form={state.form}
                    disabled={isSending}
                    rpaWarning={rpaWarning}
                    onChange={change}
                />
            ) : null}
            {isSending ? (
                <p role="status" className="text-xs text-muted-foreground">
                    Переношу товары, файлы и состав. Дождитесь ответа, не закрывая страницу.
                </p>
            ) : null}
            <BlockerNote reason={blocker} />
            {state.phase === 'done' ? <HandoverDone result={state.result} managerName={state.managerName} /> : null}
            {(state.phase === 'failed' || state.phase === 'form') && state.error ? (
                <p role="alert" className="text-sm text-destructive">
                    {state.error}
                </p>
            ) : null}
        </PlainDialog>
    );
};
