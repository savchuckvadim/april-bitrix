'use client';

import dynamic from 'next/dynamic';
import { Processing } from '@/modules/shared';
import { prefetchChunk } from '@/modules/shared/lib/resource-hints/prefetch-chunk.util';

// Тяжёлый отчёт (таблицы + chart-стек) грузим лениво, страница — лёгкий каркас.
const Report = dynamic(
    () =>
        import('@/modules/widgets/report/report-view').then(m => m.Report),
    {
        ssr: false,
        loading: () => <Processing />,
    },
);

// Код тела отчёта — сразу, вместе со стартом приложения: раньше он начинал
// грузиться только после данных, когда заставка уже снята. Вкладка
// «Дайджест» (свой ленивый кусок) — в простое браузера.
prefetchChunk(() => import('@/modules/widgets/report/report-view'));
prefetchChunk(() => import('@/modules/widgets/digest-report'), {
    whenIdle: true,
});

export default function ReportPage() {
    return <Report />;
}
