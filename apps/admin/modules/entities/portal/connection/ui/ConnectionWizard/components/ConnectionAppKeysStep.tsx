'use client';

import { CabinetBitrixAppBlock } from '@/modules/entities/portal/cabinet';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';

/** Шаги «Ключи» и «Установка»: один блок, ключи — только этого портала. */
export const ConnectionAppKeysStep = ({ portalId }: { portalId: number }) => (
    <div className="flex flex-col gap-3">
        <p className="text-sm">{TEXT.appKeysNote}</p>
        <CabinetBitrixAppBlock portalId={portalId} />
    </div>
);
