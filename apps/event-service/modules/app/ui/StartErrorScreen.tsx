'use client';

import { FC } from 'react';
import { AlertTriangle } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { APP_ERROR_TEXT } from '../consts/app-error-text';
import { APP_ERROR } from '../types/app/app-type';

/** Приложение не запустилось: что случилось и что с этим делать. */
export const StartErrorScreen: FC<{ error: APP_ERROR }> = ({ error }) => (
    <EmptyState
        layout="screen"
        icon={AlertTriangle}
        tone="warning"
        title={APP_ERROR_TEXT[error].title}
        description={APP_ERROR_TEXT[error].description}
        actions={
            <Button onClick={() => window.location.reload()}>Повторить</Button>
        }
    />
);
