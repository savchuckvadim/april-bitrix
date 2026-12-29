'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import { WEBHOOK_KEY_TEXT as TEXT } from '../../consts/webhook-key.const';
import { WebhookKeyForm } from './WebhookKeyForm';

interface WebhookKeyBlockProps {
    portalId: number;
    domain: string | null;
    /** Вебхук у портала уже есть. */
    saved: boolean;
    onSaved: () => void;
}

/**
 * Вебхук портала: сохранённый — отметкой с кнопкой «Заменить», иначе поле.
 * Пустое поле у сохранённого вебхука просило бы ввести его второй раз.
 */
export const WebhookKeyBlock = ({
    portalId,
    domain,
    saved,
    onSaved,
}: WebhookKeyBlockProps) => {
    const [replacing, setReplacing] = useState(false);

    const done = () => {
        setReplacing(false);
        onSaved();
    };

    return (
        <div className="flex flex-col gap-3">
            {saved && (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span>{TEXT.alreadySaved}</span>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setReplacing(open => !open)}
                    >
                        {replacing ? TEXT.keep : TEXT.replace}
                    </Button>
                </div>
            )}
            {(!saved || replacing) && (
                <WebhookKeyForm
                    portalId={portalId}
                    domain={domain}
                    replacing={saved}
                    onSaved={done}
                />
            )}
        </div>
    );
};
