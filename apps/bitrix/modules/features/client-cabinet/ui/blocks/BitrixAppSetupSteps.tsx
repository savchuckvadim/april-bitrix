'use client';

import { AButton } from '@workspace/april-ui';
import type { CabinetBitrixAppSetup } from '@workspace/bitrix';
import { CopyField } from './CopyField';

interface BitrixAppSetupStepsProps {
    /** `scopeLabels` — права с названиями; прежний бэк присылал только коды. */
    setup: CabinetBitrixAppSetup & { scopeLabels?: string[] };
}

/**
 * Как создать локальное приложение April в Битрикс24 — в том же порядке, что
 * поля на экране, с адресами для копирования. Делает администратор портала
 * один раз.
 */
export const BitrixAppSetupSteps = ({ setup }: BitrixAppSetupStepsProps) => (
    <ol className="flex list-decimal flex-col gap-3 pl-5 text-sm">
        <li>
            Под администратором портала откройте «Разработчикам» → «Готовые
            сценарии» → «Другое» → «Локальное приложение».
            <div className="mt-1 w-56">
                <AButton
                    title="Открыть раздел в Битрикс24"
                    size="small"
                    clickHendler={() =>
                        window.open(setup.devSectionUrl, '_blank', 'noopener')
                    }
                />
            </div>
        </li>
        <li>Выберите «Серверное».</li>
        <li>
            <CopyField
                label="«Путь для первоначальной установки»:"
                value={setup.installUrl}
            />
        </li>
        <li>
            Поставьте галочку <b>«Приложение само завершает установку»</b>.
        </li>
        <li>
            <CopyField
                label="«Путь вашего обработчика»:"
                value={setup.handlerUrl}
            />
        </li>
        <li>
            В «Название пункта меню» впишите April: по нему приложение находят в
            левом меню.
        </li>
        <li>
            В «Настройке прав» отметьте эти права — в списке их код стоит в
            скобках. Если какого-то нет, пропустите.
            <ul className="mt-1 flex flex-wrap gap-1">
                {(setup.scopeLabels ?? setup.scopes).map(scope => (
                    <li
                        key={scope}
                        className="rounded bg-muted px-1.5 py-0.5 text-xs"
                    >
                        {scope}
                    </li>
                ))}
            </ul>
        </li>
        <li>
            Нажмите «Создать». В карточке приложения появятся «Код приложения
            (client_id)» и «Ключ приложения (client_secret)» — внесите их в
            форму ниже.
        </li>
        <li>
            Откройте приложение April в левом меню портала. Первый раз появится
            страница установки, она закроется сама. После этого нажмите
            «Проверить подключение».
        </li>
    </ol>
);
