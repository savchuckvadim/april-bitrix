'use client';
import Link from "next/link";
import { usePortal } from "@/modules/entities/portal";
import { useDeepRouting } from "@/modules/processes";
import { buildPortalTabs } from "./lib/portal-tabs";

/** Вкладки карточки портала и его домен; на списке порталов не показываются. */
export const PortalNavigation = () => {
    const route = useDeepRouting();
    const { isPortal, isPortalList, portalId } = route;
    const { data: currentPortal } = usePortal(Number(portalId))

    if (!isPortal || isPortalList || !portalId) {
        return null;
    }

    return (
        <div className="flex flex-row justify-between gap-2">
            <div className="flex flex-row flex-wrap gap-x-3 gap-y-1 py-0 text-sm">
                {buildPortalTabs(route, portalId).map(tab => (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        className={tab.active ? 'text-primary' : 'text-gray-500'}
                    >
                        {tab.label}
                    </Link>
                ))}
            </div>
            <div className="text-sm pr-10">
                {currentPortal && <p>{currentPortal.domain}</p>}
            </div>
        </div>

    );
}
