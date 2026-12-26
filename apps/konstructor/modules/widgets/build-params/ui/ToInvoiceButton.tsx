'use client';

import { Receipt } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';

export interface ToInvoiceButtonProps {
    onClick: () => void;
    disabled?: boolean;
}

/** «Сразу к счёту» под «Далее»: параметры применяются, дальше — экспресс-счёт. */
export const ToInvoiceButton = ({ onClick, disabled }: ToInvoiceButtonProps) => (
    <Button variant="outline" className="w-full" onClick={onClick} disabled={disabled}>
        <Receipt aria-hidden />
        Сразу к счёту
    </Button>
);
