'use client';

import { X } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { Input } from '@workspace/ui/components/input';
import { ENROLL_TEXT as TEXT } from '../../../../consts/enroll.const';
import type { EnrollDraft } from '../../../../model';

interface EnrollBatchRowProps {
    draft: EnrollDraft;
    /** Почему человека нельзя завести; null — всё в порядке. */
    problem: string | null;
    disabled: boolean;
    onEmail: (email: string) => void;
    onRemove: () => void;
}

/** Человек в пачке: имя, почта (её можно поправить) и «убрать». */
export const EnrollBatchRow = ({
    draft,
    problem,
    disabled,
    onEmail,
    onRemove,
}: EnrollBatchRowProps) => (
    <li className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm">
                {draft.name}
            </span>
            <Input
                className="h-8 w-64 max-w-[50%]"
                value={draft.email}
                placeholder={TEXT.email}
                aria-label={TEXT.emailOf(draft.name)}
                aria-invalid={problem !== null}
                disabled={disabled}
                onChange={event => onEmail(event.target.value)}
            />
            <IconAction
                icon={X}
                label={TEXT.remove(draft.name)}
                disabled={disabled}
                onClick={onRemove}
            />
        </div>
        {problem && <p className="text-xs text-destructive">{problem}</p>}
    </li>
);
