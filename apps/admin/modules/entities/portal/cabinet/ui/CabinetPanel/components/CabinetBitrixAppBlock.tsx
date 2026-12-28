'use client';

import { BITRIX_APP_TEXT as TEXT } from '../../../consts/bitrix-app.const';
import { BitrixAppGate } from '../../BitrixApp/BitrixAppGate';
import { BitrixAppInstall } from '../../BitrixApp/BitrixAppInstall';
import { BitrixAppKeys } from '../../BitrixApp/BitrixAppKeys';
import { BitrixAppSetup } from '../../BitrixApp/BitrixAppSetup';

/**
 * «Подключение Битрикс24» в карточке портала целиком: что ввести в
 * Битрикс24, ключи и установка. В мастере те же части разнесены по двум
 * шагам. Клиент-владелец видит то же в своём кабинете.
 */
export const CabinetBitrixAppBlock = ({ portalId }: { portalId: number }) => (
    <div className="flex flex-col gap-4">
        <h3 className="text-sm font-medium">{TEXT.title}</h3>
        <BitrixAppGate portalId={portalId}>
            {data => (
                <>
                    <BitrixAppSetup data={data} />
                    <BitrixAppKeys portalId={portalId} keys={data.keys} />
                    <BitrixAppInstall portalId={portalId} data={data} />
                </>
            )}
        </BitrixAppGate>
    </div>
);
