import { useEffect, useState } from 'react';
import type { EventErrors } from '@/modules/processes/event/lib/event-errors';
import { EV_DEAL_PROP } from '../../type/event-deal-type';
import { getContractWarning } from '../lib/contract-warning';

const WARNING_MS = 4000;

/** Подсказка у полосы, когда отчёт не ушёл из-за дат договора. */
export const useContractWarning = (errors: EventErrors) => {
    const [isShown, setIsShown] = useState(false);

    const noStart = Boolean(errors[EV_DEAL_PROP.CONTRACT_START]);
    const noEnd = Boolean(errors[EV_DEAL_PROP.CONTRACT_END]);
    const hasError = noStart || noEnd;

    // Каждая попытка отправки кладёт в стор новый объект ошибок, поэтому
    // подсказка всплывает и на повторное нажатие «Отправить».
    useEffect(() => {
        if (!hasError) return;
        setIsShown(true);
        const timer = setTimeout(() => setIsShown(false), WARNING_MS);
        return () => clearTimeout(timer);
    }, [errors, hasError]);

    return {
        hasError,
        isOpen: isShown && hasError,
        text: getContractWarning(noStart, noEnd),
    };
};
