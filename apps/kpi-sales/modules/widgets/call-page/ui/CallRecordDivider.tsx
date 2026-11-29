import {
    recordDividerLabel,
    type CallPageConversationRecord,
} from '@/modules/entities/call-page';

/**
 * Разделитель между записями разговора в расшифровке: «Запись 2 · перезвон
 * через 5 мин»; у записи без звука — ещё «записи нет».
 */
export const CallRecordDivider = ({
    record,
}: {
    record: CallPageConversationRecord;
}) => (
    <li className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" aria-hidden />
        <span className="shrink-0">{recordDividerLabel(record)}</span>
        <span className="h-px flex-1 bg-border" aria-hidden />
    </li>
);
