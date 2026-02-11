import forge from "node-forge";
import localforage from "localforage";

// Dedicated store for the certificate binary
const certStore = localforage.createInstance({
  name: "eer-converter",
  storeName: "certificates",
});

const CERT_KEY = "p12_certificate";

// ─── Certificate Storage ───────────────────────────────────────

/**
 * Store a .p12 file's ArrayBuffer in IndexedDB.
 */
export async function storeCertificate(data: ArrayBuffer): Promise<void> {
  await certStore.setItem(CERT_KEY, data);
}

/**
 * Check if a certificate is stored.
 */
export async function hasCertificateStored(): Promise<boolean> {
  const data = await certStore.getItem(CERT_KEY);
  return data !== null;
}

/**
 * Remove the stored certificate.
 */
export async function removeCertificate(): Promise<void> {
  await certStore.removeItem(CERT_KEY);
}

/**
 * Load the stored certificate ArrayBuffer.
 */
export async function loadCertificate(): Promise<ArrayBuffer | null> {
  return certStore.getItem<ArrayBuffer>(CERT_KEY);
}

// ─── P12 Parsing ───────────────────────────────────────────────

interface P12Contents {
  privateKey: forge.pki.rsa.PrivateKey;
  certificate: forge.pki.Certificate;
}

/**
 * Decrypt a .p12 file with the given password and extract the private key
 * and certificate.
 */
export function decryptP12(
  p12ArrayBuffer: ArrayBuffer,
  password: string
): P12Contents {
  const binaryStr = arrayBufferToBinaryString(p12ArrayBuffer);
  const asn1 = forge.asn1.fromDer(binaryStr);
  const p12 = forge.pkcs12.pkcs12FromAsn1(asn1, false, password);

  // Extract private key
  const keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });
  const keyBag =
    keyBags[forge.pki.oids.pkcs8ShroudedKeyBag]?.[0];
  if (!keyBag?.key) {
    throw new Error("Could not extract private key from .p12 file");
  }
  const privateKey = keyBag.key as forge.pki.rsa.PrivateKey;

  // Extract certificate
  const certBags = p12.getBags({ bagType: forge.pki.oids.certBag });
  const certBag = certBags[forge.pki.oids.certBag]?.[0];
  if (!certBag?.cert) {
    throw new Error("Could not extract certificate from .p12 file");
  }

  return {
    privateKey,
    certificate: certBag.cert,
  };
}

// ─── Signing ───────────────────────────────────────────────────

/**
 * Build the canonical signing string per Revenue specification.
 */
export function buildSigningString(jsonBody: string): {
  signingString: string;
  digest: string;
  date: string;
} {
  // SHA-256 digest of the JSON body
  const md = forge.md.sha256.create();
  md.update(jsonBody, "utf8");
  const digest = `SHA-256=${forge.util.encode64(md.digest().getBytes())}`;

  // Current date in RFC 1123 format
  const date = new Date().toUTCString();

  // Canonical signing string
  const signingString = [
    "(request-target): post /paye-employers/v1/rest/err",
    "host: ros.ie",
    `date: ${date}`,
    `digest: ${digest}`,
  ].join("\n");

  return { signingString, digest, date };
}

/**
 * Sign the canonical string with RSA-SHA512 using the private key.
 */
export function signPayload(
  privateKey: forge.pki.rsa.PrivateKey,
  signingString: string
): string {
  const md = forge.md.sha512.create();
  md.update(signingString, "utf8");
  const signature = privateKey.sign(md);
  return forge.util.encode64(signature);
}

/**
 * Build the full set of HTTP headers for the Revenue API call.
 */
export function buildSignedHeaders(
  jsonBody: string,
  privateKey: forge.pki.rsa.PrivateKey,
  certificate: forge.pki.Certificate
): Record<string, string> {
  const { signingString, digest, date } = buildSigningString(jsonBody);
  const signature = signPayload(privateKey, signingString);

  // Get the certificate's serial number for the keyId
  const serialHex = certificate.serialNumber;

  return {
    "Content-Type": "application/json",
    Host: "ros.ie",
    Date: date,
    Digest: digest,
    Signature: [
      `keyId="${serialHex}"`,
      `algorithm="rsa-sha512"`,
      `headers="(request-target) host date digest"`,
      `signature="${signature}"`,
    ].join(","),
  };
}

// ─── Helpers ───────────────────────────────────────────────────

function arrayBufferToBinaryString(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let str = "";
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return str;
}
