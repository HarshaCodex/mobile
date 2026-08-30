import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = 'grocery.deviceId';

let cachedId: string | null = null;
let inFlight: Promise<string> | null = null;

async function readStoredId(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(DEVICE_ID_KEY);
  } catch {
    return null;
  }
}

/**
 * Resolves this install's anonymous identity, registering with the API on first
 * launch. The server mints the UUID so the ID is guaranteed to exist in
 * Postgres before any list references it.
 *
 * Concurrent callers share one in-flight request; otherwise a cold start that
 * renders several screens at once would mint several devices.
 */
export function ensureDeviceId(apiUrl: string): Promise<string> {
  if (cachedId) return Promise.resolve(cachedId);
  if (inFlight) return inFlight;

  inFlight = (async () => {
    const stored = await readStoredId();

    const res = await fetch(`${apiUrl}/v1/devices/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...(stored ? { deviceId: stored } : {}),
        platform: Platform.OS,
      }),
    });

    if (!res.ok) {
      // Offline first launch: fall back to whatever we already had rather than
      // blocking the UI. If there is nothing stored, the caller must retry.
      if (stored) {
        cachedId = stored;
        return stored;
      }
      throw new Error(`device registration failed (${res.status})`);
    }

    const body = (await res.json()) as { id: string };
    if (body.id !== stored) {
      await SecureStore.setItemAsync(DEVICE_ID_KEY, body.id).catch(() => {});
    }
    cachedId = body.id;
    return body.id;
  })().finally(() => {
    inFlight = null;
  });

  return inFlight;
}
