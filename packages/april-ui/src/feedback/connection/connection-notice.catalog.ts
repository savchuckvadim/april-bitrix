import { CircleCheck, CloudOff, type LucideIcon } from 'lucide-react';
import type { Tone } from '../../lib/tones';
import type { ConnectionNoticePhase } from './connection.types';

export interface ConnectionNoticeView {
    icon: LucideIcon;
    tone: Tone;
    text: string;
}

export const CONNECTION_NOTICE_VIEW: Record<
    ConnectionNoticePhase,
    ConnectionNoticeView
> = {
    restoring: {
        icon: CloudOff,
        tone: 'muted',
        text: 'Связь с сервером восстанавливается. Подождите немного.',
    },
    restored: {
        icon: CircleCheck,
        tone: 'success',
        text: 'Связь восстановлена. Если данные не загрузились или действие не сохранилось — повторите.',
    },
};
