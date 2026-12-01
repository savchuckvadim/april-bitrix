'use client';

import { Check, FileText } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { BlockedHint } from '@/modules/shared/ui/BlockedHint/BlockedHint';
import { BlockerNote } from '@/modules/shared/ui/BlockerNote/BlockerNote';
import { DocumentLinks } from '@/modules/shared/ui/DocumentLinks/DocumentLinks';
import { useOfferGenerate } from '../hooks/use-offer-generate';
import { usePresentationGate } from '../hooks/use-presentation-gate';
import { PresentationGateDialog } from './PresentationGateDialog';

/**
 * «Сформировать КП»: причина блокировки в подсказке кнопки и плашкой под ней
 * (если она снимается в реквизитах — со ссылкой туда), результат (очередь или
 * ссылки). У сделки есть презентации — перед формированием окно с вопросом о
 * презентации.
 */
export const OfferGenerateButton = () => {
    const generate = useOfferGenerate();
    const gate = usePresentationGate(() => void generate.run());

    return (
        <div className="flex flex-col gap-2">
            <BlockedHint reason={generate.blocker} needsRequisites={generate.needsRequisites}>
                <Button
                    className="w-full"
                    onClick={gate.start}
                    disabled={Boolean(generate.blocker) || generate.isGenerating}
                >
                    {generate.isDone ? <Check className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                    {generate.isGenerating ? 'Формирую…' : 'Сформировать КП'}
                </Button>
            </BlockedHint>
            <BlockerNote reason={generate.blocker} needsRequisites={generate.needsRequisites} />
            {generate.error ? <p className="text-xs text-destructive">{generate.error}</p> : null}
            {generate.isQueued ? (
                <p className="text-xs text-muted-foreground">
                    КП формируется и появится в сделке, счёт придёт вместе с ним, если вы его запросили.
                </p>
            ) : null}
            <DocumentLinks warnings={generate.warnings} links={generate.links} />
            <PresentationGateDialog gate={gate} />
        </div>
    );
};
