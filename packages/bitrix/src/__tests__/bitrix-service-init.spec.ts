/**
 * `BitrixService.init()` поднимает каждый объявленный сервис. Забытый вызов
 * типы не ловят: поле объявлено с «!», падает только обращение к нему в
 * приложении. Так `rpaStage` пустовал с 25.10.2026 по 02.01.2027, и повторный
 * отчёт о поставке заводил вторую заявку.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BitrixService } from '../bitrix.service';
import { BitrixBaseApi } from '../core/base/bitrix-base-api';
import type { IBXUser } from '../domain/interfaces/bitrix.interface';

const USER = { ID: 1 } as IBXUser;

/** Приватные `initXxx` сервиса: типами наружу не отдаются, вызываются из `init` */
type Initializers = Record<string, () => void>;

const initializerNames = (): string[] =>
    Object.getOwnPropertyNames(BitrixService.prototype).filter(name =>
        /^init[A-Z]/.test(name),
    );

describe('BitrixService.init', () => {
    beforeEach(() => {
        vi.spyOn(BitrixBaseApi.prototype, 'init').mockResolvedValue(undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('вызывает каждый initXxx', async () => {
        const prototype = BitrixService.prototype as unknown as Initializers;
        const spies = initializerNames().map(name => ({
            name,
            spy: vi.spyOn(prototype, name),
        }));

        await new BitrixService().init('portal.bitrix24.ru', USER);

        expect(spies.length).toBeGreaterThan(20);
        expect(
            spies
                .filter(({ spy }) => spy.mock.calls.length === 0)
                .map(({ name }) => name),
        ).toEqual([]);
    });

    it('ни один пакетный сервис не остаётся пустым', async () => {
        const service = new BitrixService();

        await service.init('portal.bitrix24.ru', USER);

        const empty = Object.entries(service.batch)
            .filter(([, batchService]) => !batchService)
            .map(([name]) => name);
        expect(empty).toEqual([]);
    });
});
