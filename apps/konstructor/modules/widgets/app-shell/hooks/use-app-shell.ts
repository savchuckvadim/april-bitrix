'use client';

import { usePathname } from 'next/navigation';
import { useReload } from '@/modules/app/lib/hooks/app';
import { useSmallFrameAlign } from '@/modules/app/lib/hooks/use-small-frame-align';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { selectInvoicesEnabled } from '@/modules/entities/app-settings';
import { reloadFailedVariants, selectVariantRecords } from '@/modules/entities/complect-variant';
import {
    useNewVariant,
    useVariantsNotice,
} from '@/modules/features/complect-variant-select';
import {
    invoicesTabFrom,
    KONSTRUCTOR_ROUTE_PATH,
    ROUTE_KONSTRUCTOR,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';
import { isInvoicesButtonVisible } from '../lib/invoices-button.util';
import { BUILD_STEPS, isSavedOnLeave } from '../lib/save-on-leave.util';

/**
 * Действия шапки: «домой», варианты, служебные разделы, обновление, во вкладке
 * карточки — «Развернуть на весь экран».
 */
export const useAppShell = () => {
    const dispatch = useAppDispatch();
    const pathname = usePathname();
    const nav = useKonstructorNavigation();
    const { reload, isLoading } = useReload();
    const frame = useSmallFrameAlign();
    const newVariant = useNewVariant();
    useVariantsNotice();
    // список не загрузился: кнопка остаётся, причину показывает экран вариантов
    const hasVariants = useAppSelector(
        state => selectVariantRecords(state).length > 0 || state.complectVariant.status === 'error',
    );
    const invoicesEnabled = useAppSelector(selectInvoicesEnabled);
    const dealId = useAppSelector(state => state.app.dealId);
    const isNewVariantPending = useAppSelector(state => state.complectVariant.isNewVariantPending);

    const isAt = (route: ROUTE_KONSTRUCTOR) =>
        pathname.startsWith(KONSTRUCTOR_ROUTE_PATH[route]);

    // вход может увести сразу к документам: правки шагов сборки уходят в сделку, как по «Далее».
    // Отправка сделки в стартовый чанк не входит, её код приходит по нажатию
    const saveOnLeave = async () => {
        if (!isSavedOnLeave(BUILD_STEPS.find(isAt) ?? null, isNewVariantPending)) return;
        const { saveDealIfChanged } = await import('@/modules/features/deal-send');
        dispatch(saveDealIfChanged());
    };

    return {
        isSettings: isAt(ROUTE_KONSTRUCTOR.SETTINGS),
        isRequisites: isAt(ROUTE_KONSTRUCTOR.REQUISITES),
        isContacts: isAt(ROUTE_KONSTRUCTOR.CONTACTS),
        // вкладка «Счета»: настройка портала и сделка; код вкладки в шапку не входит
        hasInvoices: isInvoicesButtonVisible({ invoicesEnabled, dealId }),
        isInvoices: isAt(ROUTE_KONSTRUCTOR.INVOICES),
        isReloading: isLoading,
        newVariant,
        // выбор варианта нужен, когда варианты есть: вход ведёт на него не всегда
        hasVariantList: newVariant.isAvailable && hasVariants,
        isVariants: isAt(ROUTE_KONSTRUCTOR.VARIANTS),
        toVariants: () => nav.to(ROUTE_KONSTRUCTOR.VARIANTS),
        // «Домой» — на вход: он сам решит, где сейчас «дом» сделки. Варианты не загрузились —
        // загружаются ещё раз, вход их дождётся
        toHome: () => {
            dispatch(reloadFailedVariants());
            // код отправки не загрузился: сделку сохранит следующее «Далее»
            void saveOnLeave().catch(() => undefined);
            nav.to(ROUTE_KONSTRUCTOR.ENTRY);
        },
        toSettings: () => nav.to(ROUTE_KONSTRUCTOR.SETTINGS),
        toRequisites: () => nav.to(ROUTE_KONSTRUCTOR.REQUISITES),
        toContacts: () => nav.to(ROUTE_KONSTRUCTOR.CONTACTS),
        // вкладка запоминает шаг, с которого открыта (и шаг экспресс-счёта): её «Назад» вернёт на
        // него. С формы счёта — исходный шаг формы из её адреса (читается по нажатию, шапка без Suspense).
        // Уже во вкладке — остаёмся, иначе адрес потерял бы этот шаг
        toInvoices: () => {
            if (pathname === KONSTRUCTOR_ROUTE_PATH[ROUTE_KONSTRUCTOR.INVOICES]) return;
            nav.to(ROUTE_KONSTRUCTOR.INVOICES, invoicesTabFrom(pathname, window.location.search));
        },
        reload,
        // вкладка карточки: карточка Битрикса снова прокручивается к шапке приложения,
        // высота фрейма встаёт по окну (менеджер сам прокрутил карточку к её вкладкам)
        frameExpand: {
            isAvailable: frame.canExpand,
            isBusy: frame.isAligning,
            run: frame.expand,
        },
    };
};
