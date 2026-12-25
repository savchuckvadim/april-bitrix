'use client';

import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { CONNECTION_ERROR_TEXT } from '../../../consts/connection-errors.const';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';
import type { ConnectionFlowState } from '../../../lib/view/connection-flow.view';

interface WizardLoadStateProps {
    state: ConnectionFlowState;
    error: unknown;
}

/** Загрузка сводки шагов: ждём, портал не найден или сбой — и что с этим делать. */
export const WizardLoadState = ({ state, error }: WizardLoadStateProps) => {
    if (state === 'ready') return null;
    if (state === 'loading') {
        return <p className="text-sm text-muted-foreground">{TEXT.loading}</p>;
    }

    const notFound = state === 'not_found';
    return (
        <div className="text-sm">
            <p className="text-destructive">
                {notFound
                    ? TEXT.notFound
                    : `${TEXT.failed}: ${russianApiErrorText(error, CONNECTION_ERROR_TEXT)}`}
            </p>
            <p className="text-muted-foreground">
                {notFound ? TEXT.notFoundHint : TEXT.failedHint}
            </p>
        </div>
    );
};
