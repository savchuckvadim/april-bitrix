'use client';

import { Spinner } from '@workspace/april-ui/feedback';

/** Почему блоку нечего показать: данные грузятся или не загрузились. */
export type SourceStatusNoteStatus = 'pending' | 'failed';

interface SourceStatusNoteProps {
    status: SourceStatusNoteStatus;
    /** «Загружаем статистику звонков…». */
    pendingText: string;
    /** «Статистика звонков не загрузилась — нажмите «Повторить» над отчётом.». */
    failedText: string;
    /**
     * Подсказка под текстом загрузки, когда ожидание затянулось («ещё
     * считается — можно сузить период»). Нет — только текст загрузки.
     */
    pendingHint?: readonly string[];
}

/**
 * Место блока отчёта, пока его данных нет: грузятся — спиннер и текст (и
 * подсказка, если ожидание затянулось), не загрузились — только текст, без
 * анимации (спиннер обещал бы, что вот-вот загрузится, а упавший запрос сам
 * не повторяется).
 */
export const SourceStatusNote = ({
    status,
    pendingText,
    failedText,
    pendingHint,
}: SourceStatusNoteProps) =>
    status === 'pending' ? (
        <div className="flex flex-col items-center gap-3 py-10 text-muted-foreground">
            <Spinner />
            <p className="text-sm">{pendingText}</p>
            {pendingHint?.map(line => (
                <p key={line} className="text-xs">
                    {line}
                </p>
            ))}
        </div>
    ) : (
        <p className="py-4 text-sm text-muted-foreground">{failedText}</p>
    );
