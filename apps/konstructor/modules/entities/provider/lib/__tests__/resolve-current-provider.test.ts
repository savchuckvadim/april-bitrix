import { describe, expect, it } from 'vitest';
import type { Provider } from '../../model/dto';
import { resolveCurrentProvider } from '../resolve-current-provider.util';

const provider = (id: string, name: string): Provider =>
    ({ id, name, rqId: id, domain: 'gsirk.bitrix24.ru', withTax: false }) as Provider;

const SPECIALIST = provider('1', 'Гарант-Специалист');
const IRKUTSK = provider('2', 'Гарант-Сервис Иркутск');
const YUG = provider('3', 'Гарант-Юг');
const providers = [SPECIALIST, IRKUTSK, YUG];

describe('resolveCurrentProvider: сделка → слепок → пользователь → первый', () => {
    it('поле сделки сильнее слепка и настройки пользователя', () => {
        expect(
            resolveCurrentProvider(providers, {
                dealName: 'Гарант-Юг',
                snapshot: { id: '2', name: 'Гарант-Сервис Иркутск' },
                preferredId: '1',
            })?.id,
        ).toBe('3');
    });

    it('сделка без поставщика — слепок сильнее настройки пользователя', () => {
        expect(
            resolveCurrentProvider(providers, {
                dealName: null,
                snapshot: { id: '2', name: null },
                preferredId: '1',
            })?.id,
        ).toBe('2');
    });

    it('id слепка не из списка — поставщик слепка по названию', () => {
        expect(
            resolveCurrentProvider(providers, {
                snapshot: { id: '99', name: 'Гарант-Сервис Иркутск' },
                preferredId: '1',
            })?.id,
        ).toBe('2');
    });

    it('в сделке название, которого нет в списке (переименовали), — слепок по id', () => {
        expect(
            resolveCurrentProvider(providers, {
                dealName: 'Гарант-Сервис (старое название)',
                snapshot: { id: '2', name: 'Гарант-Сервис (старое название)' },
                preferredId: '1',
            })?.id,
        ).toBe('2');
    });

    it('ни сделка, ни слепок не назвали знакомого — выбор пользователя', () => {
        expect(
            resolveCurrentProvider(providers, {
                dealName: 'Нет такого',
                snapshot: { id: '99', name: 'Тоже нет' },
                preferredId: '3',
            })?.id,
        ).toBe('3');
        expect(resolveCurrentProvider(providers, { preferredId: '3' })?.id).toBe('3');
    });

    it('незнакомые имя и id везде — первый в списке', () => {
        expect(
            resolveCurrentProvider(providers, { dealName: 'Нет такого', snapshot: { id: '9', name: null }, preferredId: '9' })
                ?.id,
        ).toBe('1');
        expect(resolveCurrentProvider(providers)?.id).toBe('1');
    });

    it('пустой список — null', () => {
        expect(resolveCurrentProvider([], { dealName: 'Гарант-Юг', preferredId: '1' })).toBeNull();
    });
});
