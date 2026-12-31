'use client';

import { Check, ExternalLink, Truck } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { HandoverAction } from '@/modules/features/service-handover';
import { BlockedHint } from '@/modules/shared/ui/BlockedHint/BlockedHint';
import { BlockerNote } from '@/modules/shared/ui/BlockerNote/BlockerNote';
import { useSupplyGenerate } from '../hooks/use-supply-generate';
import { SupplyProcessWarnings } from './SupplyProcessWarnings';

/** «Сформировать отчёт»: процесс поставки по галке, блокер, незаполненное, результат, передача в отдел сервиса. */
export const SupplyReportGenerateButton = () => {
    const generate = useSupplyGenerate();
    // незаполненное не мешает собрать отчёт — на его месте будут пустые строки
    const missingHint =
        !generate.blocker && generate.missing.length
            ? `Не заполнено (в отчёте останутся пустые места): ${generate.missing.join('; ')}`
            : null;

    return (
        <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm">
                <Checkbox
                    checked={generate.needProcess}
                    onCheckedChange={checked => generate.setNeedProcess(checked === true)}
                />
                Запустить процесс поставки
            </label>
            {generate.processNote ? (
                <p className="text-xs text-muted-foreground">{generate.processNote}</p>
            ) : null}
            <BlockedHint reason={generate.blocker}>
                <Button
                    className="w-full"
                    onClick={() => void generate.run()}
                    disabled={Boolean(generate.blocker) || generate.isGenerating}
                >
                    {generate.isDone ? <Check className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
                    {generate.isGenerating ? 'Формирую…' : 'Сформировать отчёт'}
                </Button>
            </BlockedHint>
            <BlockerNote reason={generate.blocker} />
            {generate.variantsNote ? <p className="text-xs text-warning">{generate.variantsNote}</p> : null}
            {missingHint ? <p className="text-xs text-muted-foreground">{missingHint}</p> : null}
            {generate.error ? <p className="text-xs text-destructive">{generate.error}</p> : null}
            {generate.isDone && generate.createdRpaId ? (
                <p className="text-xs text-muted-foreground">Заявка RPA № {generate.createdRpaId}</p>
            ) : null}
            {generate.warnings.length ? (
                <SupplyProcessWarnings warnings={generate.warnings} onDeal={generate.toDeal} />
            ) : null}
            {generate.isDone && generate.link ? (
                <a
                    href={generate.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline"
                >
                    <ExternalLink className="h-3 w-3" />
                    {generate.linkLabel}
                </a>
            ) : null}
            <HandoverAction handover={generate.handover} />
        </div>
    );
};
