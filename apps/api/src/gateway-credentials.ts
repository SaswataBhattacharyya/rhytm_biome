import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import { z } from 'zod';

export const gatewayKeys = z.object({
  key_id: z.string().regex(/^rzp_test_[a-zA-Z0-9]{6,64}$/),
  key_secret: z.string().min(8).max(256).regex(/^[!-~]+$/),
});
export type GatewayKeys = z.infer<typeof gatewayKeys>;

const version = 'v1';
const context = Buffer.from('rhythm-biome:razorpay-test:v1');

function unavailable() {
  return new ServiceUnavailableException({
    code: 'GATEWAY_KEY_UNAVAILABLE',
    message: 'Test payment settings are unavailable. Contact support with the request reference.',
  });
}

function encryptionKey() {
  const key = process.env.RB_GATEWAY_ENCRYPTION_KEY;
  if (!key || !/^[a-f\d]{64}$/i.test(key)) throw unavailable();
  return Buffer.from(key, 'hex');
}

export function sealGatewayCredentials(credentials: GatewayKeys) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), nonce);
  cipher.setAAD(context);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(credentials), 'utf8'), cipher.final()]);
  return [version, nonce.toString('base64url'), cipher.getAuthTag().toString('base64url'), ciphertext.toString('base64url')].join('.');
}

export function openGatewayCredentials(sealed: string): GatewayKeys {
  try {
    const [prefix, nonce, tag, ciphertext, extra] = sealed.split('.');
    if (prefix !== version || !nonce || !tag || !ciphertext || extra !== undefined) throw new Error();
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(nonce, 'base64url'), { authTagLength: 16 });
    decipher.setAAD(context);
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    const plaintext = Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]);
    return gatewayKeys.parse(JSON.parse(plaintext.toString('utf8')));
  } catch {
    throw unavailable();
  }
}
