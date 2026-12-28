import { SectionCard } from '@workspace/april-ui';

/**
 * «Подписка и оплаты» СКРЫТА до модерации Маркета.
 *
 * Причина: расчёты идут по прямому договору на услуги внешнего сервиса
 * April, а любые упоминания оплат/подписок ВНУТРИ приложения модерация
 * читает как встроенную монетизацию мимо биллинга Битрикса.
 * TODO(этап 7): вернуть вместе с LicenseService (app.info/ONAPPPAYMENT),
 * переформулировав как «статус договора на внешний сервис».
 */
const SHOW_SUBSCRIPTION_SECTION = false;

export const SubscriptionCard = () =>
    SHOW_SUBSCRIPTION_SECTION ? (
        <SectionCard
            title="Подписка и оплаты"
            description="Расчёты — по прямому договору с April"
        >
            <p className="text-sm text-muted-foreground">
                Раздел в разработке. Здесь появятся статус договора, срок
                действия и история оплат.
            </p>
        </SectionCard>
    ) : null;
