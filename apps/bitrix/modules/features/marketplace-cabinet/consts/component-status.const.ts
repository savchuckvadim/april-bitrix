/** Группы компонентов установки — по порядку показа. */
export const COMPONENT_GROUPS: ReadonlyArray<{ type: string; title: string }> =
    [
        { type: 'placement', title: 'Виджеты' },
        { type: 'pbx_entities', title: 'Данные April в CRM' },
        { type: 'smart_scenario', title: 'Умные сценарии' },
    ];

/** Причина рядом со статусом компонента (бэк: reason_code). */
export const COMPONENT_REASON_LABEL: Record<string, string> = {
    tariff_restricted: 'недоступно на тарифе портала',
    bitrix_archive: 'устанавливает Битрикс24',
    awaiting_approval: 'после одобрения',
    app_reinstalled: 'снят при переустановке приложения',
};
