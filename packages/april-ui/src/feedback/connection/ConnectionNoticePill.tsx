'use client';

import { cn } from '@workspace/ui/lib/utils';
import { TONE_SOFT } from '../../lib/tones';
import { CONNECTION_NOTICE_VIEW } from './connection-notice.catalog';
import type { ConnectionNoticePhase } from './connection.types';

export interface ConnectionNoticePillProps {
    phase: ConnectionNoticePhase;
}

/**
 * Плашка связи сверху по центру — над диалогами (z-50) и прелоадерами (100).
 *
 * Клики проходят сквозь неё: она ничего не перекрывает и не считается
 * нажатием мимо открытого диалога. Подложка `bg-background` нужна тонам с
 * прозрачной заливкой — без неё текст страницы просвечивал бы сквозь плашку.
 */
export const ConnectionNoticePill = ({ phase }: ConnectionNoticePillProps) => {
    const { icon: Icon, tone, text } = CONNECTION_NOTICE_VIEW[phase];

    return (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-[110] flex justify-center px-3">
            <div
                role="status"
                aria-live="polite"
                className="overflow-hidden rounded-3xl border border-border bg-background shadow-md"
            >
                <div
                    className={cn(
                        'flex items-center gap-2 px-4 py-2 text-sm',
                        TONE_SOFT[tone],
                    )}
                >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span>{text}</span>
                </div>
            </div>
        </div>
    );
};
