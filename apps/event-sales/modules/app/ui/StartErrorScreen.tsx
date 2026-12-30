'use client';

import { FC } from 'react';
import { AlertTriangle } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { START_ERROR_TEXT } from '../consts/start-error-text';
import type { StartError } from '../consts/init-errors';

/** Приложение не запустилось: что случилось и что с этим делать. */
export const StartErrorScreen: FC<{ error: StartError }> = ({ error }) => (
    <EmptyState
        layout="screen"
        icon={AlertTriangle}
        tone="warning"
        title={START_ERROR_TEXT[error].title}
        description={START_ERROR_TEXT[error].description}
        actions={
            <Button onClick={() => window.location.reload()}>Повторить</Button>
        }
    />
);
