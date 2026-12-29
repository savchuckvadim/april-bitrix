import { FC } from 'react';
import { getContactTraits } from '../lib/contact-view';
import type { PBXContactFieldData } from '../type/pbx-contact-type';

const TITLE_ID = 'contact-traits-title';

/** Характеристики контакта: здесь их только смотрят. */
export const ContactTraits: FC<{ fields: PBXContactFieldData[] }> = ({
    fields,
}) => {
    const traits = getContactTraits(fields);
    if (!traits.length) return null;

    return (
        // tabIndex: в низкой рамке иначе не докрутить сюда с клавиатуры.
        <section
            aria-labelledby={TITLE_ID}
            tabIndex={0}
            className="space-y-1.5 border-t pt-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <h3 id={TITLE_ID} className="text-sm font-medium">
                Характеристики
            </h3>
            <dl className="space-y-1 text-sm">
                {traits.map(({ code, name, value }) => (
                    <div key={code} className="flex flex-wrap gap-x-1.5">
                        <dt className="text-muted-foreground">{name}:</dt>
                        <dd className="min-w-0 break-words">{value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
};
