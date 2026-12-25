import { telegramLabel } from '../../../../lib/view/person.view';
import type { PersonTelegram } from '../../../../model';
import { EmptyCell } from './EmptyCell';

interface PersonTelegramCellProps {
    telegram: readonly PersonTelegram[];
}

/** Привязанные Telegram; отвязать — на вкладке «Кабинет». */
export const PersonTelegramCell = ({ telegram }: PersonTelegramCellProps) =>
    telegram.length === 0 ? (
        <EmptyCell />
    ) : (
        <ul>
            {telegram.map(item => (
                <li key={item.bindingId}>{telegramLabel(item)}</li>
            ))}
        </ul>
    );
