import { describe, expect, it } from 'vitest';
import { createInitialStatePlanItems } from '@/modules/entities/EventPlan/lib/sevice/plan-service-util';
import { parseTaskTitle } from '../task-title';

const EVENT_TYPES = createInitialStatePlanItems();
const parse = (title: string, isSignal = false) =>
    parseTaskTitle(title, EVENT_TYPES, isSignal);

describe('parseTaskTitle: событие по заголовку задачи', () => {
    it.each([
        ['Информация: счёт', 'info', 'Информация', 'счёт'],
        [
            'Информационный звонок Гарант: новости',
            'info_garant',
            'Информационный звонок Гарант',
            'новости',
        ],
        ['Обучение: поиск', 'edu', 'Обучение', 'поиск'],
        [
            'Обучение Первичное: вводное',
            'edu_first',
            'Обучение Первичное',
            'вводное',
        ],
        ['Презентация: блок', 'presentation', 'Презентация', 'блок'],
        ['Документы: акт', 'call_doc', 'Документы', 'акт'],
        ['Дебиторка: оплата', 'call_collect', 'Дебиторка', 'оплата'],
        ['Сервисный сигнал: риск', 'signal', 'Сервисный сигнал', 'риск'],
    ])('%s → %s', (title, eventType, type, name) => {
        expect(parse(title)).toEqual({ eventType, type, name });
    });

    it('тип ищем только до двоеточия', () => {
        expect(parse('Звонок: Презентация нового блока')).toEqual({
            eventType: 'event',
            type: 'Звонок',
            name: 'Презентация нового блока',
        });
    });

    it('незнакомый заголовок остаётся целиком', () => {
        expect(parse('Перезвонить бухгалтеру: срочно')).toEqual({
            eventType: 'event',
            type: 'Звонок',
            name: 'Перезвонить бухгалтеру: срочно',
        });
    });

    it('задача из группы сигналов — сигнал при любом заголовке', () => {
        expect(parse('(5) ООО «Ромашка» (12)', true)).toEqual({
            eventType: 'signal',
            type: 'Сервисный сигнал',
            name: '(5) ООО «Ромашка» (12)',
        });
    });
});
