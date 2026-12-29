interface MarkdownImageProps {
    src: string;
    /** Что на снимке — и подпись под ним, и замена, если не загрузился. */
    alt: string;
}

/** Снимок экрана в инструкции: с подписью, по нажатию — в полный размер. */
export const MarkdownImage = ({ src, alt }: MarkdownImageProps) => (
    <figure className="max-w-3xl space-y-1">
        <a href={src} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element -- статичный снимок из public: размеры у каждого свои, оптимизатор не нужен */}
            <img
                src={src}
                alt={alt}
                loading="lazy"
                className="h-auto max-w-full rounded-md border"
            />
        </a>
        {alt && (
            <figcaption className="text-xs text-muted-foreground">
                {alt}
            </figcaption>
        )}
    </figure>
);
