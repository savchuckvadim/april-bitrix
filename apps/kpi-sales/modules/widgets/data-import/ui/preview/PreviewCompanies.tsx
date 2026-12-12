'use client';

import {
    DATA_IMPORT_TEXT,
    type DataImportPreviewCompany,
} from '@/modules/entities/data-import';
import { CollapsibleList } from '../common/CollapsibleList';
import { contactLine } from '../../lib/preview-lines';

const T = DATA_IMPORT_TEXT.preview;

const CompanyItem = ({ company }: { company: DataImportPreviewCompany }) => (
    <li className="rounded-md border border-border/60 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium text-sm">{company.title || DATA_IMPORT_TEXT.noTitle}</span>
            {company.inn && <span className="text-muted-foreground tabular-nums">ИНН {company.inn}</span>}
            {company.region && <span className="text-muted-foreground">{company.region}</span>}
        </div>
        {company.contacts.length === 0 ? (
            <p className="text-muted-foreground">{T.contactsNone}</p>
        ) : (
            <ul className="mt-1 space-y-0.5">
                {company.contacts.map(contact => (
                    <li key={contact.rowNumbers.join('-')}>{contactLine(contact)}</li>
                ))}
            </ul>
        )}
    </li>
);

/** Первые компании файла (до 50) с контактами — убедиться, что склейка верная. */
export const PreviewCompanies = ({ companies }: { companies: readonly DataImportPreviewCompany[] }) => {
    if (companies.length === 0) return null;
    return (
        <div className="space-y-1">
            <h4 className="text-sm font-medium">
                {T.companiesSample}
                <span className="ml-1 text-xs font-normal text-muted-foreground">{T.companiesSampleNote}</span>
            </h4>
            <CollapsibleList
                items={companies}
                limit={5}
                render={company => <CompanyItem key={company.groupKey} company={company} />}
            />
        </div>
    );
};
