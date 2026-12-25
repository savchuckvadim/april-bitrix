'use client';
import { useDeepRouting } from "@/modules/processes";
import { NavigationItem } from "./NavigationItem";

export const Navigation = () => {
    const { isGarant, isPortal, isClient, isConnect, isDashboard, isStatistics, isKonstructor, isEvent, isAiKnowledge, isAiAnalytics, isHooks, isSupport, isLogs, isDatabase, isSettings, isRenewalOffer, isSite } = useDeepRouting();


    return (
        // Не помещается — строка прокручивается сама, а не выталкивает правый блок шапки.
        <div className="flex h-16 min-w-0 flex-row items-center gap-2 overflow-x-auto overflow-y-hidden">
            <NavigationItem isActive={isDashboard} href="/dashboard" title="Главная" />
            <NavigationItem isActive={isConnect} href="/connect" title="Подключение" />
            <NavigationItem isActive={isClient} href="/client" title="Клиенты" />
            <NavigationItem isActive={isPortal} href="/portal/list" title="Порталы" />
            <NavigationItem isActive={isStatistics} href="/statistics" title="Статистика" />
            <NavigationItem isActive={isGarant} href="/garant" title="Гарант" />
            <NavigationItem isActive={isKonstructor} href="/konstructor" title="Конструктор" />
            <NavigationItem isActive={isEvent} href="/event" title="События" />
            <NavigationItem isActive={isAiKnowledge} href="/ai-knowledge" title="База знаний AI" />
            <NavigationItem isActive={isAiAnalytics} href="/ai-analytics/audit" title="AI-аналитика" />
            <NavigationItem isActive={isHooks} href="/hooks" title="Хуки" />
            <NavigationItem isActive={isSupport} href="/support" title="Поддержка" />
            <NavigationItem isActive={isLogs} href="/logs" title="Журналы" />
            <NavigationItem isActive={isDatabase} href="/database" title="База данных" />
            <NavigationItem isActive={isRenewalOffer} href="/renewal-offer" title="КП на год" />
            <NavigationItem isActive={isSite} href="/site/media" title="Сайт" />
            <NavigationItem isActive={isSettings} href="/settings" title="Настройки" />

        </div>
    );
}
