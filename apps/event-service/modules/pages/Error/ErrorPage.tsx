import { FC } from 'react';
import { AlertTriangle } from 'lucide-react';
import { BootPreloaderGate, EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';

/** Приложение сломалось на ходу. Подробности — в консоли, не на экране. */
export const ErrorPage: FC = () => (
    <>
        {/* Сломаться можно и на старте: ошибка не должна остаться под заставкой. */}
        <BootPreloaderGate />
        <EmptyState
            layout="screen"
            icon={AlertTriangle}
            tone="destructive"
            title="Что-то пошло не так"
            description="Обновите страницу. Если ошибка повторится, обратитесь в поддержку."
            actions={
                <Button onClick={() => window.location.reload()}>
                    Обновить страницу
                </Button>
            }
        />
    </>
);
