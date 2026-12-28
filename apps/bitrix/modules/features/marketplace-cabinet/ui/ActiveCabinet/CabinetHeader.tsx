import { ToneBadge } from '@workspace/april-ui/badges';

interface CabinetHeaderProps {
    domain?: string;
    userName?: string;
    organization?: string;
}

/** Шапка кабинета: приветствие, портал, организация и состояние связи. */
export const CabinetHeader = ({
    domain,
    userName,
    organization,
}: CabinetHeaderProps) => (
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
            <h1 className="text-2xl font-bold text-foreground">April</h1>
            <p className="mt-1 text-muted-foreground">
                {userName ? `Здравствуйте, ${userName}! ` : ''}
                Здесь видно, что стоит на портале, и настраиваются доступ с
                сайта и Telegram.
            </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
            {domain && <ToneBadge tone="muted">{domain}</ToneBadge>}
            {organization && <ToneBadge tone="muted">{organization}</ToneBadge>}
            <ToneBadge tone="success">Подключение активно</ToneBadge>
        </div>
    </header>
);
