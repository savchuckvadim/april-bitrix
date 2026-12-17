'use client';

import { GlassDialog } from '@workspace/april-ui';
import { usePlanCommonNorm } from '../../hooks/use-plan-common-norm';
import type { PlanCommonNormRequest } from '../../model/plans-by-day.types';
import { PlanCommonNormForm } from './PlanCommonNormForm';
import { PlanCommonNormPreview } from './PlanCommonNormPreview';

interface PlanCommonNormDialogProps {
    code: string;
    indicatorName: string;
    /** Сегодня портала — «действует с» по умолчанию: 1-е число месяца. */
    today: string;
    employeeName: (userId: number | null) => string;
    busy: boolean;
    /** Ошибка правки норм от сервера (403, 409 — по-русски). */
    serverError: string | null;
    onApply: (request: PlanCommonNormRequest) => Promise<boolean>;
    onClose: () => void;
}

/**
 * Окно «Одна норма для всех» по показателю: форма, предпросмотр «кого
 * заменит» с исключениями и применение одной ручкой. Принято — окно
 * закрывается, список норм и календарь перечитываются. Монтируется на
 * каждое открытие — черновик всегда с 1-го числа месяца.
 */
export const PlanCommonNormDialog = ({
    code,
    indicatorName,
    today,
    employeeName,
    busy,
    serverError,
    onApply,
    onClose,
}: PlanCommonNormDialogProps) => {
    const form = usePlanCommonNorm({ code, today, onApply });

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
                        keep={form.keep}
                        employeeName={employeeName}
                        onToggle={form.toggle}
                        onRetry={form.retryPreview}
                    />
                }
                error={form.error ?? serverError}
                busy={busy}
                onSubmit={() => void submit()}
                onCancel={onClose}
            />
        </GlassDialog>
    );
};
