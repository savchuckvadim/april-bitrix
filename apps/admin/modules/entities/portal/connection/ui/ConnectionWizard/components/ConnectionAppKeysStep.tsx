'use client';

import {
    BitrixAppGate,
    BitrixAppKeys,
    BitrixAppSetup,
} from '@/modules/entities/portal/cabinet';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';

/** Шаг «Ключи»: что ввести в Битрикс24 и ключи — только этого портала. */
export const ConnectionAppKeysStep = ({ portalId }: { portalId: number }) => (
    <div className="flex flex-col gap-4">
        <p className="text-sm">{TEXT.appKeysNote}</p>
        <BitrixAppGate portalId={portalId}>
            {data => (
                <>
                    <BitrixAppSetup data={data} />
                    <BitrixAppKeys portalId={portalId} keys={data.keys} />
                </>
            )}
        </BitrixAppGate>
    </div>
);
