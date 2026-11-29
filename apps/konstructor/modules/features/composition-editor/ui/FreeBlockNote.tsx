export interface FreeBlockNoteProps {
    note: string | null;
}

/** Подпись бесплатного блока справа от названия, например «входит в Правовой консалтинг». */
export const FreeBlockNote = ({ note }: FreeBlockNoteProps) =>
    note ? (
        <span className="ml-auto shrink-0 pl-2 text-[0.6875rem] leading-none text-muted-foreground">{note}</span>
    ) : null;
