'use client';

import { ArrowLeft } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@workspace/ui/components/tabs';
import { BuildSummary } from '@/modules/features/build-summary';
import {
    InvoiceOptions,
    OfferGenerateButton,
    RecipientFields,
} from '@/modules/features/offer-form';
import { ProviderSelect } from '@/modules/features/provider-select';
import { ZakupkiCard } from '@/modules/features/zakupki-offer';
import {
    OFFER_DOCUMENT_FORMAT,
    OfferDocumentFormatSwitch,
    OfferPdfGenerateButton,
    OfferPdfPreviewPanelLoadable,
    OfferPdfTemplateCard,
    OfferWordLetterCard,
    useOfferPdfDocument,
} from '@/modules/entities/offer-pdf';
import {
    WordTemplateMenu,
    WordTemplatePdfPreviewPanelLoadable,
} from '@/modules/entities/offer-template-word';
import { Screen, ScreenSplit } from '@/modules/shared';
import { useOfferDocumentTabs } from '../hooks/use-offer-document-tabs';

export interface OfferDocumentScreenBodyProps {
    zakupkiEnabled: boolean;
    toHub: () => void;
}

/**
 * Экран КП: на месте заголовка — как собрать КП (Word-шаблон или встроенный
 * PDF) и «К документам». Под ним счёт (виден на всех вкладках), ниже вкладки
 * «Настройка» (оформление: шаблон, стиль, письмо с «Кому»), «Превью» — превью
 * собирается при открытии вкладки — и «3 КП для торгов», когда они включены.
 * Справа — поставщик, свёрнутая сводка сборки и «Сформировать».
 */
export const OfferDocumentScreenBody = ({
    zakupkiEnabled,
    toHub,
}: OfferDocumentScreenBodyProps) => {
    const { format } = useOfferPdfDocument();
    const isPdf = format === OFFER_DOCUMENT_FORMAT.PDF;
    const tabs = useOfferDocumentTabs(isPdf);

    return (
        <Screen>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <OfferDocumentFormatSwitch />
                <Button variant="ghost" onClick={toHub}>
                    <ArrowLeft aria-hidden />К документам
                </Button>
            </div>
            <ScreenSplit
                aside={
                    <>
                        <ProviderSelect />
                        <SectionCard
                            title="Сборка"
                            tone="complect"
                            accent
                            footer={
                                isPdf ? (
                                    <OfferPdfGenerateButton />
                                ) : (
                                    <OfferGenerateButton />
                                )
                            }
                        >
                            <BuildSummary collapsible />
                        </SectionCard>
                    </>
                }
            >
                <div className="flex flex-col gap-4">
                    {/* счёт важнее оформления: сразу под шапкой, на всех вкладках */}
                    <InvoiceOptions />
                    <Tabs
                        value={tabs.tab}
                        onValueChange={tabs.select}
                        className="gap-4"
                    >
                        <TabsList>
                            <TabsTrigger value="setup">Настройка</TabsTrigger>
                            <TabsTrigger value="preview">
                                Превью
                                {tabs.previewStale ? (
                                    <span
                                        aria-label="превью устарело"
                                        className="ml-1 size-1.5 rounded-full bg-warning"
                                    />
                                ) : null}
                            </TabsTrigger>
                            {zakupkiEnabled ? (
                                <TabsTrigger value="zakupki">3 КП для торгов</TabsTrigger>
                            ) : null}
                        </TabsList>
                        <TabsContent
                            value="setup"
                            className="flex flex-col gap-4"
                        >
                            {isPdf ? (
                                <OfferPdfTemplateCard letterRecipient={<RecipientFields />} />
                            ) : (
                                <>
                                    <WordTemplateMenu isWord />
                                    <OfferWordLetterCard recipient={<RecipientFields />} />
                                </>
                            )}
                        </TabsContent>
                        <TabsContent value="preview">
                            <SectionCard
                                title="Превью PDF"
                                description={
                                    isPdf
                                        ? 'Так будет выглядеть документ. Меняйте настройки — превью пересоберётся.'
                                        : 'Как КП будет выглядеть по выбранному шаблону. После правок в шаблоне, получателе или счёте соберётся заново.'
                                }
                                tone="complect"
                            >
                                {isPdf ? (
                                    <OfferPdfPreviewPanelLoadable />
                                ) : (
                                    <WordTemplatePdfPreviewPanelLoadable />
                                )}
                            </SectionCard>
                        </TabsContent>
                        {/* «3 КП» собираются в Word сами по себе: от способа сборки основного КП вкладка не зависит */}
                        {zakupkiEnabled ? (
                            <TabsContent value="zakupki">
                                <ZakupkiCard />
                            </TabsContent>
                        ) : null}
                    </Tabs>
                </div>
            </ScreenSplit>
        </Screen>
    );
};
