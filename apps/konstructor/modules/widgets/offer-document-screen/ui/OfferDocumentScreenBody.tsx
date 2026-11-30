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
    OfferGenerateButton,
    OfferParties,
    OfferPartiesSummary,
} from '@/modules/features/offer-form';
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
import { Screen, ScreenHeader, ScreenSplit } from '@/modules/shared';
import { useOfferDocumentTabs } from '../hooks/use-offer-document-tabs';

export interface OfferDocumentScreenBodyProps {
    zakupkiEnabled: boolean;
    toHub: () => void;
}

/**
 * Экран КП: сверху — как собрать КП (Word-шаблон или встроенный PDF), под ним
 * «Кому» и «От кого и счёт» (видны на обеих вкладках), ниже вкладки
 * «Настройка» (оформление: шаблон, стиль, письмо) и «Превью» — превью
 * собирается при открытии вкладки. Справа — сводка сборки, короткая сводка
 * «Кому / От кого / Счёт» и «Сформировать».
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
            <ScreenHeader
                title="Коммерческое предложение"
                description={
                    isPdf
                        ? 'Кому и от кого идёт КП и нужен ли счёт — наверху. Стиль и письмо — во вкладке «Настройка». Превью обновляется само: проверьте и сформируйте файл.'
                        : 'Кому и от кого идёт КП и нужен ли счёт — наверху. Word-шаблон — во вкладке «Настройка». Проверьте превью и сформируйте документ в сделку.'
                }
                actions={
                    <Button variant="ghost" onClick={toHub}>
                        <ArrowLeft aria-hidden />К документам
                    </Button>
                }
            />
            <ScreenSplit
                aside={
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
                        <BuildSummary />
                        <OfferPartiesSummary />
                    </SectionCard>
                }
            >
                <div className="flex flex-col gap-4">
                    {/* способ сборки решает, что вообще настраивать и что превьюить, — над вкладками */}
                    <OfferDocumentFormatSwitch />
                    {/* кому, от кого и счёт важнее оформления: сразу под переключателем, на обеих вкладках */}
                    <OfferParties />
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
                        </TabsList>
                        <TabsContent
                            value="setup"
                            className="flex flex-col gap-4"
                        >
                            {isPdf ? (
                                <OfferPdfTemplateCard />
                            ) : (
                                <>
                                    <WordTemplateMenu isWord />
                                    <OfferWordLetterCard />
                                </>
                            )}
                            {/* «3 КП» собираются в Word сами по себе: от способа сборки основного КП блок не зависит */}
                            {zakupkiEnabled ? <ZakupkiCard /> : null}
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
                    </Tabs>
                </div>
            </ScreenSplit>
        </Screen>
    );
};
