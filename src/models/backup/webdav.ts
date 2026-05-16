import { Encryption } from "../encryption";
import { UserSettings } from "../settings";
import { EntryStorage } from "../storage";

export class WebDAV implements BackupProvider {
  private async getCredentials() {
    await UserSettings.updateItems();
    const serverUrl = UserSettings.items.webdavServerUrl || "";
    const username = UserSettings.items.webdavUsername || "";
    const password = UserSettings.items.webdavPassword || "";
    return { serverUrl, username, password };
  }

  private getAuthHeader(username: string, password: string): string {
    return "Basic " + btoa(`${username}:${password}`);
  }

  private createTimeoutSignal(): AbortSignal {
    return AbortSignal.timeout(30000);
  }

  async upload(encryption: Encryption): Promise<boolean> {
    await UserSettings.updateItems();

    if (UserSettings.items.webdavEncrypted === undefined) {
      UserSettings.items.webdavEncrypted = true;
      UserSettings.commitItems();
    }

    const exportData = await EntryStorage.backupGetExport(
      encryption,
      UserSettings.items.webdavEncrypted === true
    );
    const backup = JSON.stringify(exportData, null, 2);

    const { serverUrl, username, password } = await this.getCredentials();
    if (!serverUrl || !username || !password) {
      return false;
    }

    const now = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const url = `${serverUrl.replace(/\/+$/, "")}/${now}.json`;

    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          Authorization: this.getAuthHeader(username, password),
          "Content-Type": "application/json",
        },
        body: backup,
        signal: this.createTimeoutSignal(),
      });

      if (response.status === 401) {
        UserSettings.items.webdavServerUrl = undefined;
        UserSettings.items.webdavUsername = undefined;
        UserSettings.items.webdavPassword = undefined;
        UserSettings.commitItems();
        return false;
      }

      if (response.status >= 500) {
        console.error("WebDAV server error:", response.status);
        return false;
      }

      return response.ok || response.status === 201 || response.status === 204;
    } catch (error) {
      if (error instanceof DOMException && error.name === "TimeoutError") {
        console.error("WebDAV upload timed out");
      } else {
        console.error("WebDAV upload error:", error);
      }
      return false;
    }
  }

  async getUser(): Promise<string> {
    const { username } = await this.getCredentials();
    return username || "Error: No username configured";
  }

  async validateConnection(): Promise<boolean> {
    const { serverUrl, username, password } = await this.getCredentials();
    if (!serverUrl || !username || !password) {
      return false;
    }

    try {
      const response = await fetch(serverUrl.replace(/\/+$/, "") + "/", {
        method: "PROPFIND",
        headers: {
          Authorization: this.getAuthHeader(username, password),
          Depth: "0",
        },
        signal: this.createTimeoutSignal(),
      });

      if (response.status === 401) {
        UserSettings.items.webdavServerUrl = undefined;
        UserSettings.items.webdavUsername = undefined;
        UserSettings.items.webdavPassword = undefined;
        UserSettings.commitItems();
        return false;
      }

      // 207 Multi-Status is the expected PROPFIND success response
      return response.ok || response.status === 207;
    } catch (error) {
      if (error instanceof DOMException && error.name === "TimeoutError") {
        console.error("WebDAV connection validation timed out");
      } else {
        console.error("WebDAV connection validation error:", error);
      }
      return false;
    }
  }
}
