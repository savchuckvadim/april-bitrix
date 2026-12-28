'use client';

import { useState } from 'react';
import { AButton, SectionCard } from '@workspace/april-ui';
import { PASSWORD_TEXT as TEXT } from '../../lib/cabinet-texts';
import { ChangePasswordForm } from './ChangePasswordForm';

type Mode = 'idle' | 'form' | 'changed';

/** Пароль для входа с сайта: форма открывается по кнопке. */
export const ChangePasswordBlock = () => {
    const [mode, setMode] = useState<Mode>('idle');

    return (
        <SectionCard title={TEXT.blockTitle} description={TEXT.blockDescription}>
            {mode === 'form' ? (
                <ChangePasswordForm
                    onChanged={() => setMode('changed')}
                    onCancel={() => setMode('idle')}
                />
            ) : (
                <div className="flex flex-col items-start gap-3">
                    {mode === 'changed' && <p className="text-sm">{TEXT.changed}</p>}
                    <AButton
                        title={TEXT.change}
                        size="small"
                        color="grey"
                        clickHendler={() => setMode('form')}
                    />
                </div>
            )}
        </SectionCard>
    );
};
