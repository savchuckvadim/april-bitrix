import type { FC } from 'react';
import { HintTooltip } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import {
    countContractMonths,
    GIFT_MONTHS_TOOLTIP,
    isGiftMonths,
} from '../lib/contract-months.util';

interface ContractMonthsProps {
    contractStart: string;
    contractEnd: string;
}

/** Срок договора. «Подарочные» месяцы — жёлтым и с подсказкой. */
export const ContractMonths: FC<ContractMonthsProps> = ({
    contractStart,
    contractEnd,
}) => {
    const months = countContractMonths(contractStart, contractEnd);
    if (months === null) return null;

    const isGift = isGiftMonths(months);
    const badge = (
        <span
            // Подсказку должно быть видно и с клавиатуры.
            tabIndex={isGift ? 0 : undefined}
            className={cn(
                'whitespace-nowrap rounded-lg px-1.5 font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                isGift && 'deal-pulse-gold',
            )}
        >
            · {months} мес.
        </span>
    );

    return isGift ? (
        <HintTooltip title={GIFT_MONTHS_TOOLTIP}>{badge}</HintTooltip>
    ) : (
        badge
    );
};
