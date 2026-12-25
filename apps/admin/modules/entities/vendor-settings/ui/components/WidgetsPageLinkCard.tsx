import { SectionCard } from '@workspace/april-ui/surfaces';
import { CONNECT_WIDGETS_PATH } from '@/modules/entities/connect/consts/connect-routes.const';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    settingsOutsideWidgetsPage,
    WIDGETS_LINK_TEXT as TEXT,
    type VendorSettingGroup,
} from '../../model';
import { VendorSettingField } from './VendorSettingField';

interface WidgetsPageLinkCardProps {
    group: VendorSettingGroup;
    secretMask: string;
}

/**
 * Вместо группы «Виджеты»: где теперь меняются названия, адреса и места.
 * Настройки группы, которых на странице виджетов нет, остаются здесь.
 */
export const WidgetsPageLinkCard = ({ group, secretMask }: WidgetsPageLinkCardProps) => {
    const rest = settingsOutsideWidgetsPage(group.items);
    return (
        <SectionCard title={TEXT.title} description={TEXT.description}>
            <div className="space-y-4">
                <GuideLink link={{ title: TEXT.open, href: CONNECT_WIDGETS_PATH }} />
                {rest.length > 0 && (
                    <p className="text-sm text-muted-foreground">{TEXT.rest}</p>
                )}
                {rest.map((item) => (
                    <VendorSettingField key={item.key} setting={item} secretMask={secretMask} />
                ))}
            </div>
        </SectionCard>
    );
};
