'use client';

import { AButton, AInput } from '@workspace/april-ui';
import { PASSWORD_TEXT as TEXT } from '../../lib/cabinet-texts';
import type { NewPassword, NewPasswordField } from '../../lib/use-new-password';
import { CopyField } from '../blocks/CopyField';

interface NewPasswordFieldsProps {
    label: string;
    value: NewPassword;
    /** Человек вернулся к полю — убрать прошлую ошибку сервера. */
    onFocus: () => void;
}

/**
 * Новый пароль с повтором. «Сгенерировать» заполняет оба поля и показывает
 * пароль открыто: его нужно сохранить, повторно он не покажется.
 */
export const NewPasswordFields = ({ label, value, onFocus }: NewPasswordFieldsProps) => (
    <>
        <AInput<NewPasswordField>
            label={label}
            type="password"
            autoComplete="new-password"
            errorMessage={value.passwordError}
            nameForHandler="password"
            value={value.password}
            handleChange={value.change}
            handleOnFocus={onFocus}
        />
        <AInput<NewPasswordField>
            label={TEXT.repeat}
            type="password"
            autoComplete="new-password"
            errorMessage={value.repeatError}
            nameForHandler="repeat"
            value={value.repeat}
            handleChange={value.change}
            handleOnFocus={onFocus}
        />
        {value.generated && (
            <CopyField key={value.password} label={TEXT.generated} value={value.password} />
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{TEXT.rules}</p>
            <AButton title={TEXT.generate} size="small" color="grey" clickHendler={value.generate} />
        </div>
    </>
);
