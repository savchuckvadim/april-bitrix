'use client';
import { useDeepRouting } from "@/modules/processes";
import { NavigationItem } from "./NavigationItem";

export const Navigation = () => {
    const { isGarant, isPortal, isClient, isMarketplace, isDashboard, isStatistics, isKonstructor, isEvent, isAiKnowledge, isAiAnalytics, isHooks, isSupport, isLogs, isDatabase, isSettings, isRenewalOffer, isSite } = useDeepRouting();


    return (
        <div className="flex flex-row gap-2 h-16 items-center">
            <NavigationItem isActive={isDashboard} href="/entities" title="Dashboard" />
            <NavigationItem isActive={isStatistics} href="/statistics" title="Statistics" />
            <NavigationItem isActive={isMarketplace} href="/marketplace/applications" title="Marketplace" />
            <NavigationItem isActive={isClient} href="/client" title="Client" />
            <NavigationItem isActive={isPortal} href="/portal/list" title="Portal" />
            <NavigationItem isActive={isGarant} href="/garant" title="Garant" />
            <NavigationItem isActive={isKonstructor} href="/konstructor" title="Konstructor" />
            <NavigationItem isActive={isEvent} href="/event" title="Event" />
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
