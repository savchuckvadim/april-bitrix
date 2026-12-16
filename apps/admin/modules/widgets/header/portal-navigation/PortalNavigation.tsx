'use client';
import { usePortal } from "@/modules/entities/portal";
import { useDeepRouting } from "@/modules/processes";
import Link from "next/link";



export const PortalNavigation = () => {
    const {
        isPortal,
        isPortalList,
        isPortalDetail,
        isPortalGarant,
        isPortalPbx,
        isPortalKeys,
        isPortalAiSettings,
        isPortalAppSettings,
        isPortalQuestionnaires,
        isPortalBadges,
        isPortalVendorSuperUsers,
        isPortalConnection,
        isPortalCabinet,
        isPortalProvider,
        portalId,
        isPortalStatistics,
        isPortalKonstructor,
        isPortalHooks,
        isPortalDataImport,
    } = useDeepRouting();
    const { data: currentPortal } = usePortal(Number(portalId))

    if (!isPortal || isPortalList) {
        return null;
    }

    return (
        <div className="flex flex-row justify-between gap-2">
            <div className="flex flex-row gap-2 py-0 text-sm">
                <Link href={`/portal/list`} className={(isPortalList || isPortalDetail) && !isPortalStatistics ? 'text-primary' : 'text-gray-500'}>{'List'}</Link>
                {portalId && <Link href={`/portal/${portalId}/garant`} className={isPortalGarant ? 'text-primary' : 'text-gray-500'}>{'Garant'}</Link>}
                {portalId && <Link href={`/portal/${portalId}/pbx`} className={isPortalPbx ? 'text-primary' : 'text-gray-500'}>{'PBX'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/keys`} className={isPortalKeys ? 'text-primary' : 'text-gray-500'}>{'Keys'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/ai-settings`} className={isPortalAiSettings ? 'text-primary' : 'text-gray-500'}>{'AI'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/app-settings`} className={isPortalAppSettings ? 'text-primary' : 'text-gray-500'}>{'Settings'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/data-import`} className={isPortalDataImport ? 'text-primary' : 'text-gray-500'}>{'Импорт данных'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/hooks`} className={isPortalHooks ? 'text-primary' : 'text-gray-500'}>{'Хуки'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/questionnaires`} className={isPortalQuestionnaires ? 'text-primary' : 'text-gray-500'}>{'Анкеты'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/badges`} className={isPortalBadges ? 'text-primary' : 'text-gray-500'}>{'Бейджики'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/vendor-super-users`} className={isPortalVendorSuperUsers ? 'text-primary' : 'text-gray-500'}>{'Суперюзеры'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/connection`} className={isPortalConnection ? 'text-primary' : 'text-gray-500'}>{'Подключение'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/cabinet`} className={isPortalCabinet ? 'text-primary' : 'text-gray-500'}>{'Кабинет'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/provider`} className={isPortalProvider ? 'text-primary' : 'text-gray-500'}>{'Provider'}</Link>}

                {portalId && <Link href={`/portal/${portalId}/statistics`} className={isPortalStatistics ? 'text-primary' : 'text-gray-500'}>{'Statistics'}</Link>}


                {portalId && <Link href={`/portal/${portalId}/konstructor`} className={isPortalKonstructor ? 'text-primary' : 'text-gray-500'}>{'Konstructor'}</Link>}

            </div>
            <div className="text-sm pr-10">
                {currentPortal && <p>{currentPortal.domain}</p>}
            </div>
        </div>

    );
}
