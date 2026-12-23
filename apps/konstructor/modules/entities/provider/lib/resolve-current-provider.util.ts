import type { Provider } from '../model/dto';

/** Поставщик, которого помнит слепок сделки; поле пустое — слепок его не знает. */
export interface RememberedProvider {
    id: string | null;
    name: string | null;
}

export interface ProviderSources {
    /** Название из поля сделки `document_provider` */
    dealName?: string | null;
    /** Поставщик из слепка сделки */
    snapshot?: RememberedProvider | null;
    /** Ранее выбранный: id из настроек пользователя или текущего состояния */
    preferredId?: string | null;
}

const byId = (providers: Provider[], id: string | null | undefined) =>
    id ? providers.find(provider => provider.id === id) : undefined;

const byName = (providers: Provider[], name: string | null | undefined) =>
    name ? providers.find(provider => provider.name === name) : undefined;

/**
 * Какой поставщик выбран (легаси `resolveCurrentProviderThunk` плюс слепок):
 * 1. тот, что записан в сделке (поле `document_provider` хранит НАЗВАНИЕ);
 * 2. тот, что помнит слепок сделки: сначала по id, потом по названию;
 * 3. ранее выбранный (id из настроек пользователя или текущего состояния);
 * 4. первый в списке.
 * Источник, который называет поставщика не из списка портала, пропускается.
 */
export const resolveCurrentProvider = (
    providers: Provider[],
    { dealName = null, snapshot = null, preferredId = null }: ProviderSources = {},
): Provider | null =>
    byName(providers, dealName) ??
    byId(providers, snapshot?.id) ??
    byName(providers, snapshot?.name) ??
    byId(providers, preferredId) ??
    providers[0] ??
    null;
