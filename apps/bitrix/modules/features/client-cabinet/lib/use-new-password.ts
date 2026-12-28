'use client';

import { useState } from 'react';
import {
    checkNewPassword,
    EMPTY_PASSWORD,
    type NewPasswordDraft,
} from './new-password';
import { generatePassword } from './password-generator';

export type NewPasswordField = 'password' | 'repeat';

/** Новый пароль с повтором: ввод руками или готовый случайный. */
export function useNewPassword() {
    const [draft, setDraft] = useState<NewPasswordDraft>(EMPTY_PASSWORD);

    return {
        ...draft,
        ...checkNewPassword(draft),
        change: (field: NewPasswordField, value: string) =>
            setDraft((prev) => ({ ...prev, [field]: value, generated: false })),
        generate: () => {
            const password = generatePassword();
            setDraft({ password, repeat: password, generated: true });
        },
    };
}

export type NewPassword = ReturnType<typeof useNewPassword>;
