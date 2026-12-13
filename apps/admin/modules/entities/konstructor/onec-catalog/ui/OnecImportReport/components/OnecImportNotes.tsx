'use client';

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@workspace/ui/components/accordion';
import { Alert, AlertDescription } from '@workspace/ui/components/alert';

export interface OnecImportNotesProps {
    unknownCatalogs: string[];
    skipped: string[];
}

/** Незнакомые ключи выгрузки и пропущенные записи с причиной. */
export function OnecImportNotes({ unknownCatalogs, skipped }: OnecImportNotesProps) {
    return (
        <>
            {unknownCatalogs.length > 0 && (
                <Alert>
                    <AlertDescription>
                        Незнакомые ключи выгрузки загружаются как есть, в
                        соответствиях они не участвуют: {unknownCatalogs.join(', ')}.
                    </AlertDescription>
                </Alert>
            )}
            {skipped.length > 0 && (
                <Accordion type="single" collapsible>
                    <AccordionItem value="skipped">
                        <AccordionTrigger className="text-sm">
                            Пропущено записей: {skipped.length}
                        </AccordionTrigger>
                        <AccordionContent>
                            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                                {skipped.map((line, index) => (
                                    <li key={`${index}-${line}`}>{line}</li>
                                ))}
                            </ul>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            )}
        </>
    );
}
