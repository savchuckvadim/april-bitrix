import type { ReactNode } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { MAIL_DEFAULT_PORT, MAIL_FORM_TEXT as TEXT } from '../consts/mail-settings.const';
import type { MailFormState } from '../lib/hooks/use-mail-form';
import type { MailPasswordRule } from '../model';
import { MailField } from './MailField';

const PASSWORD_PLACEHOLDER: Readonly<Record<MailPasswordRule, string>> = {
    keep: TEXT.passwordKeep,
    again: TEXT.passwordAgain,
    needed: TEXT.passwordNeeded,
};

/** Форма отправки с одной кнопкой «Сохранить»; `extra` — действия рядом. */
export const MailFormCard = ({ state, extra }: { state: MailFormState; extra?: ReactNode }) => {
    const { form, errors, setField, passwordRule, passwordMissing } = state;
    return (
        <SectionCard title={TEXT.title} description={TEXT.description}>
            <form
                className="max-w-xl space-y-3"
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    if (!passwordMissing) state.submit();
                }}
            >
                <MailField
                    id="mail-host"
                    label={TEXT.host}
                    hint={TEXT.hostHint}
                    value={form.host}
                    error={errors.host}
                    autoComplete="off"
                    onChange={(value) => setField('host', value)}
                />
                <MailField
                    id="mail-port"
                    label={TEXT.port}
                    value={form.port}
                    error={errors.port}
                    placeholder={String(MAIL_DEFAULT_PORT)}
                    inputMode="numeric"
                    autoComplete="off"
                    onChange={(value) => setField('port', value)}
                />
                <MailField
                    id="mail-login"
                    label={TEXT.login}
                    type="email"
                    value={form.login}
                    error={errors.login}
                    autoComplete="off"
                    onChange={(value) => setField('login', value)}
                />
                <MailField
                    id="mail-password"
                    label={TEXT.password}
                    type="password"
                    value={form.password}
                    hint={
                        passwordRule === 'again' && passwordMissing
                            ? `${TEXT.passwordAgain}. ${TEXT.passwordHint}`
                            : TEXT.passwordHint
                    }
                    placeholder={PASSWORD_PLACEHOLDER[passwordRule]}
                    autoComplete="new-password"
                    onChange={(value) => setField('password', value)}
                />
                <MailField
                    id="mail-from"
                    label={TEXT.from}
                    type="email"
                    value={form.from}
                    error={errors.from}
                    placeholder={TEXT.fromPlaceholder}
                    autoComplete="off"
                    onChange={(value) => setField('from', value)}
                />
                {state.serverError && (
                    <p className="text-sm text-destructive">{state.serverError}</p>
                )}
                <div className="flex flex-wrap gap-2">
                    <Button type="submit" size="sm" disabled={passwordMissing || state.saving}>
                        {state.saving ? TEXT.saving : TEXT.save}
                    </Button>
                    {extra}
                </div>
            </form>
        </SectionCard>
    );
};
