'use client';

import { useExpressInvoiceStart } from '@/modules/app/lib/hooks/use-express-invoice-start';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { BuildParamsScreen } from '@/modules/widgets/build-params';

/**
 * Шаг «Параметры» полного потока во фрейме (маршрут /params): когда экспресс-счёт
 * можно начать (сделка без сохранённой сборки или компания без сделки), под
 * «Далее: Комплект» стоит «Сразу к счёту».
 */
export const DealParamsPage = () => {
    const express = useExpressInvoiceStart();

    return (
        <BuildParamsScreen
            onToInvoice={express.canStart ? () => express.start(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE) : undefined}
        />
    );
};
