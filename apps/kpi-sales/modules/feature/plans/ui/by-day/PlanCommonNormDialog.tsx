'use client';

import { GlassDialog } from '@workspace/april-ui';
import { usePlanCommonNorm } from '../../hooks/use-plan-common-norm';
import type { PlanCommonNormInitial } from '../../lib/plan-common-norm-form.util';
import { PlanCommonNormForm } from './PlanCommonNormForm';
import { PlanCommonNormPreview } from './PlanCommonNormPreview';

interface PlanCommonNormDialogProps {
    code: string;
    indicatorName: string;
    /** Сегодня портала — «действует с» по умолчанию: 1-е число месяца. */
    today: string;
    /** Значение и срок по умолчанию (подсказка «у всех одинаковая норма»). */
    initial?: PlanCommonNormInitial;
    employeeName: (userId: number | null) => string;
    /** Применили — перечитать список норм. */
    onApplied: () => Promise<void>;
    onClose: () => void;
}

/**
 * Окно «Одна норма для всех» по показателю: форма, предпросмотр (кого
 * заменит — с исключениями, у кого останется своя — с удалением будущих,
 * кто получит план) и применение одной ручкой. Своя правка: ошибка и
 * «занято» — только у окна. Принято — окно закрывается, список норм и
 * календарь перечитываются. Монтируется на каждое открытие — черновик
 * всегда с 1-го числа месяца, без прежней ошибки.
 */
export const PlanCommonNormDialog = ({
    code,
    indicatorName,
    today,
    initial,
    employeeName,
    onApplied,
    onClose,
}: PlanCommonNormDialogProps) => {
    const form = usePlanCommonNorm({ code, today, initial, onApplied });

    const submit = async () => {
        if (await form.submit()) onClose();
    };

    return (
        <GlassDialog
            open
            onOpenChange={open => !open && onClose()}
            size="sm"
        >
            <PlanCommonNormForm
                indicatorName={indicatorName}
                draft={form.draft}
                onPatch={form.patch}
                preview={
                    <PlanCommonNormPreview
                        status={form.previewStatus}
                        preview={form.preview}
                        error={form.previewError}
                        keep={form.keep}
                        remove={form.remove}
                        employeeName={employeeName}
                        onToggleKeep={form.toggleKeep}
                        onToggleRemove={form.toggleRemove}
                        onRetry={form.retryPreview}
                    />
                }
                dateError={form.dateError}
                error={form.error}
                busy={form.busy}
                onSubmit={() => void submit()}
                onCancel={onClose}
            />
        </GlassDialog>
    );
};
