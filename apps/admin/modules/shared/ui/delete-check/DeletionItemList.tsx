import type { DeletionItem } from './delete-check.types';
import { deletionItemLine } from './delete-check.view';

/** Строки проверки под заголовком: что и сколько, с пояснением. */
export const DeletionItemList = ({
    title,
    items,
}: {
    title: string;
    items: readonly DeletionItem[];
}) => (
    <div className="space-y-1 text-sm">
        <p className="font-medium">{title}</p>
        <ul className="space-y-1 rounded-md bg-muted/50 p-2">
            {items.map((item) => (
                <li key={item.title}>
                    {deletionItemLine(item)}
                    {item.hint && (
                        <span className="block text-xs text-muted-foreground">{item.hint}</span>
                    )}
                </li>
            ))}
        </ul>
    </div>
);
