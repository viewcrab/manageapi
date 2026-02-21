import CryptoJS from 'crypto-js';

const SECRET_KEY =
  process.env.REACT_APP_AES_SECRET_KEY || 'your-32-byte-long-secret-key-here!';
const IV = process.env.REACT_APP_AES_IV || 'your-16-byte-iv-here!!';

const key = CryptoJS.enc.Utf8.parse(SECRET_KEY.substring(0, 32));
const iv = CryptoJS.enc.Utf8.parse(IV.substring(0, 16));

export const encryptAES = (text: string): string => {
  const encrypted = CryptoJS.AES.encrypt(text, key, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return encrypted.toString(); // Base64
};

export const decryptAES = (ciphertext: string): string => {
  const decrypted = CryptoJS.AES.decrypt(ciphertext, key, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return decrypted.toString(CryptoJS.enc.Utf8);
};
