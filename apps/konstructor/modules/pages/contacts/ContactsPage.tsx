'use client';

import { ContactsWidget } from '@/modules/widgets/contacts';
import { Screen } from '@/modules/shared';

/** Страница «Контакты» (маршрут /contacts): контакты сделки и компании клиента. */
export const ContactsPage = () => (
    <Screen>
        <ContactsWidget />
    </Screen>
);
