interface CallQuoteProps {
    quote: string | null | undefined;
    /**
     * Подпись над цитатой («Ближайшее место в разговоре:») — у невыполненного
     * пункта цитата не доказательство; null — без подписи.
     */
    caption: string | null;
}

/** Цитата пункта или критерия, приглушённо; цитаты нет — ничего. */
export const CallQuote = ({ quote, caption }: CallQuoteProps) => {
    if (!quote) return null;
    return (
        <p className="break-words text-muted-foreground">
            {caption && <span className="block text-xs">{caption}</span>}«{quote}»
        </p>
    );
};
