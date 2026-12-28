'use client';

import { Headset } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import type { ServiceHandover } from '../hooks/use-service-handover';
import { handoverResultTitle } from '../lib/handover-view.util';
import { HandoverDialogLoadable } from './HandoverDialog.loadable';

export interface HandoverActionProps {
    handover: ServiceHandover;
}

/** Под готовым отчётом: кнопка передачи в отдел сервиса, её итог и само окно. */
export const HandoverAction = ({ handover }: HandoverActionProps) => {
    const { reportFile, result } = handover;
    if (!reportFile) return null;

    return (
        <div className="flex flex-col gap-2">
            {result ? <p className="text-xs text-success">{handoverResultTitle(result)}</p> : null}
            <Button variant={result ? 'outline' : 'default'} className="w-full" onClick={handover.open}>
                <Headset aria-hidden className="size-4" />
                {result ? 'Передать ещё раз' : 'Передать в отдел сервиса'}
            </Button>
            {handover.isOpen ? (
                <HandoverDialogLoadable
                    reportFile={reportFile}
                    onClose={handover.close}
                    onDone={handover.onDone}
                    onOpenDeal={handover.openServiceDeal}
                    onFinish={handover.finish}
                />
            ) : null}
        </div>
    );
};
