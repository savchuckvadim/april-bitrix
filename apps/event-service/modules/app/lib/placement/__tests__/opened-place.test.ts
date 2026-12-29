import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getOpenedPlace } from '../opened-place';

const bitrix = vi.hoisted(() => ({ getService: vi.fn() }));

vi.mock('@workspace/bitrix', () => ({ Bitrix: bitrix }));

const openedFrom = (placement: { placement: string } | null) => ({
    api: { getPlacement: () => placement },
});

describe('getOpenedPlace', () => {
    beforeEach(() => bitrix.getService.mockReset());

    it('связи с Битриксом ещё нет — место неизвестно', () => {
        expect(getOpenedPlace()).toBe('');
    });

    it('во фрейме — то место, которое назвал Битрикс', () => {
        bitrix.getService.mockReturnValue(
            openedFrom({ placement: 'TASK_VIEW_TAB' }),
        );
        expect(getOpenedPlace()).toBe('TASK_VIEW_TAB');
    });

    it('вне фрейма — место для разработки', () => {
        bitrix.getService.mockReturnValue(openedFrom(null));
        expect(getOpenedPlace()).toBe('CRM_COMPANY_DETAIL_TAB');
    });
});
