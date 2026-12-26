import { describe, expect, it } from 'vitest';
import type { NavItem } from '../model/navigation.types';
import { findOpenItem } from './find-open-item';

const LIST: NavItem = {
    title: 'Порталы',
    href: '/portal/list',
    root: '/portal',
};
const SETTINGS: NavItem = { title: 'Настройки', href: '/settings' };
const MAIL: NavItem = { title: 'Почта', href: '/settings/mail' };
const CONNECT: NavItem = {
    title: 'Подключение',
    href: '/connect',
    pages: [
        { title: 'Подключения', href: '/connect' },
        { title: 'Установки', href: '/marketplace/installs' },
    ],
};
const ITEMS = [LIST, SETTINGS, MAIL, CONNECT];

describe('findOpenItem', () => {
    it.each([
        ['по своей ссылке', '/settings', SETTINGS],
        ['самый точный из двух', '/settings/mail', MAIL],
        [
            'по странице с чужим началом адреса',
            '/marketplace/installs/7',
            CONNECT,
        ],
        ['по root, когда ссылка уже', '/portal/42/keys', LIST],
    ])('%s: %s', (_name, pathname, expected) => {
        expect(findOpenItem(ITEMS, pathname)).toBe(expected);
    });

    it('чужой адрес и пустой путь — null', () => {
        expect(findOpenItem(ITEMS, '/database')).toBeNull();
        expect(findOpenItem(ITEMS, null)).toBeNull();
        expect(findOpenItem([], '/settings')).toBeNull();
    });
});
