import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IMMUTABLE_STATIC_DIRS } from '@/modules/app/lib/utills/static-asset';
import {
    FLOW_SHOWCASE_IMAGES,
    FLOW_SHOWCASE_INTERVAL_MS,
    FLOW_SHOWCASE_START_MS,
    FlowShowcaseImage,
    getFlowShowcaseImage,
} from './flow-progress';

const PUBLIC_DIR = resolve(__dirname, '../../../../public');
const at = (frame: number) =>
    FLOW_SHOWCASE_START_MS + frame * FLOW_SHOWCASE_INTERVAL_MS;
const only =
    (...ready: FlowShowcaseImage[]) =>
    (image: FlowShowcaseImage) =>
        ready.includes(image);

describe('витрина: файлы', () => {
    it.each(FLOW_SHOWCASE_IMAGES)('$src — есть в public/ и под долгим кэшем', image => {
        expect(existsSync(resolve(PUBLIC_DIR, `.${image.src}`))).toBe(true);
        expect(
            IMMUTABLE_STATIC_DIRS.some(dir => image.src.startsWith(`${dir}/`)),
        ).toBe(true);
    });
});

describe('getFlowShowcaseImage', () => {
    const [first, second, third] = FLOW_SHOWCASE_IMAGES;

    it('короткое ожидание — без кадра', () => {
        expect(getFlowShowcaseImage(FLOW_SHOWCASE_START_MS - 1)).toBeNull();
    });

    it('всё загружено — кадры по очереди, по кругу', () => {
        expect(getFlowShowcaseImage(at(0))).toBe(first);
        expect(getFlowShowcaseImage(at(1))).toBe(second);
        expect(getFlowShowcaseImage(at(FLOW_SHOWCASE_IMAGES.length))).toBe(
            first,
        );
    });

    it('свой кадр не загружен — следующий готовый', () => {
        expect(getFlowShowcaseImage(at(0), only(third!))).toBe(third);
    });

    it('готовый ищется по кругу, с начала списка', () => {
        const last = FLOW_SHOWCASE_IMAGES.length - 1;
        expect(getFlowShowcaseImage(at(last), only(first!))).toBe(first);
    });

    it('ничего не загружено — кадра нет (пустой рамки нет)', () => {
        expect(getFlowShowcaseImage(at(0), () => false)).toBeNull();
    });
});
