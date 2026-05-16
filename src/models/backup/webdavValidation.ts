export interface ValidationResult {
  valid: boolean;
  error?: string;
}

const MAX_URL_LENGTH = 2048;
const MAX_CREDENTIAL_LENGTH = 256;

export function validateWebDAVUrl(url: string): ValidationResult {
  if (!url || url.trim().length === 0) {
    return { valid: false, error: "Server URL is required" };
  }

  if (!url.startsWith("https://")) {
    return {
      valid: false,
      error: "Only HTTPS protocol is supported. URL must start with https://",
    };
  }

  if (url.length > MAX_URL_LENGTH) {
    return {
      valid: false,
      error: `URL must not exceed ${MAX_URL_LENGTH} characters`,
    };
  }

  return { valid: true };
}

export function validateWebDAVCredentials(
  username: string,
  password: string
): ValidationResult {
  if (!username || username.trim().length === 0) {
    return { valid: false, error: "Username is required" };
  }

  if (!password || password.trim().length === 0) {
    return { valid: false, error: "Password is required" };
  }

  if (username.length > MAX_CREDENTIAL_LENGTH) {
    return {
      valid: false,
      error: `Username must not exceed ${MAX_CREDENTIAL_LENGTH} characters`,
    };
  }

  if (password.length > MAX_CREDENTIAL_LENGTH) {
    return {
      valid: false,
      error: `Password must not exceed ${MAX_CREDENTIAL_LENGTH} characters`,
    };
  }

  return { valid: true };
}
