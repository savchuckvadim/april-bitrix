'use client';

import type { ReactNode } from 'react';
import { FlowFrameProvider, type FlowRoute } from '@/modules/shared/lib/routing';
import { useFlowLayout } from '../hooks/use-flow-layout';
import type { UseFlowNavParams } from '../hooks/use-flow-nav';
import { FlowNav } from './FlowNav';

export interface FlowLayoutProps extends UseFlowNavParams {
    children: ReactNode;
    /** Вкладка карточки CRM: компактный степпер (решает каркас фрейма, не стор) */
    compact?: boolean;
    /** Показывать степпер; false: экран внимания, объявление остаётся без шагов */
    showNav?: boolean;
    /** Объявление в липкой плашке шагов: рамка не знает, откуда оно */
    notice?: ReactNode;
    /** Шаги, закрытые по причине поверхности (во фрейме без сделки — «Документ») */
    lockedSteps?: readonly FlowRoute[];
    /** Шаги, к которым не ведёт и «Далее» экрана (экспресс-счёт без сделки, ошибки в составе) */
    nextLockedSteps?: readonly FlowRoute[];
    /** Почему «Далее» закрыто: текст у кнопки */
    nextLockReason?: string | null;
}

/**
 * Рамка шагов сборки: цвет комплекта + степпер над экраном шага. Экран внутри
 * видит закрытые шаги и может занять рамку (FlowFrameProvider).
 */
export const FlowLayout = ({
    children,
    compact = false,
    showNav = true,
    notice,
    lockedSteps,
    nextLockedSteps,
    nextLockReason,
    onStep,
}: FlowLayoutProps) => {
    const flow = useFlowLayout();

    return (
        <FlowFrameProvider
            lockedSteps={lockedSteps}
            nextLockedSteps={nextLockedSteps}
            nextLockReason={nextLockReason}
            hasNav={showNav}
        >
            <div
                data-complect={flow.complectAttr}
                style={flow.complectStyle}
                className="flex flex-1 flex-col"
            >
                {showNav ? <FlowNav compact={compact} notice={notice} onStep={onStep} /> : notice}
                <div className="flex flex-1 flex-col">{children}</div>
            </div>
        </FlowFrameProvider>
    );
};
