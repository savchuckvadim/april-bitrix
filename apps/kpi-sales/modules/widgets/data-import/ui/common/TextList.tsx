'use client';

import { CollapsibleList } from './CollapsibleList';

interface TextListProps {
    title: string;
    items: readonly string[];
    /** Пояснение под заголовком. */
    note?: string;
    tone?: 'warning' | 'destructive' | 'neutral';
}

const TONE_CLASS: Readonly<Record<NonNullable<TextListProps['tone']>, string>> = {
    warning: 'text-warning',
    destructive: 'text-destructive',
    neutral: 'text-foreground',
};

/** Список строк-замечаний с заголовком; пустой — не рисуется. */
export const TextList = ({ title, items, note, tone = 'neutral' }: TextListProps) => {
    if (items.length === 0) return null;
    return (
        <div className="space-y-1">
            <h4 className={`text-sm font-medium ${TONE_CLASS[tone]}`}>{title}</h4>
            {note && <p className="text-xs text-muted-foreground">{note}</p>}
            <CollapsibleList
                items={items}
                render={(item, index) => (
                    <li key={`${index}-${item}`} className="text-xs">
                        {item}
                    </li>
                )}
            />
        </div>
    );
};
