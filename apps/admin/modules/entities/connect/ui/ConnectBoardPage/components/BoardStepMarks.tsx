'use client';

import { TONE_BG } from '@workspace/april-ui/tones';
import { cn } from '@workspace/ui/lib/utils';
import { BOARD_TEXT as TEXT } from '../../../consts/connect.const';
import { stepMarks } from '../../../lib/view/board.view';
import type { ConnectionBoardPortal } from '../../../model';

/**
 * «Готово N из M» по обязательным шагам и отметки всех шагов, вместе с
 * необязательным; что за шаг — подсказкой по наведению.
 */
export const BoardStepMarks = ({
    portal,
}: {
    portal: ConnectionBoardPortal;
}) => (
    <div className="flex flex-col gap-1">
        <span className="text-xs whitespace-nowrap">
            {TEXT.progress(portal.doneCount, portal.totalCount)}
        </span>
        <ul className="flex gap-1">
            {stepMarks(portal.steps).map(mark => (
                <li
                    key={mark.code}
                    title={mark.hint}
                    className={cn('size-2.5 rounded-full', TONE_BG[mark.tone])}
                >
                    <span className="sr-only">{mark.hint}</span>
                </li>
            ))}
        </ul>
    </div>
);
