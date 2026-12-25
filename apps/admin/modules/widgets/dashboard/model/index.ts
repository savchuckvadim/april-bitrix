import type { GuideLinkItem } from '@/modules/shared/ui/guide';

/** Шаг блока «Подключить клиента» на главной. */
export interface DashboardConnectStep {
    title: string;
    text: string;
    link: GuideLinkItem;
    /** Подпись под ссылкой: где именно на той странице искать. */
    note?: string;
}

/** Ссылка на путеводитель с пояснением в одну строку. */
export interface DashboardGuide {
    link: GuideLinkItem;
    text: string;
}

/** Счёт клиентов для карточки «Клиенты». */
export interface ClientStats {
    total: number;
    active: number;
    inactive: number;
}
