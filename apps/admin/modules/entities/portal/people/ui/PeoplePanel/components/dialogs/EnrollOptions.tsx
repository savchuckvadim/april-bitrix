'use client';

import { SelectField } from '@workspace/april-ui/fields';
import {
    ENROLL_LETTER_HINT,
    ENROLL_LETTER_TITLE,
    ENROLL_LETTERS,
    ENROLL_TEXT as TEXT,
} from '../../../../consts/enroll.const';
import type { EnrollFormState } from '../../../../lib/hooks/use-enroll-form';
import { enrollRoleOptions } from '../../../../lib/view/person-actions.view';

const ROLE_OPTIONS = enrollRoleOptions();
const LETTER_OPTIONS = ENROLL_LETTERS.map(letter => ({
    value: letter,
    label: ENROLL_LETTER_TITLE[letter],
}));

/** Роль и письмо: в пачке они одни на всех. */
export const EnrollOptions = ({ form }: { form: EnrollFormState }) => (
    <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-4">
            <SelectField
                id="people-enroll-role"
                label={TEXT.role}
                options={ROLE_OPTIONS}
                value={form.role}
                onChange={form.setRole}
                disabled={form.isBusy}
            />
            <SelectField
                id="people-enroll-letter"
                label={TEXT.letter}
                options={LETTER_OPTIONS}
                value={form.letter}
                onChange={form.setLetter}
                disabled={form.isBusy}
            />
        </div>
        <p className="text-xs text-muted-foreground">
            {ENROLL_LETTER_HINT[form.letter]}
        </p>
    </div>
);
