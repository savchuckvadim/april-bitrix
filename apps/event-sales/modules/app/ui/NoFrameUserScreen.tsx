'use client';

import { AlertTriangle } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';

/** Во фрейме Битрикс24 не отдал текущего пользователя: работать от чужого имени не даём. */
export const NoFrameUserScreen = () => (
    <EmptyState
        layout="screen"
        icon={AlertTriangle}
        tone="warning"
        title="Не удалось определить пользователя"
        description="Битрикс24 не отдал данные пользователя. Обновите страницу."
        actions={
            <Button onClick={() => window.location.reload()}>Обновить</Button>
        }
    />
);
