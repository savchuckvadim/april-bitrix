import { describe, expect, it } from 'vitest';
import { toGroupRows } from '@/modules/entities/pbx/group/lib/utils/group-monitoring';
import { bitrixFieldEntityOf } from './setting-bitrix-fields';
import { isBitrixGroupsPick, toGroupPickItems } from './setting-bitrix-groups';
import { dealStagePickModeOf } from './setting-deal-stages';
import { isEmployeePick } from './setting-employees';

describe('setting-bitrix-groups: настройка-группы портала', () => {
    it('каждый вид выбора узнаёт только своё поле', () => {
        const owners = (pick: string) => [
            isBitrixGroupsPick(pick),
            isEmployeePick(pick),
            dealStagePickModeOf(pick) !== null,
            bitrixFieldEntityOf(pick) !== null,
        ];
        expect(owners('bitrix-groups')).toEqual([true, false, false, false]);
        expect(owners('bitrix-users')).toEqual([false, true, false, false]);
        expect(owners('bitrix-user')).toEqual([false, true, false, false]);
        expect(owners('bitrix-deal-stages')).toEqual([
            false,
            false,
            true,
            false,
        ]);
        expect(owners('bitrix-deal-fields')).toEqual([
            false,
            false,
            false,
            true,
        ]);
        // Вид, которого этот фронт ещё не знает, — обычное поле ввода.
        expect(owners('bitrix-new')).toEqual([false, false, false, false]);
    });

    it('в списке — только группы, которые есть в Битриксе', () => {
        const rows = toGroupRows({
            merged: [
                {
                    bitrixId: 45,
                    p: { id: 1, bitrixId: 45, group: 'service' },
                    bx: { ID: '45', NAME: 'Звонки Сервис' },
                },
            ],
            portalWithoutMerged: [{ id: 2, bitrixId: 7, title: 'Удалённая' }],
            bitrixWithoutMerged: [{ ID: '9', NAME: 'Сервисные сигналы' }],
        });
        expect(toGroupPickItems(rows)).toEqual([
            { id: '45', name: 'Звонки Сервис' },
            { id: '9', name: 'Сервисные сигналы' },
        ]);
    });
});
