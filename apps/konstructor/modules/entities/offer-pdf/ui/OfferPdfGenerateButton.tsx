'use client';

import { Check, FileText } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { BlockedHint } from '@/modules/shared/ui/BlockedHint/BlockedHint';
import { BlockerNote } from '@/modules/shared/ui/BlockerNote/BlockerNote';
import { DocumentLinks } from '@/modules/shared/ui/DocumentLinks/DocumentLinks';
import { isRequisitesBlocker } from '../../offer-document';
import { useOfferPdfDocument } from '../model/OfferPdfDocumentContext';

/**
 * «Сформировать PDF»: причина блокировки (в том числе обязательный тип
 * клиента и ИНН для счёта — со ссылкой на реквизиты) в подсказке кнопки и
 * плашкой под ней, результат — предупреждения бэка и ссылки на все файлы КП и
 * счетов.
 */
export const OfferPdfGenerateButton = () => {
    const { generateBlocker, generate, outcome, runGenerate } = useOfferPdfDocument();
    const isGenerating = generate.status === 'generating';
    const needsRequisites = isRequisitesBlocker(generateBlocker);

    return (
        <div className="flex flex-col gap-2">
            <BlockedHint reason={generateBlocker} needsRequisites={needsRequisites}>
                <Button
                    className="w-full"
                    onClick={() => void runGenerate()}
                    disabled={Boolean(generateBlocker) || isGenerating}
                >
                    {generate.status === 'done' ? <Check className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                    {isGenerating ? 'Формирую…' : 'Сформировать PDF'}
                </Button>
            </BlockedHint>
            <BlockerNote reason={generateBlocker} needsRequisites={needsRequisites} />
            {generate.error ? <p className="text-xs text-destructive">{generate.error}</p> : null}
            {outcome ? <DocumentLinks warnings={outcome.warnings} links={outcome.links} /> : null}
            {generate.result?.savedToDeal ? (
                <p className="text-xs text-muted-foreground">Файл прикреплён к сделке и отмечен в её истории.</p>
            ) : null}
            {generate.result?.dealMessage ? (
                <p className="text-xs text-warning">{generate.result.dealMessage}</p>
            ) : null}
            {generate.result?.missingAssets?.length ? (
                <p className="text-xs text-warning">
                    Документ собран без оформления стиля: на сервере нет его картинок или логотипа. Сообщите
                    администратору.
                </p>
            ) : null}
        </div>
    );
};
