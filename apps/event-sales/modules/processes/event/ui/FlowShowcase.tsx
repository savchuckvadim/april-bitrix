'use client';

import { FC } from 'react';
import { FlowShowcaseImage } from '../lib/flow-progress';
import { getFlowShowcaseUrl } from '../lib/flow-showcase-preload';

interface FlowShowcaseProps {
    image: FlowShowcaseImage | null;
}

/**
 * Кадр-заставка на время ожидания очереди.
 *
 * Обычный `<img>`, а не `next/image`: приложение живёт под basePath `/sales`
 * во фрейме портала, и оптимизатор (`/_next/image?url=…`) там не доезжает —
 * картинки лежали в `public`, а на экране не появлялись. Адрес собирает
 * `getFlowShowcaseUrl` (basePath + версия под долгий кэш) — тот же, что у
 * предзагрузки, поэтому картинка берётся из памяти. Сюда приходят только уже
 * загруженные кадры (см. `getFlowShowcaseImage`): без `loading="lazy"`,
 * иначе браузер отложил бы даже готовую картинку.
 *
 * `key` по src нужен, чтобы React перемонтировал картинку на смене кадра —
 * иначе анимация появления проиграется один раз и больше не повторится.
 * Место под картинку зарезервировано всегда: без этого экран прыгает, когда
 * первый кадр появляется через полторы секунды.
 */
export const FlowShowcase: FC<FlowShowcaseProps> = ({ image }) => (
    <div className="relative h-40 w-full">
        {image && (
            // eslint-disable-next-line @next/next/no-img-element -- см. коммент выше
            <img
                key={image.src}
                src={getFlowShowcaseUrl(image)}
                alt=""
                aria-hidden
                decoding="async"
                className="absolute inset-0 size-full rounded-lg border border-border object-contain opacity-90 shadow-sm duration-700 animate-in fade-in zoom-in-95 motion-reduce:animate-none"
            />
        )}
    </div>
);
