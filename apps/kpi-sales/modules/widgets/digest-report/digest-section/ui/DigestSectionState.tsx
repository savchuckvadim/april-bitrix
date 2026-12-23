'use client';

import { MicroSpinner } from '@workspace/april-ui/feedback';

interface DigestSectionStateProps {
    /** Раздел ещё считается — со значком загрузки; иначе — «не загрузилось». */
    pending: boolean;
    text: string;
}

/** Вместо содержимого подвкладки, пока её раздел не готов или не загрузился. */
export const DigestSectionState = ({ pending, text }: DigestSectionStateProps) => (
    <div
        className="flex items-center gap-2 py-3 text-sm text-muted-foreground"
        aria-busy={pending || undefined}
    >
        {pending && <MicroSpinner size={14} />}
        <span>{text}</span>
    </div>
);
