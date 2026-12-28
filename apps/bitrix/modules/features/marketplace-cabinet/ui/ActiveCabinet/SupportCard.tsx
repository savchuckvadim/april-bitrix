import { SectionCard } from '@workspace/april-ui';
import { SUPPORT_EMAIL, SUPPORT_PAGE_URL } from '../../consts/support.const';

/** Куда написать, если что-то не работает. */
export const SupportCard = () => (
    <SectionCard title="Поддержка">
        <p className="text-sm text-muted-foreground">
            Вопросы по подключению и работе приложения — на {SUPPORT_EMAIL}.
        </p>
        <a
            href={SUPPORT_PAGE_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
        >
            Контакты и поддержка
        </a>
    </SectionCard>
);
