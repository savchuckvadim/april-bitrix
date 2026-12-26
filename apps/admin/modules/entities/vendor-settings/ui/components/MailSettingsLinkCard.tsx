import { SectionCard } from '@workspace/april-ui/surfaces';
import { MAIL_SETTINGS_PATH } from '@/modules/entities/mail-settings/consts/mail-routes.const';
import { GuideLink } from '@/modules/shared/ui/guide';
import { MAIL_LINK_TEXT as TEXT } from '../../model';

/** Вместо группы «Почта»: где теперь настраиваются исходящие письма. */
export const MailSettingsLinkCard = () => (
    <SectionCard title={TEXT.title} description={TEXT.description}>
        <GuideLink link={{ title: TEXT.open, href: MAIL_SETTINGS_PATH }} />
    </SectionCard>
);
