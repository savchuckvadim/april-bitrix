'use client';

import { X } from 'lucide-react';
import { ToneBadge } from '@workspace/april-ui';
import type { PlanNormEmployeeOption } from '../../lib/plan-norm-recipients.util';
import { PLANS_BY_DAY_TEXT } from '../../lib/plans-by-day.texts';

const T = PLANS_BY_DAY_TEXT.add;

interface PlanNormSelectedEmployeesProps {
    /** Выбранные сотрудники: Bitrix id строкой и имя. */
    items: readonly PlanNormEmployeeOption[];
    onRemove: (userId: string) => void;
}

/**
 * Кому задаётся новая норма — чипы с именами, у каждого крестик «убрать».
 * Длинный выбор прокручивается, а не растягивает форму. Никого не выбрали —
 * ничего не рисуем (подпись «Никто не выбран» — на кнопке списка).
 */
export const PlanNormSelectedEmployees = ({
    items,
    onRemove,
}: PlanNormSelectedEmployeesProps) =>
    items.length === 0 ? null : (
        <ul
            aria-label={T.selected}
            className="flex max-h-28 flex-wrap gap-1 overflow-auto"
        >
            {items.map(item => (
                <li key={item.value}>
                    <ToneBadge
                        tone="primary"
                        variant="soft"
                        className="gap-0.5 pr-0.5"
                    >
                        {item.label}
                        <button
                            type="button"
                            aria-label={T.removeEmployee(item.label)}
                            title={T.removeEmployee(item.label)}
                            onClick={() => onRemove(item.value)}
                            className="inline-flex size-4 cursor-pointer items-center justify-center rounded-sm hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <X aria-hidden className="size-3" />
                        </button>
                    </ToneBadge>
                </li>
            ))}
        </ul>
    );
