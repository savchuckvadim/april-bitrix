import { FC } from 'react';
import { Label } from '@workspace/ui/components/label';
import { Textarea } from '@workspace/ui/components/textarea';
import { useComment } from '../lib/use-comment';

const FIELD_ID = 'report-comment';
const ERROR_ID = `${FIELD_ID}-error`;

/** Комментарий — главное поле отчёта: занимает всё место, что осталось. */
export const Comment: FC = () => {
    const { text, error, changeText, saveDraft } = useComment();

    return (
        <div className="flex grow flex-col gap-1.5">
            <Label htmlFor={FIELD_ID}>Опишите кратко, что было</Label>
            {/* Высоту в 8 строк держит min-h: новые браузеры подгоняют поле
                под текст и на rows не смотрят. */}
            <Textarea
                id={FIELD_ID}
                rows={8}
                value={text}
                onChange={event => changeText(event.target.value)}
                onBlur={saveDraft}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? ERROR_ID : undefined}
                className="min-h-53 grow resize-y md:min-h-45"
            />
            {error && (
                <p id={ERROR_ID} className="text-xs text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
};
