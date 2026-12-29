import { configureBaseURL, getAuth } from '@workspace/nest-api';
import { getBitrixAppClientApp } from '@workspace/nest-api/src/generated/bitrix-app-client-app/bitrix-app-client-app';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/';

configureBaseURL(API_BASE_URL);

export const apiAuth = getAuth();
export const apiApp = getBitrixAppClientApp();
