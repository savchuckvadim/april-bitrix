'use client';

import { useState } from 'react';
import { SectionCard } from '@workspace/april-ui';
import { getPortalKeys, type CabinetPortalKeys } from '@workspace/bitrix';
import { useCabinetLoad } from '../../lib/cabinet-hooks';
import { PORTAL_KEYS_TEXT } from '../../lib/cabinet-texts';
import { PortalKeysForm } from './PortalKeysForm';

/** «Ключи портала» — владельцу кабинета: входящий вебхук и ключ VibeCode. */
export const PortalKeysBlock = ({ portalId }: { portalId: number }) => {
    const load = useCabinetLoad(() => getPortalKeys(portalId), [portalId]);
    const [saved, setSaved] = useState<CabinetPortalKeys | null>(null);
    const keys = saved ?? load.data;

    return (
        <SectionCard title={PORTAL_KEYS_TEXT.title}>
            {load.error && <p className="text-sm text-destructive">{load.error}</p>}
            {keys && <PortalKeysForm portalId={portalId} keys={keys} onSaved={setSaved} />}
        </SectionCard>
    );
};
