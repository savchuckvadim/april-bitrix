import { afterEach, describe, expect, it, vi } from 'vitest';
import { imagePreloader } from '@/modules/app/lib/utills/image-preload';
import { STATIC_ASSET_VERSION } from '@/modules/app/lib/utills/static-asset';
import { FLOW_SHOWCASE_IMAGES } from './flow-progress';
import {
    getFlowShowcaseUrl,
    isFlowShowcaseReady,
    preloadFlowShowcase,
} from './flow-showcase-preload';

describe('предзагрузка витрины', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('адрес картинки — с версией под долгий кэш', () => {
        expect(getFlowShowcaseUrl({ src: '/process/a.webp' })).toBe(
            `/process/a.webp?v=${STATIC_ASSET_VERSION}`,
        );
    });

    it('грузит все кадры по тем же адресам, что рисует <img>', () => {
        const preloadAll = vi
            .spyOn(imagePreloader, 'preloadAll')
            .mockImplementation(() => undefined);

        preloadFlowShowcase();

        expect(preloadAll).toHaveBeenCalledWith(
            FLOW_SHOWCASE_IMAGES.map(getFlowShowcaseUrl),
        );
    });

    it('готовность спрашивает по тому же адресу', () => {
        const isReady = vi
            .spyOn(imagePreloader, 'isReady')
            .mockReturnValue(true);
        const image = FLOW_SHOWCASE_IMAGES[0]!;

        expect(isFlowShowcaseReady(image)).toBe(true);
        expect(isReady).toHaveBeenCalledWith(getFlowShowcaseUrl(image));
    });
});
