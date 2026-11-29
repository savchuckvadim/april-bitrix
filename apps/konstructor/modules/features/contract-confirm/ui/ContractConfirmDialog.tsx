'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import type { ContractConfirmController } from '../hooks/use-contract-confirm';
import { ContractConfirmFields } from './ContractConfirmFields';
import { ContractConfirmSection } from './ContractConfirmSection';

export interface ContractConfirmDialogProps {
    confirm: ContractConfirmController;
}

/**
 * Окно перед формированием договора: срок, сумма и НДС, как они уйдут в
 * документ, и поля для правки в последний момент. «ОК, делаем» отправляет
 * запрос, «Отмена» оставляет менеджера на экране договора.
 */
export const ContractConfirmDialog = ({ confirm }: ContractConfirmDialogProps) => (
    <GlassDialog
        open={confirm.isOpen}
        onOpenChange={next => (next ? undefined : confirm.cancel())}
        size="sm"
        intensity="soft"
        cardClassName="max-h-[85vh] gap-4"
        showCloseButton={false}
    >
        <DialogHeader>
            <DialogTitle>Проверьте договор</DialogTitle>
            <DialogDescription>Срок и сумма, которые уйдут в договор.</DialogDescription>
        </DialogHeader>
        {confirm.view ? (
            <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
                {confirm.view.fields ? <ContractConfirmFields fields={confirm.view.fields} confirm={confirm} /> : null}
                {confirm.view.sections.map(section => (
                    <ContractConfirmSection key={section.key} section={section} />
                ))}
            </div>
        ) : null}
        <DialogFooter>
            <Button type="button" variant="ghost" onClick={confirm.cancel}>
                Отмена
            </Button>
            <Button type="button" disabled={!confirm.view?.canConfirm} onClick={confirm.confirm}>
                ОК, делаем
            </Button>
        </DialogFooter>
    </GlassDialog>
);
