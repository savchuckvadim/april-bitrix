'use client';

import { preconnect, prefetchDNS } from 'react-dom';
import { toOrigin } from '@/modules/shared/lib/resource-hints/api-origin.util';
import { KPI_REPORT_BASE_URL } from '../consts/app-global';

/** Тот же адрес, что у клиента API и сокета (NEXT_PUBLIC_KPI_SALES_API_URL). */
const API_ORIGIN = toOrigin(KPI_REPORT_BASE_URL);

/**
 * Соединение с API открывается заранее — пока грузится код и поднимается
 * фрейм Битрикса: к первому запросу DNS, TCP и TLS уже готовы. Две подсказки:
 * запросы клиента идут с учётными данными (withCredentials), а предварительные
 * CORS-запросы (OPTIONS) — без них, и у браузера это разные соединения.
 * React выводит их тегами `<link>` в `<head>` ещё при серверной отрисовке.
 * Браузер, не знающий preconnect, подсказку просто пропускает.
 *
 * Ничего не рисует.
 */
export const ApiPreconnect = () => {
    if (API_ORIGIN) {
        prefetchDNS(API_ORIGIN);
        preconnect(API_ORIGIN);
        preconnect(API_ORIGIN, { crossOrigin: 'anonymous' });
    }
    return null;
};
