'use client';

import { Check, FileText } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { DocumentLinks } from '@/modules/shared/ui/DocumentLinks/DocumentLinks';
import { RequisitesLink } from '@/modules/shared/ui/RequisitesLink/RequisitesLink';
import { useOfferGenerate } from '../hooks/use-offer-generate';

/**
 * «Сформировать КП»: блокер (если он снимается в реквизитах — со ссылкой туда),
 * результат (очередь или ссылки).
 */
export const OfferGenerateButton = () => {
    const generate = useOfferGenerate();

    return (
        <div className="flex flex-col gap-2">
            <Button
                className="w-full"
                onClick={() => void generate.run()}
                disabled={Boolean(generate.blocker) || generate.isGenerating}
            >
                {generate.isDone ? <Check className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                {generate.isGenerating ? 'Формирую…' : 'Сформировать КП'}
            </Button>
            {generate.blocker ? <p className="text-xs text-muted-foreground">{generate.blocker}</p> : null}
            {generate.needsRequisites ? <RequisitesLink /> : null}
            {generate.error ? <p className="text-xs text-destructive">{generate.error}</p> : null}
            {generate.isQueued ? (
                <p className="text-xs text-muted-foreground">
                    КП формируется и появится в сделке, счёт придёт вместе с ним, если вы его запросили.
                </p>
            ) : null}
            <DocumentLinks warnings={generate.warnings} links={generate.links} />
        </div>
    );
};
