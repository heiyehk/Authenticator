# Design Document: Extension Modernization

## Overview

本设计文档描述 Authenticator 浏览器扩展的全面现代化重构方案。重构涵盖六个核心领域：构建系统从 Webpack 迁移到 Vite、Vue 2 升级到 Vue 3 Composition API、Sass 替换为 UnoCSS、UI 现代化、新增 WebDAV 备份功能、以及代码优化与依赖升级。

设计目标是在保持所有现有功能和数据兼容性的前提下，显著提升开发体验、代码可维护性和用户界面质量。

## Architecture

### 高层架构

重构后的扩展保持现有的多入口点浏览器扩展架构，但使用现代化的技术栈：

```mermaid
graph TB
    subgraph "Build System (Vite)"
        ViteConfig[vite.config.ts]
        UnoCSS[UnoCSS Plugin]
        VuePlugin[Vue 3 Plugin]
    end

    subgraph "Entry Points"
        Popup[popup.ts]
        Background[background.ts]
        Content[content.ts]
        Import[import.ts]
        Options[options.ts]
        Argon[argon.ts]
        QRDebug[qrdebug.ts]
        Permissions[permissions.ts]
    end

    subgraph "UI Layer (Vue 3)"
        Components[Vue 3 SFC Components]
        Composables[Composables]
        PiniaStores[Pinia Stores]
    end

    subgraph "Core Logic"
        OTPEngine[OTP Engine]
        Encryption[Encryption Module]
        Storage[Storage Layer]
        BackupProviders[Backup Providers]
    end

    subgraph "Backup Providers"
        Dropbox[Dropbox]
        Drive[Google Drive]
        OneDrive[OneDrive]
        WebDAV[WebDAV - NEW]
    end

    ViteConfig --> Popup
    ViteConfig --> Background
    Popup --> Components
    Components --> PiniaStores
    PiniaStores --> Storage
    PiniaStores --> BackupProviders
    BackupProviders --> WebDAV
    Storage --> Encryption
    OTPEngine --> Storage
```

### 构建产物结构

```
dist/{platform}/
├── dist/           # JS 产物（每个入口点一个文件）
│   ├── background.js
│   ├── popup.js
│   ├── content.js
│   ├── import.js
│   ├── options.js
│   ├── argon.js
│   ├── qrdebug.js
│   └── permissions.js
├── css/            # UnoCSS 生成的样式
├── images/         # 图标和静态图片
├── _locales/       # 国际化文件
├── view/           # HTML 入口页面
├── manifest.json   # 平台特定的 manifest
└── schema.json     # (Chrome/Edge only)
```

## Components and Interfaces

### Vite 构建配置

```typescript
// vite.config.ts
interface ViteBuildConfig {
  // 多入口点配置
  entries: {
    argon: string;
    background: string;
    content: string;
    popup: string;
    import: string;
    options: string;
    qrdebug: string;
    permissions: string;
  };
  // 平台目标
  platform: 'chrome' | 'firefox' | 'edge';
  // 输出配置
  outDir: string;
}
```

**设计决策**：使用 `vite-plugin-web-extension` 或自定义 Rollup 配置处理多入口点打包。由于浏览器扩展的特殊性（多个独立 HTML 页面、service worker、content script），采用 Vite 的 `build.rollupOptions.input` 配置多入口，结合自定义插件处理 manifest 复制和资源路径重写。

### Pinia Store 架构

```typescript
// stores/accounts.ts
interface AccountsStore {
  // State
  entries: OTPEntry[];
  encryption: Map<string, EncryptionInterface>;
  defaultEncryption: string;
  shouldShowPassphrase: boolean;
  sectorStart: boolean;
  sectorOffset: number;
  second: number;
  filter: boolean;
  siteName: string;
  showSearch: boolean;
  exportData: Record<string, OTPStorage>;
  exportEncData: Record<string, OTPStorage>;
  keys: OldKey | Key[];
  wrongPassword: boolean;
  initComplete: boolean;

  // Getters
  shouldFilter: boolean;
  matchedEntries: string[];
  currentlyEncrypted: boolean;
  sortedEntries: OTPEntry[]; // pinned first, then unpinned

  // Actions
  deleteCode(hash: string): Promise<void>;
  addCode(entry: OTPEntry): Promise<void>;
  applyPassphrase(password: string): Promise<void>;
  changePassphrase(password: string): Promise<void>;
  updateEntries(): Promise<void>;
  clearFilter(): void;
  migrateStorage(newLocation: string): Promise<string>;
  updateCodes(): void;
  moveCode(from: number, to: number): void;
  pinEntry(entry: OTPEntry): void;
}
```

**Store 映射**（Vuex → Pinia）：

| Vuex Module | Pinia Store | 文件路径 |
|---|---|---|
| Accounts | useAccountsStore | stores/accounts.ts |
| Backup | useBackupStore | stores/backup.ts |
| Menu | useMenuStore | stores/menu.ts |
| Style | useStyleStore | stores/style.ts |
| Notification | useNotificationStore | stores/notification.ts |
| Qr | useQrStore | stores/qr.ts |
| CurrentView | useCurrentViewStore | stores/currentView.ts |
| i18n | useI18nStore | stores/i18n.ts |
| Permissions | usePermissionsStore | stores/permissions.ts |
| Advisor | useAdvisorStore | stores/advisor.ts |

### WebDAV Backup Provider

```typescript
// models/backup/webdav.ts
interface WebDAVConfig {
  serverUrl: string;    // HTTPS URL, max 2048 chars
  username: string;     // max 256 chars
  password: string;     // max 256 chars
}

interface WebDAVProvider extends BackupProvider {
  upload(encryption: Encryption): Promise<boolean>;
  getUser(): Promise<string>;
  validateConnection(): Promise<boolean>;
}
```

**设计决策**：WebDAV 使用标准 HTTP 方法（PUT 上传文件、PROPFIND 验证连接）。凭据存储在 `UserSettings` 中，与其他备份提供者保持一致的模式。仅支持 HTTPS 以确保传输安全。

### 组件接口示例

```typescript
// components/Popup/EntryComponent.vue
interface EntryComponentProps {
  entry: OTPEntry;
  isEditing: boolean;
  showProgress: boolean;
}

interface EntryComponentEmits {
  (e: 'copy', code: string): void;
  (e: 'delete', hash: string): void;
  (e: 'pin', entry: OTPEntry): void;
  (e: 'next', entry: OTPEntry): void;
}
```

### UnoCSS 主题系统

```typescript
// uno.config.ts
interface ThemeTokens {
  colors: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    warning: string;
    error: string;
    success: string;
  };
  spacing: Record<string, string>;
  borderRadius: Record<string, string>;
  shadows: Record<string, string>;
}

// 6 themes: normal, dark, accessibility, simple, compact, flat
type ThemeName = 'normal' | 'dark' | 'accessibility' | 'simple' | 'compact' | 'flat';
```

**设计决策**：使用 CSS 自定义属性（CSS Variables）实现主题切换。UnoCSS 的 `theme` 配置定义默认令牌，通过 `.theme-{name}` 类覆盖 CSS 变量实现运行时主题切换。这比 Sass 的编译时主题更灵活，且支持动态切换。

## Data Models

### OTP Entry（保持不变）

```typescript
interface OTPEntry {
  type: OTPType;
  index: number;
  issuer: string;
  secret: string | null;
  account: string;
  hash: string;        // UUID v4
  counter: number;
  period: number;      // default 30
  digits: number;      // default 6
  algorithm: OTPAlgorithm;
  pinned: boolean;
  code: string;
  encryption?: EncryptionInterface;
  encData?: string;
  keyId?: string;
}
```

### Storage Format（保持向后兼容）

```typescript
// 存储格式保持不变以确保数据兼容性
type OTPStorage = RawOTPStorage | EncOTPStorage;

interface RawOTPStorage {
  dataType: 'OTPStorage';
  encrypted: boolean;
  hash: string;
  index: number;
  type: string;
  secret: string;
  issuer?: string;
  account?: string;
  counter?: number;
  period?: number;
  digits?: number;
  algorithm?: string;
  pinned?: boolean;
  keyId?: string;
}

interface EncOTPStorage {
  dataType: 'EncOTPStorage';
  keyId: string;
  data: string;
  index: number;
}
```

### UserSettings 扩展（新增 WebDAV 字段）

```typescript
interface UserSettingsData {
  // ... 现有字段保持不变 ...

  // 新增 WebDAV 相关字段
  webdavServerUrl?: string;
  webdavUsername?: string;
  webdavPassword?: string;    // 加密存储
  webdavEncrypted?: boolean;  // 默认 true
}
```

### Key 格式（保持不变）

```typescript
interface Key {
  dataType: 'Key';
  id: string;
  salt: string;
  hash: string;
  version: 3;
}

interface OldKey {
  enc: string;
  hash: string;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Pinned entries sort invariant

*For any* list of OTP entries with arbitrary pinned states, the entries getter SHALL always return all pinned entries before all unpinned entries, while preserving the relative order within each group.

**Validates: Requirements 2.3**

### Property 2: Entry reorder persistence round-trip

*For any* valid list of OTP entries and any permutation applied via the moveCode action, reading the entries back from storage SHALL produce the same order as the applied permutation.

**Validates: Requirements 2.5**

### Property 3: Storage data migration preserves all fields

*For any* valid old-format storage data (UserSettings, OTP entries, and encryption keys in the existing chrome.storage format), the migration process SHALL produce equivalent data accessible through the new Pinia stores, with all field values preserved.

**Validates: Requirements 2.8, 6.7**

### Property 4: OTP countdown warning state

*For any* OTP entry with period P and current time second S, the warning state SHALL be active if and only if the remaining time (P - (S % P)) is less than 5 seconds.

**Validates: Requirements 4.6**

### Property 5: WebDAV URL validation rejects non-HTTPS

*For any* string that does not begin with "https://", the WebDAV URL validator SHALL reject it and return an error. Conversely, for any valid HTTPS URL within the 2048 character limit, the validator SHALL accept it.

**Validates: Requirements 5.3**

### Property 6: Encryption round-trip compatibility

*For any* valid OTP entry data and any password, encrypting the data using CryptoJS AES and then decrypting it SHALL produce the original data. Additionally, data encrypted by the pre-migration code SHALL be correctly decryptable by the post-migration code.

**Validates: Requirements 5.9, 6.6**

### Property 7: Failed migration preserves original data

*For any* storage state where migration encounters an error (corrupted entries, invalid format, I/O failure), the original storage data SHALL remain completely unchanged after the failed migration attempt.

**Validates: Requirements 6.8**

## Error Handling

### 构建错误

| 错误场景 | 处理方式 |
|---|---|
| TypeScript 类型错误 | Vite 构建失败，输出详细错误位置 |
| Vue SFC 编译错误 | 开发模式下 HMR overlay 显示错误 |
| UnoCSS 配置错误 | 构建时报错，提示配置问题 |
| 入口点缺失 | 构建失败，列出缺失的入口文件 |

### 运行时错误

| 错误场景 | 处理方式 |
|---|---|
| WebDAV 连接超时（30s） | 显示连接失败提示，保留凭据 |
| WebDAV 认证失败（401） | 清除凭据，提示重新配置 |
| WebDAV 服务器错误（5xx） | 显示服务器错误提示，允许重试 |
| 加密/解密失败 | 保留原始数据，显示错误提示 |
| 数据迁移失败 | 回滚所有更改，保留原始数据，显示迁移失败提示 |
| 存储配额超出 | 提示用户清理数据或切换存储位置 |
| OTP 密钥格式无效 | 标记条目为 Invalid 状态，不影响其他条目 |

### WebDAV 特定错误处理

```typescript
class WebDAVError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public shouldClearCredentials: boolean = false
  ) {
    super(message);
  }
}

// 错误处理策略
// - 401: 清除凭据，通知用户
// - 403: 提示权限不足
// - 404: 自动创建目录后重试
// - 409: 冲突，覆盖写入
// - 5xx: 显示服务器错误，允许重试
// - 超时: 30秒超时，显示连接失败
// - 网络错误: 显示网络不可达提示
```

## Testing Strategy

### 测试框架选择

- **单元测试**: Vitest（与 Vite 原生集成）
- **属性测试**: fast-check（TypeScript 属性测试库）
- **组件测试**: @vue/test-utils + Vitest
- **E2E 测试**: Playwright（浏览器扩展测试）

### 属性测试（Property-Based Testing）

使用 `fast-check` 库实现属性测试，每个属性测试最少运行 100 次迭代。

每个属性测试必须包含引用设计文档属性的标签注释：

```typescript
// Feature: extension-modernization, Property 1: Pinned entries sort invariant
test.prop([fc.array(fc.record({...}))], (entries) => {
  // ...
});
```

**属性测试覆盖范围**：
- Property 1: 条目排序逻辑（纯函数，输入空间大）
- Property 2: 条目重排序持久化（round-trip）
- Property 3: 数据迁移兼容性（round-trip）
- Property 4: 倒计时警告状态计算（纯函数）
- Property 5: URL 验证逻辑（输入空间大）
- Property 6: 加密解密 round-trip
- Property 7: 迁移失败安全性

### 单元测试

单元测试覆盖以下场景：
- 各主题的 CSS 变量正确性（6 个具体示例）
- WebDAV 401 响应处理
- WebDAV 超时处理
- 备份文件名格式
- 浏览器 API 降级逻辑
- OTP 代码生成（已有测试，保持）

### 集成测试

- 各浏览器扩展加载和基本功能
- WebDAV 服务器交互（使用 mock server）
- 构建产物完整性验证

### 冒烟测试

- Vite 构建成功完成
- 所有入口点产物存在
- TypeScript 零类型错误
- ESLint 零 error 违规
- 无 Sass 残留依赖
- Manifest V3 结构正确
