'use client';

import dynamic from 'next/dynamic';
import { Processing } from '@/modules/shared';

// Страница читает стор приложения и адрес (открытая загрузка) — рисуем только
// в браузере; код раздела грузится отдельным куском.
const DataImportPage = dynamic(
    () => import('@/modules/widgets/data-import').then(m => m.DataImportPage),
    {
        ssr: false,
        loading: () => <Processing />,
    },
);

/**
 * «Загрузка данных»: отдельная страница приложения на всю ширину. Каркас
 * (layout) даёт ей инициализацию приложения и сессию портала, но не каркас
 * отчёта — см. modules/app/lib/layout/app-layout-kind.ts.
 */
export default function DataImport() {
    return <DataImportPage />;
}
