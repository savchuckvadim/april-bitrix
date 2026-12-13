import { describe, expect, it } from 'vitest';
import {
    checkJsonText,
    formatJsonText,
    jsonTextToValue,
    valueToJsonText,
} from './setting-json';
import { settingSaveErrorOf } from './setting-save-error';

describe('setting-json: значение-JSON настройки', () => {
    it('пусто и годный JSON — без ошибки', () => {
        expect(checkJsonText('').error).toBeNull();
        expect(checkJsonText('   ').error).toBeNull();
        expect(checkJsonText('{"a":[1,2]}').error).toBeNull();
    });

    it('битый JSON — ошибка со строкой и столбцом', () => {
        expect(checkJsonText('{\n  "a": 1,\n}').error).toBe(
            'Ошибка в JSON: строка 3, столбец 1.',
        );
    });

    it('оборванный JSON — ошибка, а не молчание', () => {
        expect(checkJsonText('[{"a":1}').error).toMatch(/^Ошибка в JSON/);
    });

    it('форматирование: отступ 2; битое и пустое не форматируются', () => {
        expect(formatJsonText('{"a":1}')).toBe('{\n  "a": 1\n}');
        expect(formatJsonText('{')).toBeNull();
        expect(formatJsonText('')).toBeNull();
    });

    it('пустое поле — сброс (null), текст — как есть', () => {
        expect(jsonTextToValue('')).toBeNull();
        expect(jsonTextToValue('  \n')).toBeNull();
        expect(jsonTextToValue('{"a":1}')).toBe('{"a":1}');
        expect(valueToJsonText(null)).toBe('');
        expect(valueToJsonText('[]')).toBe('[]');
    });
});

describe('settingSaveErrorOf: отказ сервера по настройке', () => {
    it('400 с кодом настройки → настройка и текст', () => {
        const error = {
            response: {
                data: {
                    statusCode: 400,
                    message: 'Настройка «Признаки событий (JSON)» (event_tags): JSON не разбирается',
                    setting: 'event_tags',
                },
            },
        };
        expect(settingSaveErrorOf(error)).toEqual({
            setting: 'event_tags',
            message: 'Настройка «Признаки событий (JSON)» (event_tags): JSON не разбирается',
        });
    });

    it('текст из errors[0], если message нет', () => {
        expect(
            settingSaveErrorOf({
                response: { data: { setting: 'event_tags', errors: ['Ошибка в JSON'] } },
            }),
        ).toEqual({ setting: 'event_tags', message: 'Ошибка в JSON' });
    });

    it('иной сбой (без кода настройки, сеть) — null', () => {
        expect(settingSaveErrorOf({ response: { data: { message: 'x' } } })).toBeNull();
        expect(settingSaveErrorOf(new Error('Network Error'))).toBeNull();
        expect(settingSaveErrorOf(null)).toBeNull();
    });
});
