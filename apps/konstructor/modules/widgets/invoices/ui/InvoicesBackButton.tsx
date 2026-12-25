'use client';

import { ScreenBackButton } from '@/modules/shared';
import { useInvoicesBack } from '../hooks/use-invoices-back';

/** Возврат из вкладки «Счета» к экспресс-счёту, к сборке или на старт. */
export const InvoicesBackButton = () => {
    const back = useInvoicesBack();
    return <ScreenBackButton label={back.label} onClick={back.go} />;
};
