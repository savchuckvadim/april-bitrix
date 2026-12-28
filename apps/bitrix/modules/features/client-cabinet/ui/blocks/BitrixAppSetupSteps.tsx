'use client';

import { AButton } from '@workspace/april-ui';
import type { CabinetBitrixAppSetup } from '@workspace/bitrix';
import { CopyField } from './CopyField';

/**
 * Как создать локальное приложение April в Битрикс24 — по шагам, с
 * адресами для копирования. Делает администратор портала один раз.
 */
export const BitrixAppSetupSteps = ({ setup }: { setup: CabinetBitrixAppSetup }) => (
    <ol className="flex list-decimal flex-col gap-3 pl-5 text-sm">
        <li>
            Откройте раздел для разработчиков портала → «Другое» → «Локальное приложение».
            <div className="mt-1 w-56">
                <AButton
                    title="Открыть раздел в Битрикс24"
                    size="small"
                    clickHendler={() => window.open(setup.devSectionUrl, '_blank', 'noopener')}
                />
            </div>
        </li>
        <li>
            Тип приложения — «Серверное». Галочку «Использует только API» снимите: приложению
            нужен пункт в левом меню.
        </li>
        <li>
            <CopyField label="«Путь вашего обработчика»:" value={setup.handlerUrl} />
        </li>
        <li>
            <CopyField label="«Путь для первоначальной установки»:" value={setup.installUrl} />
        </li>
        <li>
            Права доступа — отметьте: <span className="font-mono text-xs">{setup.scopes.join(', ')}</span>.
            Если какого-то права в списке нет — пропустите.
        </li>
        <li>
            Сохраните приложение. Битрикс24 покажет «Код приложения» и «Ключ приложения» — внесите
            их в форму ниже.
        </li>
        <li>
            После этого в карточке приложения в Битрикс24 нажмите «Установить» (или откройте April
            в левом меню).
        </li>
    </ol>
);
