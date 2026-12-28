'use client';

import type { PortalSessionUser } from '@workspace/bitrix';
import { FrameCabinetBlocks } from '@/modules/features/client-cabinet';
import { productViews } from '../../lib/cabinet-products';
import { useCabinetSummary } from '../../lib/use-cabinet-summary.hook';
import { CabinetHeader } from './CabinetHeader';
import { InstallStatusCard } from './InstallStatusCard';
import { ProductsCard } from './ProductsCard';
import { SubscriptionCard } from './SubscriptionCard';
import { SupportCard } from './SupportCard';

/**
 * Рабочий кабинет портала (state=active): что стоит на портале, поддержка и
 * блоки клиента — доступ с сайта, Telegram, сотрудники.
 */
export const ActiveCabinet = ({
    domain,
    user,
}: {
    domain?: string;
    user?: PortalSessionUser;
}) => {
    const cabinet = useCabinetSummary();
    const products = productViews(cabinet.summary?.products);

    return (
        <div className="min-h-screen bg-background">
            <div className="mx-auto max-w-5xl px-6 py-8">
                <CabinetHeader
                    domain={domain}
                    userName={user?.name}
                    organization={cabinet.summary?.organization?.name}
                />
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                    {products.length > 0 && (
                        <ProductsCard
                            products={products}
                            installing={cabinet.installing}
                            error={cabinet.installError}
                            onInstall={() => void cabinet.install()}
                        />
                    )}
                    <InstallStatusCard
                        components={cabinet.summary?.components ?? null}
                        failed={cabinet.failed}
                    />
                    <SubscriptionCard />
                    <SupportCard />
                </div>
                <FrameCabinetBlocks />
            </div>
        </div>
    );
};
