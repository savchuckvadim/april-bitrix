'use client';

import { ExternalLink } from 'lucide-react';
import { DATA_IMPORT_TEXT } from '../../../consts/data-import.const';
import { bitrixFieldUrl } from '../../../lib/data-import-view';
import { DATA_IMPORT_ENTITY, type DataImportEntity } from '../../../model';

interface BitrixFieldLinkProps {
    domain: string;
    fieldName: string;
    /** Видимая подпись; не задана — только UF-имя. */
    title?: string | null;
    /** Поле компании (по умолчанию) или контакта портала. */
    entity?: DataImportEntity;
}

/** Поле компании или контакта портала: название + UF-имя мелко, ссылка в Битрикс в новой вкладке. */
export const BitrixFieldLink = ({
    domain,
    fieldName,
    title,
    entity = DATA_IMPORT_ENTITY.company,
}: BitrixFieldLinkProps) => (
    <a
        href={bitrixFieldUrl(domain, fieldName, entity)}
        target="_blank"
        rel="noopener noreferrer"
        title={DATA_IMPORT_TEXT.openInBitrix}
        className="group inline-flex flex-col text-left"
    >
        <span className="inline-flex items-center gap-1 text-primary underline-offset-2 group-hover:underline">
            {title ?? fieldName}
            <ExternalLink className="size-3 shrink-0" aria-hidden />
        </span>
        {title && (
            <span className="font-mono text-[11px] text-muted-foreground">
                {fieldName}
            </span>
        )}
    </a>
);
