'use client';

import dynamic from 'next/dynamic';
// глубокий импорт: в чанк страницы идёт только каркас, не весь виджет
import { BuildParamsSkeleton } from '@/modules/widgets/build-params/ui/BuildParamsSkeleton';

// шаг экспресс-счёта живёт в своём чанке: на старте приложения его кода нет
const ExpressParamsPage = dynamic(
    () => import('@/modules/pages/express-invoice/ExpressParamsPage').then(module => module.ExpressParamsPage),
    { ssr: false, loading: () => <BuildParamsSkeleton /> },
);

/** Экспресс-счёт, шаг 1: регион, линейка, вид доступа; «Далее» ведёт на счёт. */
export default function ExpressParamsRoute() {
    return <ExpressParamsPage />;
}
