import { BadgePercent, Plus, Receipt, Star } from 'lucide-react';
import type { ComponentType } from 'react';
import type { Tone } from '@workspace/april-ui/tones';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';

export interface StartAction {
    route: ROUTE_KONSTRUCTOR;
    title: string;
    description: string;
    icon: ComponentType<{ className?: string }>;
    tone: Tone;
    /**
     * Вход закрыт: плитка неактивна, с подписью «скоро», перехода нет.
     * Сам экран по прямому адресу открывается как раньше.
     */
    soon: boolean;
    /** Экспресс-счёт: плитка видна, только когда его можно начать (canStartExpressInvoice) */
    express?: boolean;
}

/** Входы в новое предложение (docs/routing.md §1): три всегда, «Счёт» — в сделке без сборки. */
export const START_ACTIONS: StartAction[] = [
    {
        route: ROUTE_KONSTRUCTOR.FAVORITES,
        title: 'Избранное',
        description:
            'Ваши сохранённые предложения. Загрузите — и сразу к документам.',
        icon: Star,
        tone: 'warning',
        soon: false,
    },
    {
        route: ROUTE_KONSTRUCTOR.PROMOTIONS,
        title: 'Акции',
        description:
            'Предложения по действующим акциям: комплект и цены уже собраны.',
        icon: BadgePercent,
        tone: 'info',
        soon: true,
    },
    {
        route: ROUTE_KONSTRUCTOR.PARAMS,
        title: 'Создать',
        description: 'Собрать с нуля: параметры, комплект, цены, документ.',
        icon: Plus,
        tone: 'primary',
        soon: false,
    },
    {
        route: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS,
        title: 'Счёт',
        description: 'Быстрый счёт без полной сборки: параметры и сразу счёт.',
        icon: Receipt,
        tone: 'success',
        soon: false,
        express: true,
    },
];

/** Куда ведёт плитка; у закрытой («скоро») перехода нет. */
export const startActionRoute = (action: StartAction): ROUTE_KONSTRUCTOR | null =>
    action.soon ? null : action.route;

/** Плитки старта: «Счёт» — только когда экспресс-счёт можно начать. */
export const visibleStartActions = (actions: readonly StartAction[], canExpressInvoice: boolean): StartAction[] =>
    actions.filter(action => !action.express || canExpressInvoice);

/** Сетка плиток: три в ряд, четыре — по две на узком окне и в ряд на широком. */
export const startGridClass = (count: number): string =>
    count > 3 ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4' : 'grid gap-4 sm:grid-cols-3';
