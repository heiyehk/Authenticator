import { getCredentials } from "./credentials";
import { Encryption } from "./encryption";
import { UserSettings } from "./settings";
import { EntryStorage } from "./storage";

export class Dropbox implements BackupProvider {
  private async getToken() {
    await UserSettings.updateItems();
    return UserSettings.items.dropboxToken || "";
  }

  async upload(encryption: Encryption) {
    await UserSettings.updateItems();

    if (UserSettings.items.dropboxEncrypted === undefined) {
      UserSettings.items.dropboxEncrypted = true;
      UserSettings.commitItems();
    }
    const exportData = await EntryStorage.backupGetExport(
      encryption,
      UserSettings.items.dropboxEncrypted === true
    );
    const backup = JSON.stringify(exportData, null, 2);

    const url = "https://content.dropboxapi.com/2/files/upload";
    const token = await this.getToken();

    if (!token) {
      return false;
    }

    try {
      const now = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const apiArg = {
        path: `/${now}.json`,
        mode: "add",
        autorename: true,
      };

      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-type": "application/octet-stream",
          "Dropbox-API-Arg": JSON.stringify(apiArg),
        },
        body: backup,
      });

      if (response.status === 401) {
        UserSettings.items.dropboxToken = undefined;
        UserSettings.items.dropboxRevoked = true;
        UserSettings.commitItems();
        return false;
      }

      const res = await response.json();
      return !!res.name;
    } catch (error) {
      throw error as Error;
    }
  }

  async getUser() {
    await UserSettings.updateItems();
    const url = "https://api.dropboxapi.com/2/users/get_current_account";
    const token = await this.getToken();

    if (!token) {
      return "Error: No token";
    }

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
        },
      });

      if (response.status === 401) {
        UserSettings.items.dropboxToken = undefined;
        UserSettings.items.dropboxRevoked = true;
        UserSettings.commitItems();
        return "Error: Response was 401. You will be logged out the next time you open Authenticator.";
      }

      const res = await response.json();
      if (res.email) {
        return res.email;
      } else {
        console.error("Could not find email in response.", res);
        return "Error: res.email was undefined.";
      }
    } catch (e) {
      console.error(e);
      return "Error";
    }
  }
}

export class Drive implements BackupProvider {
  private async getToken() {
    await UserSettings.updateItems();
    if (!UserSettings.items.driveToken || (await this.isTokenExpired())) {
      await this.refreshToken();
    }
    return UserSettings.items.driveToken;
  }

  private async isTokenExpired(): Promise<boolean> {
    try {
      const response = await fetch(
        "https://www.googleapis.com/drive/v3/files",
        {
          headers: {
            Authorization: "Bearer " + UserSettings.items.driveToken,
          },
        }
      );

      const res = await response.json();
      if (res.error) {
        if (res.error.code === 401) {
          if (
            navigator.userAgent.indexOf("Chrome") !== -1 &&
            navigator.userAgent.indexOf("OPR") === -1 &&
            navigator.userAgent.indexOf("Edg") === -1
          ) {
            await chrome.identity.removeCachedAuthToken({
              token: UserSettings.items.driveToken as string,
            });
          }
          UserSettings.items.driveToken = undefined;
          UserSettings.commitItems();
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error(error);
      throw error as Error;
    }
  }

  private async refreshToken() {
    await UserSettings.updateItems();

    if (
      navigator.userAgent.indexOf("Chrome") !== -1 &&
      navigator.userAgent.indexOf("OPR") === -1 &&
      navigator.userAgent.indexOf("Edg") === -1
    ) {
      return new Promise((resolve: (value: boolean) => void) => {
        return chrome.identity.getAuthToken(
          {
            interactive: false,
            scopes: ["https://www.googleapis.com/auth/drive.file"],
          },
          (token) => {
            UserSettings.items.driveToken = token;
            if (!token) {
              UserSettings.items.driveRevoked = true;
            }
            UserSettings.commitItems();
            resolve(Boolean(token));
          }
        );
      });
    } else {
      try {
        const response = await fetch(
          "https://www.googleapis.com/oauth2/v4/token?client_id=" +
            getCredentials().drive.client_id +
            "&client_secret=" +
            getCredentials().drive.client_secret +
            "&refresh_token=" +
            UserSettings.items.driveRefreshToken +
            "&grant_type=refresh_token",
          {
            method: "POST",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (response.status === 401) {
          UserSettings.items.driveRefreshToken = undefined;
          UserSettings.items.driveRevoked = true;
          UserSettings.commitItems();
          return false;
        }

        const res = await response.json();
        if (res.error) {
          if (res.error === "invalid_grant") {
            UserSettings.items.driveRefreshToken = undefined;
            UserSettings.items.driveRevoked = true;
            UserSettings.commitItems();
          }
          console.error(res.error_description);
          return false;
        } else {
          UserSettings.items.driveToken = res.access_token;
          UserSettings.commitItems();
          return true;
        }
      } catch (error) {
        console.error(error);
        throw error as Error;
      }
    }
  }

  private async getFolder() {
    const token = await this.getToken();
    if (!token) {
      return false;
    }
    await UserSettings.updateItems();

    if (UserSettings.items.driveFolder) {
      try {
        const response = await fetch(
          "https://www.googleapis.com/drive/v3/files/" +
            UserSettings.items.driveFolder +
            "?fields=trashed",
          {
            headers: {
              Authorization: "Bearer " + token,
              Accept: "application/json",
            },
          }
        );

        if (response.status === 401) {
          UserSettings.items.driveToken = undefined;
          UserSettings.commitItems();
        } else {
          const res = await response.json();
          if (res.error) {
            if (res.error.code === 404) {
              UserSettings.items.driveFolder = undefined;
              UserSettings.commitItems();
            } else {
              console.error(res.error.message);
              return false;
            }
          } else if (res.trashed) {
            UserSettings.items.driveFolder = undefined;
            UserSettings.commitItems();
          }
        }
      } catch (error) {
        console.error(error);
        throw error as Error;
      }
    }

    if (!UserSettings.items.driveFolder) {
      try {
        const response = await fetch(
          "https://www.googleapis.com/drive/v3/files/",
          {
            method: "POST",
            headers: {
              Authorization: "Bearer " + token,
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              name: "Authenticator Backups",
              mimeType: "application/vnd.google-apps.folder",
            }),
          }
        );

        if (response.status === 401) {
          UserSettings.items.driveToken = undefined;
          UserSettings.commitItems();
          return false;
        }

        const res = await response.json();
        if (!res.error) {
          UserSettings.items.driveFolder = res.id;
          UserSettings.commitItems();
        } else {
          console.error(res.error.message);
          return false;
        }
      } catch (error) {
        console.error(error);
        throw error as Error;
      }
    }

    return UserSettings.items.driveFolder;
  }

  async upload(encryption: Encryption) {
    await UserSettings.updateItems();
    if (UserSettings.items.driveEncrypted === undefined) {
      UserSettings.items.driveEncrypted = true;
      UserSettings.commitItems();
    }
    const exportData = await EntryStorage.backupGetExport(
      encryption,
      UserSettings.items.driveEncrypted === true
    );
    const backup = JSON.stringify(exportData, null, 2);

    const token = await this.getToken();
    if (!token) {
      return false;
    }
    const folderId = await this.getFolder();

    if (!token || !folderId) {
      return false;
    }

    try {
      const now = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const requestDataPrototype = [
        "--segment_marker",
        "Content-Type: application/json; charset=UTF-8",
        "",
        JSON.stringify({
          name: `${now}.json`,
          parents: [UserSettings.items.driveFolder],
        }),
        "",
        "--segment_marker",
        "Content-Type: application/octet-stream",
        "",
        backup,
        "--segment_marker--",
      ];
      let requestData = "";
      requestDataPrototype.forEach((line) => {
        requestData = requestData + line + "\n";
      });

      const response = await fetch(
        "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-type": "multipart/related; boundary=segment_marker",
          },
          body: requestData,
        }
      );

      if (response.status === 401) {
        UserSettings.items.driveToken = undefined;
        UserSettings.commitItems();
        return false;
      }

      const res = await response.json();
      if (!res.error) {
        return true;
      } else {
        console.error(res.error.message);
        return false;
      }
    } catch (error) {
      throw error as Error;
    }
  }

  async getUser() {
    const token = await this.getToken();
    if (!token) {
      return "Error: Access revoked or expired.";
    }

    await UserSettings.updateItems();

    try {
      const response = await fetch(
        "https://www.googleapis.com/drive/v2/about?fields=user",
        {
          headers: {
            Authorization: "Bearer " + token,
          },
        }
      );

      if (response.status === 401) {
        UserSettings.items.driveToken = undefined;
        UserSettings.commitItems();
        return "Error: Response was 401. You will be logged out the next time you open Authenticator.";
      }

      const res = await response.json();
      if (!res.error) {
        return res.user.emailAddress;
      } else {
        console.error(res.error.message);
        return "Error";
      }
    } catch (e) {
      console.error(e);
      return "Error";
    }
  }
}

export class OneDrive implements BackupProvider {
  private async getToken() {
    await UserSettings.updateItems();
    if (
      !UserSettings.items.oneDriveToken ||
      (await this.isTokenExpired())
    ) {
      await this.refreshToken();
    }
    return UserSettings.items.oneDriveToken;
  }

  private async isTokenExpired(): Promise<boolean> {
    try {
      const response = await fetch(
        "https://graph.microsoft.com/v1.0/me/drive/special/approot",
        {
          headers: {
            Authorization: "Bearer " + UserSettings.items.oneDriveToken,
          },
        }
      );

      const res = await response.json();
      if (res.error) {
        if (res.error.code === 401) {
          UserSettings.items.oneDriveToken = undefined;
          UserSettings.commitItems();
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error(error);
      throw error as Error;
    }
  }

  private async refreshToken() {
    await UserSettings.updateItems();

    try {
      const response = await fetch(
        "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: `client_id=${getCredentials().onedrive.client_id}&refresh_token=${
            UserSettings.items.oneDriveRefreshToken
          }&client_secret=${encodeURIComponent(
            getCredentials().onedrive.client_secret
          )}&grant_type=refresh_token&scope=https%3A%2F%2Fgraph.microsoft.com%2FFiles.ReadWrite${
            UserSettings.items.oneDriveBusiness !== true ? ".AppFolder" : ""
          }%20https%3A%2F%2Fgraph.microsoft.com%2FUser.Read%20offline_access`,
        }
      );

      if (response.status === 401) {
        UserSettings.items.oneDriveRefreshToken = undefined;
        UserSettings.items.oneDriveRevoked = true;
        UserSettings.commitItems();
        return false;
      }

      const res = await response.json();
      if (res.error) {
        if (res.error === "invalid_grant") {
          UserSettings.items.oneDriveRefreshToken = undefined;
          UserSettings.items.oneDriveRevoked = true;
          UserSettings.commitItems();
        }
        console.error(res.error_description);
        return false;
      } else {
        UserSettings.items.oneDriveToken = res.access_token;
        UserSettings.commitItems();
        return true;
      }
    } catch (error) {
      console.error(error);
      throw error as Error;
    }
  }

  async upload(encryption: Encryption) {
    await UserSettings.updateItems();
    if (UserSettings.items.oneDriveEncrypted === undefined) {
      UserSettings.items.oneDriveEncrypted = true;
    }
    const exportData = await EntryStorage.backupGetExport(
      encryption,
      UserSettings.items.oneDriveEncrypted === true
    );
    const backup = JSON.stringify(exportData, null, 2);

    const token = await this.getToken();
    if (!token) {
      return false;
    }

    try {
      const now = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const response = await fetch(
        `https://graph.microsoft.com/v1.0/me/drive/special/approot:/${now}.json:/content`,
        {
          method: "PUT",
          headers: {
            Authorization: "Bearer " + token,
            "Content-type": "application/octet-stream",
          },
          body: backup,
        }
      );

      if (response.status === 401) {
        UserSettings.removeItem("oneDriveToken");
        return false;
      }

      const res = await response.json();
      if (!res.error) {
        return true;
      } else {
        console.error(res.error.message);
        return false;
      }
    } catch (error) {
      throw error as Error;
    }
  }

  async getUser() {
    const token = await this.getToken();
    if (!token) {
      return "Error: Access revoked or expired.";
    }

    await UserSettings.updateItems();

    try {
      const response = await fetch("https://graph.microsoft.com/v1.0/me/", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });

      if (response.status === 401) {
        UserSettings.items.oneDriveToken = undefined;
        UserSettings.commitItems();
        return "Error: Response was 401. You will be logged out the next time you open Authenticator.";
      }

      const res = await response.json();
      if (!res.error) {
        return res.userPrincipalName;
      } else {
        console.error(res.error.message);
        return "Error";
      }
    } catch (e) {
      console.error(e);
      return "Error";
    }
  }
}
