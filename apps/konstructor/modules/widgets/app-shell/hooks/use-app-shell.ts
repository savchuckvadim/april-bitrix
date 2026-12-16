'use client';

import { usePathname } from 'next/navigation';
import { useReload } from '@/modules/app/lib/hooks/app';
import { useAppSelector } from '@/modules/app';
import {
    useNewVariant,
    useVariantsNotice,
} from '@/modules/features/complect-variant-select';
import {
    KONSTRUCTOR_ROUTE_PATH,
    ROUTE_KONSTRUCTOR,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';

/** Действия шапки: «домой», варианты, служебные разделы, обновление. */
export const useAppShell = () => {
    const pathname = usePathname();
    const nav = useKonstructorNavigation();
    const { reload, isLoading } = useReload();
    const newVariant = useNewVariant();
    useVariantsNotice();
    const hasVariants = useAppSelector(state => state.complectVariant.records.length > 0);

    const isAt = (route: ROUTE_KONSTRUCTOR) =>
        pathname.startsWith(KONSTRUCTOR_ROUTE_PATH[route]);

    return {
        isSettings: isAt(ROUTE_KONSTRUCTOR.SETTINGS),
        isRequisites: isAt(ROUTE_KONSTRUCTOR.REQUISITES),
        isContacts: isAt(ROUTE_KONSTRUCTOR.CONTACTS),
        isReloading: isLoading,
        newVariant,
        // выбор варианта нужен, когда варианты есть: вход ведёт на него не всегда
        hasVariantList: newVariant.isAvailable && hasVariants,
        isVariants: isAt(ROUTE_KONSTRUCTOR.VARIANTS),
        toVariants: () => nav.to(ROUTE_KONSTRUCTOR.VARIANTS),
        // «Домой» — на вход: он сам решит, где сейчас «дом» сделки
        toHome: () => nav.to(ROUTE_KONSTRUCTOR.ENTRY),
        toSettings: () => nav.to(ROUTE_KONSTRUCTOR.SETTINGS),
        toRequisites: () => nav.to(ROUTE_KONSTRUCTOR.REQUISITES),
        toContacts: () => nav.to(ROUTE_KONSTRUCTOR.CONTACTS),
        reload,
    };
};
