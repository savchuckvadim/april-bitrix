import { NextRequest, NextResponse } from 'next/server';
import { getSetupDto } from '../lib/get-dto-by-token-payload.util';
import { redirectToInstall } from './lib/redirect.util';

import { loginByPortal } from '../lib/login-by-portal.helper';
import { getTokenPayLoad } from '../lib/get-token-payload-by-params.util';
import { setupBitrixApp } from './lib/setup';


//install

export async function POST(req: NextRequest) {
    try {
        const rawBody = await req.text();
        const params = new URLSearchParams(rawBody);


        const tokenPayload = getTokenPayLoad(req, params);

        if (
            tokenPayload.access_token &&
            tokenPayload.refresh_token &&
            tokenPayload.domain
        ) {

            const data = getSetupDto(tokenPayload);
            const result = await setupBitrixApp(data);
            return redirectToInstall(req, 'success');
        }

    } catch (error) {
        console.error('[Bitrix Install] error:', error);
        return redirectToInstall(req, 'fail');

    }
}

export async function GET(req: NextRequest) {
    try {
        const rawBody = await req.text();
        const params = new URLSearchParams(rawBody);

        const tokenPayload = getTokenPayLoad(req, params);





        let installStatus: 'success' | 'fail' = 'fail';

        if (
            tokenPayload.access_token &&
            tokenPayload.refresh_token &&
            tokenPayload.domain
        ) {
            installStatus = tokenPayload.access_token ? 'success' : 'fail';
        }

        return redirectToInstall(req, installStatus);
    } catch (error) {
        console.error('[Bitrix Install] error:', error);


        return redirectToInstall(req, 'fail');
    }
}
