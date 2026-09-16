"use client";

const ECDH_PARAMS: EcKeyGenParams = { name: "ECDH", namedCurve: "P-256" };
const HKDF_INFO = new TextEncoder().encode("croxane-dm-v1");
const HKDF_SALT = new TextEncoder().encode("croxane-e2ee-salt-v1");
const DB_NAME = "croxane-e2ee";
const STORE = "identity";

export type DmEnvelopeV1 = {
  v: 1;
  iv: string;
  ciphertext: string;
  senderPublicKeyJwk: JsonWebKey;
  peerPublicKeyJwk: JsonWebKey;
};

type StoredIdentity = {
  profileId: string;
  publicJwk: JsonWebKey;
  privateJwk: JsonWebKey;
};

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "profileId" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readIdentity(profileId: string): Promise<StoredIdentity | null> {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(profileId);
      request.onsuccess = () =>
        resolve((request.result as StoredIdentity | undefined) ?? null);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

async function writeIdentity(identity: StoredIdentity) {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(identity);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function importPublicJwk(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", jwk, ECDH_PARAMS, true, []);
}

async function importPrivateJwk(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", jwk, ECDH_PARAMS, true, ["deriveBits"]);
}

async function deriveAesKey(privateKey: CryptoKey, publicKey: CryptoKey) {
  const bits = await crypto.subtle.deriveBits(
    { name: "ECDH", public: publicKey },
    privateKey,
    256,
  );
  const hkdfKey = await crypto.subtle.importKey(
    "raw",
    bits,
    "HKDF",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: HKDF_SALT,
      info: HKDF_INFO,
    },
    hkdfKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function ensureLocalIdentity(profileId: string): Promise<{
  publicJwk: JsonWebKey;
  privateKey: CryptoKey;
  publicKey: CryptoKey;
}> {
  const existing = await readIdentity(profileId);
  if (existing) {
    const [privateKey, publicKey] = await Promise.all([
      importPrivateJwk(existing.privateJwk),
      importPublicJwk(existing.publicJwk),
    ]);
    return { publicJwk: existing.publicJwk, privateKey, publicKey };
  }

  const pair = await crypto.subtle.generateKey(ECDH_PARAMS, true, ["deriveBits"]);
  const [publicJwk, privateJwk] = await Promise.all([
    crypto.subtle.exportKey("jwk", pair.publicKey),
    crypto.subtle.exportKey("jwk", pair.privateKey),
  ]);
  await writeIdentity({ profileId, publicJwk, privateJwk });
  return {
    publicJwk,
    privateKey: pair.privateKey,
    publicKey: pair.publicKey,
  };
}

export function parseEnvelope(body: string): DmEnvelopeV1 | null {
  try {
    const parsed = JSON.parse(body) as Partial<DmEnvelopeV1>;
    if (
      parsed.v !== 1 ||
      typeof parsed.iv !== "string" ||
      typeof parsed.ciphertext !== "string" ||
      !parsed.senderPublicKeyJwk ||
      !parsed.peerPublicKeyJwk
    ) {
      return null;
    }
    return parsed as DmEnvelopeV1;
  } catch {
    return null;
  }
}

export async function encryptDm(input: {
  plaintext: string;
  senderPrivateKey: CryptoKey;
  senderPublicJwk: JsonWebKey;
  peerPublicJwk: JsonWebKey;
}): Promise<DmEnvelopeV1> {
  const peerPublicKey = await importPublicJwk(input.peerPublicJwk);
  const aesKey = await deriveAesKey(input.senderPrivateKey, peerPublicKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    aesKey,
    new TextEncoder().encode(input.plaintext),
  );
  return {
    v: 1,
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    senderPublicKeyJwk: input.senderPublicJwk,
    peerPublicKeyJwk: input.peerPublicJwk,
  };
}

export async function decryptDm(input: {
  envelope: DmEnvelopeV1;
  viewerProfileId: string;
  senderProfileId: string | null;
  viewerPrivateKey: CryptoKey;
}): Promise<string> {
  const peerJwk =
    input.senderProfileId === input.viewerProfileId
      ? input.envelope.peerPublicKeyJwk
      : input.envelope.senderPublicKeyJwk;
  const peerPublicKey = await importPublicJwk(peerJwk);
  const aesKey = await deriveAesKey(input.viewerPrivateKey, peerPublicKey);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(input.envelope.iv) },
    aesKey,
    base64ToBytes(input.envelope.ciphertext),
  );
  return new TextDecoder().decode(plaintext);
}
