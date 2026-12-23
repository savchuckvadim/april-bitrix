'use client';
import { cn } from '@workspace/ui/lib/utils';
import { useReportProvisionalNote } from '@/modules/feature/report-flow';

/**
 * «Данные на 09:31 — обновляем…» рядом с периодом: события показаны
 * предварительными цифрами (отчёт по частям), итог считается. Тем же видом,
 * что «Данные на…» дайджеста (мелкий приглушённый текст); итог не удался —
 * «Не удалось обновить, показаны данные на …» тоном предупреждения. Видна
 * всем, пока цифры не окончательные; с итогом исчезает.
 */
export const ReportProvisionalNote = () => {
    const note = useReportProvisionalNote();
    if (!note) return null;
    return (
        <span
            className={cn(
                'text-xs',
                note.tone === 'warning' ? 'text-warning' : 'text-foreground-muted',
            )}
        >
            {note.text}
        </span>
    );
};
