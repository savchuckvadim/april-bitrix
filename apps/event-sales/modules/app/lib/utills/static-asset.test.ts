import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    IMMUTABLE_STATIC_DIRS,
    STATIC_ASSET_VERSION,
    getStaticAssetUrl,
} from './static-asset';

describe('getStaticAssetUrl', () => {
    it('добавляет версию — при замене файла меняется адрес', () => {
        expect(getStaticAssetUrl('/process/error-img.webp')).toBe(
            `/process/error-img.webp?v=${STATIC_ASSET_VERSION}`,
        );
    });
});

describe('долгий кэш в next.config', () => {
    const config = readFileSync(
        resolve(__dirname, '../../../../next.config.ts'),
        'utf8',
    );

    it.each(IMMUTABLE_STATIC_DIRS)(
        '%s — в headers() с immutable на год',
        dir => {
            expect(config).toContain(`'${dir}/:path*'`);
        },
    );

    it('значение заголовка — public, max-age=31536000, immutable', () => {
        expect(config).toContain("'public, max-age=31536000, immutable'");
    });
});
