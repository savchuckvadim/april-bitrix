'use client';

import { CircleCheck } from 'lucide-react';
import type { HandoverResult } from '@/modules/entities/service-handover';
import { handoverResultTitle } from '../lib/handover-view.util';

export interface HandoverDoneProps {
    result: HandoverResult;
    managerName: string;
}

/** Итог передачи: номер сервисной сделки и то, что нужно доделать руками. */
export const HandoverDone = ({ result, managerName }: HandoverDoneProps) => (
    <div className="flex flex-col gap-3">
        <div role="status" className="flex items-start gap-2 text-sm">
            <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
            <div>
                <p className="font-medium">{handoverResultTitle(result)}</p>
                {managerName ? <p className="text-muted-foreground">Менеджер ОС: {managerName}</p> : null}
            </div>
        </div>
        {result.warnings.length ? (
            <div className="rounded-md bg-warning/10 px-3 py-2 text-xs">
                <p className="font-medium text-warning">Проверьте вручную:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-foreground">
                    {result.warnings.map(warning => (
                        <li key={warning} className="break-words">
                            {warning}
                        </li>
                    ))}
                </ul>
            </div>
        ) : null}
    </div>
);
