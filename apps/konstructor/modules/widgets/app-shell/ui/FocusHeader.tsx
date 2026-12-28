'use client';

import { House } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { useBuildErrorGate } from '@/modules/features/build-errors';
import { FlowFocusNav } from '@/modules/features/flow-summary';
import { FlowFrameProvider } from '@/modules/shared/lib/routing';
import { useAppShell } from '../hooks/use-app-shell';
import { FrameExpandAction } from './FrameExpandAction';

/**
 * Вместо шапки на экране внимания (выбор комплекта на узком экране): одна
 * тонкая полоса с выходом — «К сделке», «Назад» и «Далее». Клиент, статус и
 * служебные разделы возвращаются вместе с полной шапкой на других шагах.
 * «Развернуть на весь экран» остаётся и здесь: полоса бывает только во
 * вкладке карточки. Полоса стоит вне рамки шагов, поэтому замок «не
 * пропускать» для «Далее» берёт сама.
 */
export const FocusHeader = () => {
    const shell = useAppShell();
    const gate = useBuildErrorGate();

    return (
        <header className="z-20 flex shrink-0 items-center gap-1 border-b bg-background px-2 py-0.5">
            <IconAction
                icon={House}
                label="К сделке"
                hint="Варианты КП или документы сделки"
                onClick={shell.toHome}
                size="sm"
                side="bottom"
                align="start"
            />
            <FrameExpandAction
                isAvailable={shell.frameExpand.isAvailable}
                isBusy={shell.frameExpand.isBusy}
                onExpand={shell.frameExpand.run}
                align="start"
            />
            <FlowFrameProvider nextLockedSteps={gate.lockedSteps} nextLockReason={gate.reason}>
                <FlowFocusNav />
            </FlowFrameProvider>
        </header>
    );
};
