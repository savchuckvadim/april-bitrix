'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useReport } from '@/modules/entities/report';
// Прямые пути (не барели): каркас стоит в корневом layout, барели таблиц
// звонков и вкладок потянули бы свой UI в основной чанк.
import { useCallingStatistics } from '@/modules/entities/calling-statistics/lib/hooks/useCallingStatistics';
import {
    getReportDataNeeds,
    useReportFilterPanel,
} from '@/modules/feature/report-flow';
import { useReportType } from '@/modules/feature/report-widget-type/hooks/report-type.hook';
import {
    resolveReportFrameView,
    resolveReportGate,
} from '../lib/report-gate.util';

/**
 * Кап стартовой заставки Processing (счётчик 60с + «почти готово» 3с): если
 * сервер так и не ответил на первый запрос, дальше рендерим каркас страницы
 * (фильтры доступны, можно изменить период/состав и переотправить запрос),
 * а незавершённая загрузка показывается состояниями самих блоков.
 */
const PROCESSING_CAP_MS = 63_000;

/**
 * Состояние каркаса отчёта: mounted-гейт (стор гидрируется на клиенте —
 * до маунта не рендерим, чтобы не ловить hydration mismatch), dev-байпас
 * превью Processing, стартовая заставка и открытость фильтров (она живёт в
 * стор вместе с черновиком фильтра: открытие делает снимок действующего
 * фильтра, закрытие без «Применить» его выбрасывает).
 *
 * Заставка — только при старте, до первого ответа сервера главному
 * источнику вкладки (карта нужд getReportDataNeeds: у «Все», «События»,
 * «Объединённый» — события, у «Звонков» — статистика звонков, у
 * «Дайджеста», «Финансов» и «AI аналитики» — ничего). Как только страница
 * показалась, заставка больше не возвращается: шапка, фильтры и вкладки
 * видны всегда, «считаем…», «не загрузилось» и «нет данных» показывают
 * сами блоки (resolveReportFrameView).
 */
export const useReportProvider = () => {
    const { isAnswered, isPeriodRequestScheduled } = useReport();
    const calling = useCallingStatistics();
    const { current: reportType } = useReportType();
    const { isOpen: isFilterOpen, setOpen: setIsFilterOpen } =
        useReportFilterPanel();
    const [mounted, setMounted] = useState(false);
    const [processingCapped, setProcessingCapped] = useState(false);
    const [started, setStarted] = useState(false);
    const pathname = usePathname();

    useEffect(() => {
        setMounted(true);
    }, []);

    // Каркас размонтируется при уходе со страниц отчёта (например, на
    // «Разборы звонков»): панель закрывается, брошенный черновик не
    // переживает уход — как раньше, когда открытость жила в состоянии каркаса.
    useEffect(() => () => setIsFilterOpen(false), [setIsFilterOpen]);

    const gate = resolveReportGate(
        getReportDataNeeds(reportType).blocking,
        {
            report: { isAnswered },
            calling: { isAnswered: calling.isAnswered },
        },
        isPeriodRequestScheduled,
    );
    const view = resolveReportFrameView(gate, { processingCapped, started });
    const isProcessing = view === 'processing';

    // Страница показалась — заставка больше не возвращается.
    useEffect(() => {
        if (mounted && !isProcessing) setStarted(true);
    }, [mounted, isProcessing]);

    useEffect(() => {
        if (!isProcessing) return;
        const timer = setTimeout(
            () => setProcessingCapped(true),
            PROCESSING_CAP_MS,
        );
        return () => clearTimeout(timer);
    }, [isProcessing]);

    return {
        mounted,
        // Dev-превью Processing-вариантов не зависит от состояния отчёта.
        isDevProcessingPreview:
            pathname?.startsWith('/dev/processing') ?? false,
        // Что рисует каркас: заставка — только при старте и до капа, дальше
        // страница живёт; строк чужого периода не бывает.
        view,
        isFilterOpen,
        setIsFilterOpen,
    };
};
