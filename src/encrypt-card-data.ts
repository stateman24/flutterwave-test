import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Generates a random 12-character alphanumeric nonce
 */
export function generateNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let nonce = '';
  for (let i = 0; i < 12; i++) {
    nonce += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return nonce;
}

/**
 * Encrypts data using AES-GCM encryption (Flutterwave provided implementation)
 * @param data - The plain text data to encrypt
 * @param token - Base64 encoded encryption key
 * @param nonce - 12 character nonce
 * @returns Encrypted data in base64 format
 */
export async function encryptAES(data: string, token: string, nonce: string): Promise<string> {
    if (nonce.length !== 12) {
        throw new Error("Nonce must be exactly 12 characters long");
    }

    const cryptoSubtle = globalThis.crypto?.subtle || require("crypto").webcrypto?.subtle;
    if (!cryptoSubtle) {
        throw new Error("Crypto API is not available in this environment.");
    }

    const decodedKeyBytes = Uint8Array.from(atob(token), c => c.charCodeAt(0));

    const key = await cryptoSubtle.importKey(
        "raw",
        decodedKeyBytes,
        { name: "AES-GCM" },
        false,
        ["encrypt"]
    );
    const iv = new TextEncoder().encode(nonce);

    const encryptedData = await cryptoSubtle.encrypt(
        {
            name: "AES-GCM",
            iv: iv,
        },
        key,
        new TextEncoder().encode(data)
    );

    return btoa(String.fromCharCode(...new Uint8Array(encryptedData)));
}

/**
 * Encrypts card details for Flutterwave API
 */
export async function encryptCardData(cardNumber: string, expiryMonth: string, expiryYear: string, cvv: string) {
  const encryptionKey = process.env.FLW_ENCRYPTION_KEY!;
  const nonce = generateNonce();
  
  return {
    nonce,
    encrypted_card_number: await encryptAES(cardNumber, encryptionKey, nonce),
    encrypted_expiry_month: await encryptAES(expiryMonth, encryptionKey, nonce),
    encrypted_expiry_year: await encryptAES(expiryYear, encryptionKey, nonce),
    encrypted_cvv: await encryptAES(cvv, encryptionKey, nonce)
  };
}
