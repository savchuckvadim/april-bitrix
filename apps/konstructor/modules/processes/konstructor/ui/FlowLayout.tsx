'use client';

import type { ReactNode } from 'react';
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
}

/** Рамка шагов сборки: цвет комплекта + степпер над экраном шага. */
export const FlowLayout = ({
    children,
    compact = false,
    showNav = true,
    notice,
    lockedSteps,
    onStep,
}: FlowLayoutProps) => {
    const flow = useFlowLayout();

    return (
        <div
            data-complect={flow.complectAttr}
            style={flow.complectStyle}
            className="flex flex-1 flex-col"
        >
            {showNav ? (
                <FlowNav compact={compact} notice={notice} lockedSteps={lockedSteps} onStep={onStep} />
            ) : notice}
            <div className="flex flex-1 flex-col">{children}</div>
        </div>
    );
};
