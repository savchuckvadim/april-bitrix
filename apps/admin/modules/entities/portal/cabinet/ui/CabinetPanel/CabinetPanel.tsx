'use client';

import { SectionCard } from '@workspace/april-ui';
import { CABINET_GUIDE_PATH } from '@/modules/entities/cabinet-guide';
import { GuideLink } from '@/modules/shared/ui/guide';
import { CABINET_TEXT as TEXT } from '../../consts/cabinet.const';
import { useCabinetCard } from '../../lib/hooks/use-cabinet';
import { CabinetClientBlock } from './components/CabinetClientBlock';
import { CabinetAppBlock } from './components/CabinetAppBlock';
import { CabinetBitrixAppBlock } from './components/CabinetBitrixAppBlock';
import { CabinetMembersBlock } from './components/CabinetMembersBlock';
import { CabinetPeopleSummary } from './components/CabinetPeopleSummary';
import { CabinetTelegramList } from './components/CabinetTelegramList';

interface CabinetPanelProps {
    portalId: number;
}

/**
 * Раздел «Кабинет» карточки портала: организация, приложение April, люди и
 * Telegram. Здесь у людей только учётки кабинета — и форма доступа для того,
 * кого нет в Битрикс24; роли, рассылки и сотрудники — в разделе «Сотрудники».
 */
export const CabinetPanel = ({ portalId }: CabinetPanelProps) => {
    const { data: card, isLoading } = useCabinetCard(portalId);

    if (isLoading) {
        return <p className="text-sm text-muted-foreground">{TEXT.loading}</p>;
    }
    // Не удалось только перечитать — остаёмся на прежних данных: на экране
    // может быть выпущенная ссылка, которую ещё не скопировали.
    if (!card) {
        return <p className="text-sm text-destructive">{TEXT.loadError}</p>;
    }

    return (
        <SectionCard title={TEXT.title} description={TEXT.description}>
            <div className="flex flex-col gap-6">
                <GuideLink link={{ title: TEXT.guideLink, href: CABINET_GUIDE_PATH }} />
                <CabinetClientBlock card={card} />

                <div className="border-t pt-4">
                    <CabinetAppBlock portalId={portalId} app={card.app} />
                </div>

                <div className="border-t pt-4">
                    <CabinetBitrixAppBlock portalId={portalId} />
                </div>

                <div className="border-t pt-4">
                    <CabinetPeopleSummary
                        portalId={portalId}
                        members={card.members}
                    />
                </div>

                <div className="border-t pt-4">
                    <CabinetMembersBlock card={card} />
                </div>

                <div className="border-t pt-4">
                    <CabinetTelegramList
                        portalId={portalId}
                        bindings={card.telegram}
                    />
                </div>
            </div>
        </SectionCard>
    );
};
