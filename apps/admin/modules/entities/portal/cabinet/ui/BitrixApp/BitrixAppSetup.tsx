'use client';

import { GuideLink } from '@/modules/shared/ui/guide';
import { BITRIX_APP_TEXT as TEXT } from '../../consts/bitrix-app.const';
import { bitrixAppFields } from '../../lib/view/bitrix-app.view';
import type { CabinetBitrixAppConnection } from '../../model';
import { BitrixAppFieldRow } from './BitrixAppFieldRow';

/**
 * «Что ввести в Битрикс24»: поля формы локального приложения по порядку.
 * Раскрыто, пока ключей нет; дальше это справка.
 */
export const BitrixAppSetup = ({
    data,
}: {
    data: CabinetBitrixAppConnection;
}) => (
    <details className="rounded-md border p-3" open={!data.keys.set}>
        <summary className="cursor-pointer text-sm font-medium">
            {TEXT.setupTitle}
        </summary>
        <div className="mt-2 flex flex-col gap-2">
            <p className="text-sm">{TEXT.setupIntro}</p>
            <GuideLink
                link={{
                    title: TEXT.setupOpen,
                    href: data.setup.devSectionUrl,
                }}
            />
            <ol className="flex list-decimal flex-col gap-1.5 pl-5">
                {bitrixAppFields(data.setup).map(field => (
                    <BitrixAppFieldRow key={field.label} {...field} />
                ))}
            </ol>
            <p className="text-sm">{TEXT.setupAfter}</p>
        </div>
    </details>
);
