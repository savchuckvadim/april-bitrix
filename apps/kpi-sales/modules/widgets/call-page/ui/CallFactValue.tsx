'use client';

import { cn } from '@workspace/ui/lib/utils';
import {
    CALL_PAGE_TEXT_CLASS,
    factLinesOf,
    type CallPageFactDto,
} from '@/modules/entities/call-page';

interface CallFactValueProps {
    fact: CallPageFactDto;
}

/**
 * Значение строки итогов. У чек-листов «Хвост» и «5К» сервер присылает
 * строки, у каждой свой тон: выполненные пункты не краснеют из-за одного
 * невыполненного. Строк нет (другие показатели, старый сервер, текст не
 * распознан) — значение целиком одним цветом строки, как раньше.
 */
export const CallFactValue = ({ fact }: CallFactValueProps) => {
    const lines = factLinesOf(fact);

    if (lines.length === 0) {
        return (
            // Чек-листы приходят несколькими строками — переносы сохраняем.
            <span className={cn('whitespace-pre-line', CALL_PAGE_TEXT_CLASS[fact.tone])}>
                {fact.value}
            </span>
        );
    }

    return (
        <div>
            {lines.map((line, index) => (
                <div
                    key={`${index}:${line.text}`}
                    className={cn('whitespace-pre-line', CALL_PAGE_TEXT_CLASS[line.tone])}
                >
                    {line.text}
                </div>
            ))}
        </div>
    );
};
