import { UserSettings } from "../settings";

export interface WebDAVCredentials {
  serverUrl: string;
  username: string;
  password: string;
  encrypted: boolean;
}

const WEBDAV_TIMEOUT_MS = 30_000;

/**
 * Load WebDAV credentials from UserSettings.
 */
export function getWebDAVCredentials(): WebDAVCredentials | null {
  const { webdavServerUrl, webdavUsername, webdavPassword, webdavEncrypted } =
    UserSettings.items;

  if (!webdavServerUrl || !webdavUsername || !webdavPassword) {
    return null;
  }

  return {
    serverUrl: webdavServerUrl,
    username: webdavUsername,
    password: webdavPassword,
    encrypted: webdavEncrypted ?? true,
  };
}

/**
 * Save WebDAV credentials to UserSettings.
 */
export async function saveWebDAVCredentials(
  credentials: WebDAVCredentials
): Promise<void> {
  UserSettings.items.webdavServerUrl = credentials.serverUrl;
  UserSettings.items.webdavUsername = credentials.username;
  UserSettings.items.webdavPassword = credentials.password;
  UserSettings.items.webdavEncrypted = credentials.encrypted;
  await UserSettings.commitItems();
}

/**
 * Clear WebDAV credentials from UserSettings.
 */
export async function clearWebDAVCredentials(): Promise<void> {
  delete UserSettings.items.webdavServerUrl;
  delete UserSettings.items.webdavUsername;
  delete UserSettings.items.webdavPassword;
  delete UserSettings.items.webdavEncrypted;
  await UserSettings.commitItems();
}

export class WebDAVError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public shouldClearCredentials: boolean = false
  ) {
    super(message);
    this.name = "WebDAVError";
  }
}

/**
 * Handle a WebDAV response, throwing appropriate errors for failure cases.
 * - 401: clears credentials and notifies user
 * - Timeout (30s): shows connection failed, retains credentials
 */
export async function handleWebDAVResponse(
  response: Response
): Promise<Response> {
  if (response.status === 401) {
    await clearWebDAVCredentials();
    throw new WebDAVError(
      "Authentication failed. Credentials have been cleared. Please reconfigure your WebDAV connection.",
      401,
      true
    );
  }

  if (!response.ok) {
    throw new WebDAVError(
      `WebDAV server error: ${response.status} ${response.statusText}`,
      response.status,
      false
    );
  }

  return response;
}

/**
 * Execute a fetch request with WebDAV timeout handling (30s).
 * On timeout, retains credentials and throws a connection failed error.
 */
export async function fetchWithWebDAVTimeout(
  url: string,
  options: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), WEBDAV_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return await handleWebDAVResponse(response);
  } catch (error) {
    if (error instanceof WebDAVError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new WebDAVError(
        "Connection failed: WebDAV server did not respond within 30 seconds.",
        undefined,
        false
      );
    }
    throw new WebDAVError(
      "Connection failed: Unable to reach WebDAV server.",
      undefined,
      false
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
