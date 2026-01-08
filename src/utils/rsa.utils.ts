import * as forge from 'node-forge';

/**
 * 生成rsa密钥对
 * @param bits 生成长度
 * @returns
 */
export function generateRsaKeyPair(bits: number = 2048) {
  const { privateKey, publicKey } = forge.pki.rsa.generateKeyPair({ bits });
  return {
    privateKeyPem: forge.pki.privateKeyToPem(privateKey),
    publicKeyPem: forge.pki.publicKeyToPem(publicKey),
  };
}

/**
 * 使用公钥加密数据
 * @param data 要加密的明文
 * @param publicKeyPem PEM格式的公钥
 * @returns Base64编码的密文
 */
export function encryptWithPublicKey(data: string, key: string): string {
  const publicKey = forge.pki.publicKeyFromPem(key);
  const encrypted = publicKey.encrypt(data, 'RSA-OAEP', {
    md: forge.md.sha256.create(),
    mgf1: forge.mgf.mgf1,
  });
  return forge.util.encode64(encrypted);
}

/**
 * 使用公钥加密数据
 * @param data 要解密的密文
 * @param privateKeyPem PEM格式的私钥
 * @returns 解码和密文
 */
export function decryptWithPrivateKey(
  encryptedBase64: string,
  privateKeyPem: string,
): string {
  const privateKey = forge.pki.privateKeyFromPem(privateKeyPem);
  const encrypted = forge.util.decode64(encryptedBase64);
  const decrypted = privateKey.decrypt(encrypted, 'RSA-OAEP', {
    md: forge.md.sha256.create(),
    mgf1: forge.mgf.mgf1,
  });
  return decrypted;
}
