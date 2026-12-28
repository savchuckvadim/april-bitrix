import { passwordProblem } from './cabinet-texts';

export interface NewPasswordDraft {
    password: string;
    repeat: string;
    /** Пароль сгенерирован и не правлен — показать его, чтобы сохранить. */
    generated: boolean;
}

export const EMPTY_PASSWORD: NewPasswordDraft = {
    password: '',
    repeat: '',
    generated: false,
};

export interface NewPasswordCheck {
    passwordError: string | null;
    repeatError: string | null;
    /** Можно сохранять. */
    ready: boolean;
}

/** Ошибки — только у начатых полей: пустую форму красным не красим. */
export function checkNewPassword({ password, repeat }: NewPasswordDraft): NewPasswordCheck {
    const problem = passwordProblem(password);
    return {
        passwordError: password ? problem : null,
        repeatError: repeat && repeat !== password ? 'Пароли не совпадают' : null,
        ready: !problem && repeat === password,
    };
}
