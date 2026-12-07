import { describe, expect, it } from 'vitest';
import type { CallPageCheckpointDto } from '@/modules/entities/call-page';
import { methodologyGroupMark, methodologyGroups } from '../call-methodology-groups';
import { goalCheckpoints, goalGroups, goalMethodology } from './call-goal.fixtures';
import { checkpoint, methodology } from './call-page-view.fixtures';

/*
 * Пункты по группам: порядок сервера, «Прочие пункты» последними, у группы —
 * отметка состояния, с числами только если портал их не выключил.
 */

describe('methodologyGroups — порядок и состав групп', () => {
    it('групп нет — null (список, как раньше)', () => {
        expect(methodologyGroups(methodology())).toBeNull();
        expect(methodologyGroups(methodology({ groups: [] }))).toBeNull();
    });

    it('группы по порядку сервера; без названия и без группы — «Прочие пункты» последней', () => {
        const groups = methodologyGroups(goalMethodology());
        expect(groups?.map(group => [group.title, group.checkpoints.map(item => item.title)])).toEqual([
            ['Выяснение задач', ['Выяснил рабочие задачи клиента', 'Назвал цену с выгодой']],
            ['Слова клиента', ['Клиент хочет работать с нами']],
            ['Прочие пункты', ['Перебивал клиента', 'Поблагодарил за время']],
        ]);
    });

    it('пункт с незнакомой группой — в «Прочих пунктах»', () => {
        const groups = methodologyGroups(
            goalMethodology({
                checkpoints: [
                    checkpoint({ title: 'В группе', group: 'needs' }),
                    checkpoint({ title: 'Сам по себе', group: 'lost' }),
                ],
            }),
        );
        expect(groups?.map(group => group.title)).toEqual(['Выяснение задач', 'Прочие пункты']);
    });

    it('все группы без названия — null (плоский список, как в полном виде)', () => {
        const untitled = goalGroups().map(group => ({ ...group, title: null }));
        expect(methodologyGroups(goalMethodology({ groups: untitled }))).toBeNull();
    });

    it('группы с названием есть, но пунктов в них нет — null', () => {
        const groups = methodologyGroups(
            goalMethodology({ checkpoints: [checkpoint({ title: 'Сам по себе' })] }),
        );
        expect(groups).toBeNull();
    });

    it('одна группа с названием и пункты без группы — группа и «Прочие пункты»', () => {
        const groups = methodologyGroups(
            goalMethodology({
                groups: [{ code: 'needs', title: 'Выяснение задач' }],
                checkpoints: [
                    checkpoint({ title: 'В группе', group: 'needs' }),
                    checkpoint({ title: 'Без группы' }),
                ],
            }),
        );
        expect(groups?.map(group => [group.title, group.checkpoints.map(item => item.title)])).toEqual([
            ['Выяснение задач', ['В группе']],
            ['Прочие пункты', ['Без группы']],
        ]);
    });

    it('группа без пунктов не показывается; все пункты в группах — «Прочих» нет', () => {
        const groups = methodologyGroups(
            goalMethodology({ checkpoints: goalCheckpoints().slice(0, 2) }),
        );
        expect(groups?.map(group => group.title)).toEqual(['Выяснение задач']);
    });

    it('повтор кода группы — одна группа', () => {
        const groups = methodologyGroups(
            goalMethodology({ groups: [...goalGroups(), { code: 'needs', title: 'Ещё раз' }] }),
        );
        expect(groups?.filter(group => group.title === 'Выяснение задач')).toHaveLength(1);
        expect(groups?.some(group => group.title === 'Ещё раз')).toBe(false);
    });

    it('ключи групп разные', () => {
        const keys = methodologyGroups(goalMethodology())?.map(group => group.key) ?? [];
        expect(new Set(keys).size).toBe(keys.length);
    });
});

describe('methodologyGroupMark — отметка группы', () => {
    const missed = (patch: Partial<CallPageCheckpointDto> = {}) =>
        checkpoint({ status: 'missed', statusTitle: 'Пропущен', ...patch });
    const error = (patch: Partial<CallPageCheckpointDto> = {}) =>
        checkpoint({ kind: 'error', ...patch });

    it('с числами — «выполнено 1 из 2» по обязательным проверкам, красная', () => {
        expect(methodologyGroupMark([checkpoint(), missed()], true)).toEqual({
            tone: 'destructive',
            text: 'выполнено 1 из 2',
        });
    });

    it('всё выполнено — зелёная', () => {
        expect(methodologyGroupMark([checkpoint(), checkpoint()], true)).toEqual({
            tone: 'success',
            text: 'выполнено 2 из 2',
        });
    });

    it('числа выключены — слова без чисел', () => {
        expect(methodologyGroupMark([checkpoint(), missed()], false)).toEqual({
            tone: 'destructive',
            text: 'есть пропуски',
        });
        expect(methodologyGroupMark([checkpoint()], false)).toEqual({
            tone: 'success',
            text: 'всё выполнено',
        });
    });

    it('найдена ошибка — «есть ошибки», красная', () => {
        expect(methodologyGroupMark([checkpoint(), error()], false)).toEqual({
            tone: 'destructive',
            text: 'всё выполнено · есть ошибки',
        });
        expect(methodologyGroupMark([error()], true)).toEqual({
            tone: 'destructive',
            text: 'есть ошибки',
        });
    });

    it('в группе только ошибки и ни одной не найдено — «ошибок нет»', () => {
        expect(methodologyGroupMark([error({ status: 'missed' })], true)).toEqual({
            tone: 'success',
            text: 'ошибок нет',
        });
    });

    it('необязательные проверки в счёт не идут', () => {
        expect(
            methodologyGroupMark([checkpoint(), missed({ mandatory: false })], true)?.text,
        ).toBe('выполнено 1 из 1');
    });

    it('спорные, непроверенные и неприменимые в счёт «из M» не идут; неприменимые — довеском', () => {
        const mark = methodologyGroupMark(
            [
                checkpoint(),
                missed({ disputed: true }),
                missed({ unchecked: true, status: 'not_applicable' }),
                checkpoint({ status: 'not_applicable' }),
                error({ disputed: true }),
            ],
            true,
        );
        expect(mark).toEqual({ tone: 'success', text: 'выполнено 1 из 1, неприменимо 1' });
    });

    it('сказать нечего — отметки нет', () => {
        expect(methodologyGroupMark([checkpoint({ mandatory: false })], true)).toBeNull();
        expect(methodologyGroupMark([], true)).toBeNull();
    });
});

describe('methodologyGroupMark — группа, где почти всё неприменимо', () => {
    const notApplicable = () =>
        checkpoint({ status: 'not_applicable', statusTitle: 'Не относится к звонку' });
    const oneDoneSixNa = [checkpoint(), ...Array.from({ length: 6 }, notApplicable)];

    it('1 выполнен + 6 неприменимо — «выполнено 1 из 1, неприменимо 6», не «всё выполнено»', () => {
        expect(methodologyGroupMark(oneDoneSixNa, true)).toEqual({
            tone: 'success',
            text: 'выполнено 1 из 1, неприменимо 6',
        });
    });

    it('без чисел — «применимое выполнено, часть неприменима», не «всё выполнено»', () => {
        expect(methodologyGroupMark(oneDoneSixNa, false)?.text).toBe(
            'применимое выполнено, часть неприменима',
        );
    });

    it('без чисел и без неприменимых — по-прежнему «всё выполнено»', () => {
        expect(methodologyGroupMark([checkpoint(), checkpoint()], false)?.text).toBe(
            'всё выполнено',
        );
    });

    it('с пропуском — счёт по применимым, красная', () => {
        const mark = methodologyGroupMark(
            [checkpoint(), checkpoint({ status: 'missed' }), notApplicable()],
            true,
        );
        expect(mark).toEqual({ tone: 'destructive', text: 'выполнено 1 из 2, неприменимо 1' });
    });

    it('применимых нет — «к звонку не применимо», нейтрально', () => {
        const expected = { tone: 'neutral', text: 'к звонку не применимо' };
        expect(methodologyGroupMark([notApplicable()], true)).toEqual(expected);
        expect(methodologyGroupMark([notApplicable(), notApplicable()], false)).toEqual(expected);
    });

    it('непроверенный из-за сбоя — не «неприменимо»', () => {
        expect(
            methodologyGroupMark([checkpoint({ status: 'not_applicable', unchecked: true })], true),
        ).toBeNull();
    });

    it('числа в группах следуют числу в сводке методики', () => {
        const withNumbers = methodologyGroups(goalMethodology());
        const withoutNumbers = methodologyGroups(
            goalMethodology({ checkpointsDone: null, checkpointsTotal: null }),
        );
        expect(withNumbers?.[0]?.mark?.text).toBe('выполнено 1 из 2');
        expect(withoutNumbers?.[0]?.mark?.text).toBe('есть пропуски');
        expect(withoutNumbers?.[2]?.mark?.text).toBe('есть ошибки');
    });
});
