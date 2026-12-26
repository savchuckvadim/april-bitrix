import type { ReactNode } from 'react';
import { ScrollContentWrapper } from '@/modules/shared/ui';

/** Рамка страницы: всё место под шапкой, прокручивается только содержимое. */
export const ContentFrame = ({ children }: { children: ReactNode }) => (
    <main className="h-full min-h-0 px-3 pb-3">
        <div className="h-full min-h-0 overflow-hidden rounded-xl bg-background">
            <ScrollContentWrapper>{children}</ScrollContentWrapper>
        </div>
    </main>
);
