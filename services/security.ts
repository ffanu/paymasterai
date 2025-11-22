
// Robust Client-Side Encryption using Web Crypto API (AES-GCM)

const KEY_STORAGE_NAME = 'paymaster_sec_k_v1';
const ALGORITHM = 'AES-GCM';

// 1. Key Management
const getOrGenerateKey = async (): Promise<CryptoKey> => {
  // Try to load existing key
  const storedKey = localStorage.getItem(KEY_STORAGE_NAME);
  
  if (storedKey) {
    try {
      const jwk = JSON.parse(storedKey);
      return await window.crypto.subtle.importKey(
        "jwk",
        jwk,
        { name: ALGORITHM, length: 256 },
        true,
        ["encrypt", "decrypt"]
      );
    } catch (e) {
      console.warn("Invalid key found, regenerating...");
    }
  }

  // Generate new key if none exists or invalid
  const key = await window.crypto.subtle.generateKey(
    { name: ALGORITHM, length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  // Export and save
  const exported = await window.crypto.subtle.exportKey("jwk", key);
  localStorage.setItem(KEY_STORAGE_NAME, JSON.stringify(exported));
  return key;
};

// 2. Encryption
export const encryptStorage = async (data: any): Promise<string> => {
  try {
    const key = await getOrGenerateKey();
    const iv = window.crypto.getRandomValues(new Uint8Array(12)); // Random IV
    const encodedData = new TextEncoder().encode(JSON.stringify(data));

    const encryptedBuffer = await window.crypto.subtle.encrypt(
      { name: ALGORITHM, iv: iv },
      key,
      encodedData
    );

    // Combine IV and Ciphertext for storage: IV(Base64):Cipher(Base64)
    const ivStr = btoa(String.fromCharCode(...new Uint8Array(iv)));
    const cipherStr = btoa(String.fromCharCode(...new Uint8Array(encryptedBuffer)));
    
    return `${ivStr}:${cipherStr}`;
  } catch (e) {
    console.error("Encryption failed", e);
    return "";
  }
};

// 3. Decryption
export const decryptStorage = async (cipherString: string): Promise<any> => {
  if (!cipherString) return null;

  try {
    const [ivStr, dataStr] = cipherString.split(':');
    if (!ivStr || !dataStr) throw new Error("Invalid cipher format");

    const key = await getOrGenerateKey();
    
    // Convert Base64 back to Buffers
    const iv = new Uint8Array(atob(ivStr).split('').map(c => c.charCodeAt(0)));
    const data = new Uint8Array(atob(dataStr).split('').map(c => c.charCodeAt(0)));

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: ALGORITHM, iv: iv },
      key,
      data
    );

    const decodedString = new TextDecoder().decode(decryptedBuffer);
    return JSON.parse(decodedString);
  } catch (e) {
    console.error("Decryption failed - data might be tampered or key lost", e);
    return null;
  }
};

// Helper for password hashing (One-way) - Using SHA-256
export const hashPassword = async (password: string): Promise<string> => {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};
