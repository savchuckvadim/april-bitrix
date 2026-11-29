import {
    conversationNote,
    type CallPageConversation,
} from '@/modules/entities/call-page';

/**
 * Пояснение в шапке разговора из нескольких записей: сколько записей и,
 * если пришли по ссылке на раннюю запись, какая из них была открыта.
 */
export const CallConversationNote = ({
    conversation,
}: {
    conversation: CallPageConversation;
}) => {
    const note = conversationNote(conversation);
    return (
        <div className="space-y-0.5 text-sm text-muted-foreground">
            <p>{note.title}</p>
            {note.opened && <p>{note.opened}</p>}
        </div>
    );
};
