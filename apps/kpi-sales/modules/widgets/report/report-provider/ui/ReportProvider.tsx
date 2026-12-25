'use client';
import { Suspense, type ReactNode } from 'react';
import { GlassAmbient } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import {
    PAGE_BODY_CLASS,
    PAGE_HEADER_PAD_CLASS,
    Processing,
} from '@/modules/shared';
import { ViewAsBanner } from '@/modules/feature/view-as';
// Прямой путь (не барель вкладок): каркас стоит в корневом layout.
import { ReportTypeUrlSync } from '@/modules/feature/report-widget-type/ui/ReportTypeUrlSync';
import { ReportHeader } from '../../report-header';
import { ReportFilter, ReportFilterBackdrop } from '../../report-filter';
import { useReportProvider } from '../hooks/use-report-provider';
import { ReportFrameState } from './ReportFrameState';
import { ReportLoadErrorNotice } from './ReportLoadErrorNotice';

/**
 * Каркас страниц отчёта: sticky-хедер (не перекрывает контент, в отличие
 * от fixed — контент всегда начинается под ним), панель фильтров ВНУТРИ
 * хедера под его строкой и состояния загрузки/пустых данных.
 *
 * Панель фильтров лежит в sticky-хедере, а не в потоке страницы: «Показать
 * фильтры» после прокрутки вниз раскрывает её прямо под строкой хедера, в
 * видимой части окна (внутри iframe Битрикса прокрутка к панели ненадёжна).
 * Хедер — колонка не выше окна: строка кнопок остаётся целиком, а панель
 * занимает остаток и прокручивается сама. Пока панель открыта, хедер
 * непрозрачный; закрытая — прежнее полупрозрачное стекло. Под открытой
 * панелью контент страницы затемнён и размыт подложкой; клик по ней
 * закрывает панель без «Применить». Контент — в своём слое (isolate), чтобы
 * его внутренние z-index не вылезали поверх подложки и хедера.
 *
 * Полноэкранный Processing — только при старте, до первого ответа сервера
 * (около секунды; кап ~63 с, если ответа нет): дальше шапка, фильтры и
 * вкладки видны всегда, а каждый блок сам показывает «считаем…» (у событий
 * — каркас таблицы с именами и прочерками), «не загрузилось» или «нет
 * данных»; долгий расчёт — подсказкой внутри блока. Строки прежнего
 * периода под новой шапкой не рисуются: данные очищаются при запросе
 * нового ключа, а пока запрос после стрелок периода ещё не ушёл — под
 * шапкой лоадер (шапка со стрелками остаётся доступной).
 *
 * Пока главный источник считается, тело отчёта (под вкладками) заменяется
 * той же заставкой, шапка остаётся: до первого ответа источника — сразу
 * (без каркаса между двумя заставками), дальше — после 3 с каркаса
 * (ReportMainLoaderGate в report-view).
 *
 * Запрос, упавший по текущему фильтру, сам не повторяется: плашка с
 * «Повторить» над телом, а блок упавшего источника пишет «не загрузилось».
 *
 * Стартовую заставку держит только главный источник текущей вкладки (см.
 * useReportProvider): у вкладок без событий и звонков («Дайджест»,
 * «Финансы», «AI аналитика») её нет вовсе.
 *
 * Ссылка `?tab=` применяется отсюда, а не из тела отчёта: тело не
 * рисуется под заставкой, и ссылка на вкладку без событий ждала бы события
 * вкладки по умолчанию. Один и тот же элемент стоит первым во всех
 * ветках — переход «заставка ↔ страница» его не перемонтирует, и уже
 * применённое значение ссылки не навязывается повторно.
 */
export const ReportProvider = ({ children }: { children: ReactNode }) => {
    const {
        mounted,
        isDevProcessingPreview,
        view,
        isFilterOpen,
        setIsFilterOpen,
    } = useReportProvider();

    if (!mounted) {
        return null;
    }

    if (isDevProcessingPreview) {
        return <>{children}</>;
    }

    // `?tab=` — ссылка сразу на вкладку отчёта (напр. дайджест); useSearchParams
    // требует Suspense.
    const urlSync = (
        <Suspense fallback={null}>
            <ReportTypeUrlSync />
        </Suspense>
    );

    if (view === 'processing') {
        return (
            <>
                {urlSync}
                <div className="p-7">
                    <Processing />
                </div>
            </>
        );
    }

    return (
        <>
            {urlSync}
            <div>
                {/* Цветовые пятна под стеклом: без них blur-поверхностям нечего размывать */}
                <GlassAmbient />

                <header
                    className={cn(
                        'sticky top-0 z-10 flex max-h-dvh flex-col',
                        isFilterOpen
                            ? 'bg-background shadow-md'
                            : 'bg-background/50 backdrop-blur-sm',
                    )}
                >
                    <div className={cn('shrink-0', PAGE_HEADER_PAD_CLASS)}>
                        <ReportHeader
                            isFilterOpen={isFilterOpen}
                            setIsFilterOpen={setIsFilterOpen}
                        />
                        {/* Плашка режима «Смотреть как…» (superuser) */}
                        <ViewAsBanner />
                    </div>
                    <ReportFilter isOpen={isFilterOpen} />
                </header>

                <ReportFilterBackdrop
                    isOpen={isFilterOpen}
                    onClose={() => setIsFilterOpen(false)}
                />

                <div className={cn('isolate', PAGE_BODY_CLASS)}>
                    {view === 'content' ? (
                        <div>
                            {/* Не загрузился источник или пересчёт — плашка с «Повторить» */}
                            <ReportLoadErrorNotice />
                            {children}
                        </div>
                    ) : (
                        <ReportFrameState />
                    )}
                </div>
            </div>
        </>
    );
};
