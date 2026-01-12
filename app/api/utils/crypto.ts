// src\app\api\utils\crypto.ts

import crypto from 'crypto';

function base64URLEncode(str: Buffer) {
    return str.toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

function sha256(buffer: string) {
    return crypto.createHash('sha256').update(buffer).digest();
}

export function generateCodeChallengePair() {
    const codeVerifier = base64URLEncode(crypto.randomBytes(32));
    const codeChallenge = base64URLEncode(sha256(codeVerifier));
    return { codeVerifier, codeChallenge };
}
