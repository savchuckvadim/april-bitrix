import { describe, expect, it } from 'vitest';
import {
    getLinkAddress,
    getPlainText,
    parseBBCode,
    type BBElement,
} from '../parse-bbcode';

const element = (
    tag: BBElement['tag'],
    children: BBElement['children'],
    value = '',
): BBElement => ({ tag, value, children });

describe('parseBBCode', () => {
    it('вложенные теги и текст вокруг', () => {
        expect(
            parseBBCode('До [COLOR=#0070c0][B]Комплект[/B][/COLOR]: Базовый'),
        ).toEqual([
            'До ',
            element('COLOR', [element('B', ['Комплект'])], '#0070c0'),
            ': Базовый',
        ]);
    });

    it('тег внутри такого же закрывается своим', () => {
        expect(parseBBCode('[B]раз [B]два[/B] три[/B] дальше')).toEqual([
            element('B', ['раз ', element('B', ['два']), ' три']),
            ' дальше',
        ]);
    });

    it.each([
        ['закрывающий без открывающего', 'Логин[/I]: anna', 'Логин: anna'],
        ['открывающий без закрывающего', '[B]Логин: anna', 'Логин: anna'],
        [
            'закрыты не в том порядке',
            '[B][I]Логин[/B][/I]: anna',
            'Логин: anna',
        ],
        ['пустой тег', 'Логин:[B][/B] anna', 'Логин: anna'],
    ])('%s в текст не попадает', (_name, text, expected) => {
        expect(getPlainText(parseBBCode(text))).toBe(expected);
    });

    it('скобки без разметки и переносы строк остаются', () => {
        const text = '[тест] (123)\n[1] пункт';
        expect(parseBBCode(text)).toEqual([text]);
    });

    it('регистр тега и кавычки в значении не мешают', () => {
        expect(parseBBCode('[color="red"]важно[/Color]')).toEqual([
            element('COLOR', ['важно'], 'red'),
        ]);
    });
});

describe('getLinkAddress', () => {
    it.each([
        [
            'адрес в теге',
            '[URL=http://example.com/a]сайт[/URL]',
            'http://example.com/a',
        ],
        [
            'адрес в тексте',
            '[URL]https://example.com[/URL]',
            'https://example.com',
        ],
        ['адрес пустой', '[URL=]сайт[/URL]', ''],
        ['не веб-адрес', '[URL=javascript:alert(1)]сайт[/URL]', ''],
    ])('%s', (_name, text, expected) => {
        const [link] = parseBBCode(text) as BBElement[];
        expect(getLinkAddress(link)).toBe(expected);
    });
});
