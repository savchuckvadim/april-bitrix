import type { BXUser } from '@workspace/bx';
import { AES } from 'crypto-js';
import encUtf8 from 'crypto-js/enc-utf8';

/** Ключ свой: под прежним лежал состав отдела продаж. */
const STORAGE_KEY = 'department_event_service';

/** Состав отдела держим в браузере до конца дня. */
export function saveDepartmentToLocalStorage(
    department: BXUser[],
    domain: string,
) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                department: AES.encrypt(
                    JSON.stringify(department),
                    domain,
                ).toString(),
                lastUpdated: new Date().toISOString(),
            }),
        );
    } catch (error) {
        console.error('Состав отдела не сохранился в браузере', error);
    }
}

export function getDepartmentFromLocalStorage(domain: string): BXUser[] | null {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
        if (!stored?.lastUpdated) return null;

        const isToday =
            new Date(stored.lastUpdated).toDateString() ===
            new Date().toDateString();
        if (!isToday) return null;

        const department = JSON.parse(
            AES.decrypt(stored.department, domain).toString(encUtf8),
        );
        return Array.isArray(department) ? department : null;
    } catch (error) {
        console.error('Состав отдела в браузере не прочитался', error);
        return null;
    }
}
