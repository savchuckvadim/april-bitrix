'use client';

import { useState } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import type { StartConnectionResult } from '../../../model';
import { StartConnectionForm } from '../../StartConnectionForm/StartConnectionForm';
import { StartResult } from '../../StartResult/StartResult';

interface NewConnectionProps {
    /** Организация, с которой пришли: уже выбрана; нет — `null`. */
    clientId: number | null;
}

/** Форма нового подключения, а после отправки — её итог на том же месте. */
export const NewConnection = ({ clientId }: NewConnectionProps) => {
    const [result, setResult] = useState<StartConnectionResult | null>(null);

    return (
        <SectionCard>
            {result ? (
                <StartResult
                    result={result}
                    onAnother={() => setResult(null)}
                />
            ) : (
                <StartConnectionForm
                    clientId={clientId}
                    portal={null}
                    onStarted={setResult}
                />
            )}
        </SectionCard>
    );
};
