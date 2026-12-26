import type { Tone } from '@workspace/april-ui/tones';
import { PERSON_TEXT } from '@/modules/entities/portal/people/consts/people.const';

export interface EmailMark {
    label: string;
    tone: Tone;
}

/**
 * Подтверждена ли почта человека. Почты нет или сервер о ней не сказал —
 * `null`: это ещё не «не подтверждена».
 */
export const emailMark = ({
    email,
    emailVerified,
}: {
    email: string | null;
    emailVerified?: boolean;
}): EmailMark | null => {
    if (!email || emailVerified === undefined) return null;
    return emailVerified
        ? { label: PERSON_TEXT.emailVerified, tone: 'success' }
        : { label: PERSON_TEXT.emailNotVerified, tone: 'warning' };
};
