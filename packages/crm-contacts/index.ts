/**
 * @workspace/crm-contacts: контакты CRM без стора, всё через пропсы.
 *
 * Корень отдаёт модель и чистую логику (без React): ей пользуются слайсы и
 * thunk'и приложений. Компоненты и хуки формы лежат в `@workspace/crm-contacts/ui`.
 */
export * from './src/model';
export * from './src/lib';
