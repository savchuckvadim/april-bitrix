'use client';

import { FC } from 'react';
import { ClientStatusChip } from '@/modules/entities/EventCompany';
import { ClientTypeChip } from '@/modules/features/ClientType';

/**
 * Статус и тип клиента в микрохедере узкой раскладки (вкладка карточки CRM,
 * карточка звонка): высокой клиентской строки там нет, и отметить чужого
 * клиента («ЧОК», «Чужой КУП») было негде (обращение клиента 29.12.2026).
 *
 * Чипы те же, что в широкой шапке, и стоят на обоих экранах — в списке и в
 * деле. Полей нет на портале или нет компании — чип гаснет сам, ряда нет.
 */
export const EntityClientChips: FC = () => (
    <div className="flex shrink-0 items-center gap-x-2 empty:hidden">
        <ClientStatusChip />
        <ClientTypeChip />
    </div>
);
