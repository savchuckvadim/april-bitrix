'use client';

import { useExpressInvoiceStart } from '@/modules/app/lib/hooks/use-express-invoice-start';
import { BuildParamsScreen } from '@/modules/widgets/build-params';

/**
 * Шаг «Параметры» полного потока во фрейме (маршрут /params): когда экспресс-счёт
 * можно начать (сделка без сохранённой сборки или компания, где сделки точно
 * нет), под «Далее: Комплект» стоит «Сразу к счёту». Кнопка применяет параметры
 * и ведёт на /express/invoice; экспресс начинает вход туда.
 */
export const DealParamsPage = () => {
    const express = useExpressInvoiceStart();
    return <BuildParamsScreen onToInvoice={express.canStart ? express.toInvoice : undefined} />;
};
