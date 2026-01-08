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
 * 公钥加密
 * @param data 要加密的数据
 * @returns
 */
export function encryptWithPublicKey(data: string, key: string): string {
  const publicKey = forge.pki.publicKeyFromPem(key);
  const encrypted = publicKey.encrypt(data, 'RSA-OAEP', {
    md: forge.md.sha256.create(),
    mgf1: forge.mgf.mgf1,
  });
  return forge.util.encode64(encrypted);
}
