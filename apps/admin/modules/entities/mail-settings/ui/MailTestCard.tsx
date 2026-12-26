'use client';

import { useState } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { MAIL_TEST_TEXT as TEXT } from '../consts/mail-settings.const';
import { useMailTest } from '../lib/hooks/use-mail-settings';
import { isEmail } from '../lib/view/mail-form';
import { MailTestOutcome } from './MailTestOutcome';

interface MailTestCardProps {
    configured: boolean;
    dirty: boolean;
}

/** Тестовое письмо: отправить можно только сохранённые настройки. */
export const MailTestCard = ({ configured, dirty }: MailTestCardProps) => {
    const [email, setEmail] = useState('');
    const test = useMailTest();
    const blocked = dirty ? TEXT.unsaved : configured ? null : TEXT.notConfigured;

    return (
        <SectionCard title={TEXT.title} description={TEXT.description}>
            <div className="flex flex-wrap items-center gap-2">
                <Input
                    type="email"
                    value={email}
                    placeholder={TEXT.placeholder}
                    autoComplete="off"
                    className="max-w-xs"
                    onChange={(event) => setEmail(event.target.value)}
                />
                <Button
                    size="sm"
                    disabled={blocked !== null || !isEmail(email) || test.isPending}
                    onClick={() => test.mutate(email.trim())}
                >
                    {test.isPending ? TEXT.sending : TEXT.send}
                </Button>
            </div>
            {blocked && <p className="mt-2 text-xs text-muted-foreground">{blocked}</p>}
            {test.data && <MailTestOutcome result={test.data} />}
        </SectionCard>
    );
};
