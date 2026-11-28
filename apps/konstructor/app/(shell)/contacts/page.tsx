'use client';

// глубокий импорт: баррель pages тянет замороженный /offer (Google-шрифты) во все маршруты
import { ContactsPage } from '@/modules/pages/contacts/ContactsPage';

/** Контакты сделки и компании клиента. */
export default function ContactsRoute() {
    return <ContactsPage />;
}
