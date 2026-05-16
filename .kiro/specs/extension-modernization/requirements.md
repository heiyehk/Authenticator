# Requirements Document

## Introduction

对 Authenticator 浏览器扩展进行全面现代化重构。主要包括：将构建工具从 Webpack 迁移到 Vite，将 Vue 2 升级到 Vue 3（含 Composition API），将 Sass 样式替换为 UnoCSS 原子化方案，UI 升级为现代化风格，以及新增 WebDAV 同步备份功能。同时对代码进行整体优化和依赖库升级。

## Glossary

- **Extension**：Authenticator 浏览器扩展应用，支持 Chrome、Firefox、Edge 浏览器
- **Build_System**：项目构建系统，负责编译、打包和输出扩展产物
- **UI_Layer**：用户界面层，包含所有 Vue 组件和样式
- **State_Manager**：状态管理模块，负责管理应用全局状态
- **Backup_System**：备份同步系统，负责将 OTP 数据备份到云端存储服务
- **WebDAV_Provider**：WebDAV 备份提供者，通过 WebDAV 协议与远程服务器同步数据
- **Entry**：一条 OTP 账户记录，包含密钥、发行者、账户名等信息
- **Encryption_Module**：加密模块，负责对 OTP 数据进行加密和解密

## Requirements

### Requirement 1: Vite 构建系统迁移

**User Story:** 作为开发者，我希望将构建工具从 Webpack 迁移到 Vite，以获得更快的开发体验和更简洁的构建配置。

#### Acceptance Criteria

1. THE Build_System SHALL 使用 Vite 作为开发和生产环境的构建工具
2. THE Build_System SHALL 支持构建 Chrome、Firefox、Edge 三种浏览器扩展产物，每种产物使用对应的 manifest 文件（manifest-chrome.json、manifest-firefox.json、manifest-edge.json）
3. THE Build_System SHALL 支持 TypeScript 文件的编译和类型检查
4. THE Build_System SHALL 支持 Vue 单文件组件（SFC）的编译
5. WHILE 处于开发模式时，THE Build_System SHALL 对 popup、options、import 页面提供热模块替换（HMR）功能
6. THE Build_System SHALL 正确处理以下全部入口点的打包：argon、background、content、popup、import、options、qrdebug、permissions
7. THE Build_System SHALL 生成符合 Manifest V3 规范的扩展产物目录结构，包含 dist（JS 产物）、css、images、_locales、view 目录
8. WHEN 执行生产构建时，THE Build_System SHALL 对 JavaScript 代码进行压缩，生产产物总体积不超过未压缩产物体积的 50%
9. THE Build_System SHALL 正确处理静态资源（图片、字体文件、.wasm 文件）的打包和引用路径

### Requirement 2: Vue 3 框架升级

**User Story:** 作为开发者，我希望将 Vue 2 升级到 Vue 3，以使用 Composition API 和更好的 TypeScript 支持。

#### Acceptance Criteria

1. THE UI_Layer SHALL 使用 Vue 3 框架及 Composition API 编写所有单文件组件，不使用 Options API
2. THE UI_Layer SHALL 使用 `<script setup>` 语法糖编写单文件组件
3. THE State_Manager SHALL 使用 Pinia 替代 Vuex 进行状态管理，并为每个现有 Vuex 模块（Accounts、Backup、Menu、Style、Notification、Qr、CurrentView、i18n、Permissions、Advisor）创建对应的 Pinia store，保留其现有的状态字段、getter 和 action 功能
4. THE UI_Layer SHALL 保留现有的所有功能页面（主页、菜单、备份、设置、添加账户、导入）
5. WHEN 用户通过拖拽操作调整 OTP 条目顺序后，THE UI_Layer SHALL 将新的排列顺序持久化到浏览器存储中
6. THE UI_Layer SHALL 使用 Vue 3 的 `ref` 和 `reactive` API 管理组件内响应式数据
7. THE UI_Layer SHALL 使用 Vue 3 的 `defineProps` 和 `defineEmits` 宏定义组件接口
8. WHEN 从 Vue 2 版本升级后首次加载时，THE State_Manager SHALL 兼容读取已有的浏览器存储数据，无需用户手动迁移

### Requirement 3: UnoCSS 样式系统替换

**User Story:** 作为开发者，我希望将 Sass 替换为 UnoCSS，以获得更高效的原子化 CSS 开发体验和更小的样式产物体积。

#### Acceptance Criteria

1. THE UI_Layer SHALL 使用 UnoCSS 作为唯一的 CSS 工具链，生产构建产物中不得包含任何由 Sass/SCSS 编译生成的样式文件
2. THE UI_Layer SHALL 移除所有 Sass/SCSS 依赖，包括 sass/ 目录下的全部 .scss 文件、package.json 中的 sass devDependency、以及构建配置中的 Sass loader 相关配置
3. THE Build_System SHALL 集成 UnoCSS 插件，构建产物中仅包含页面实际使用的原子化 CSS 类，未使用的样式规则不得出现在最终产物中
4. THE UI_Layer SHALL 支持现有全部 6 种主题（normal、dark、accessibility、simple、compact、flat）的切换，切换时通过 body 元素的 CSS 类名（如 theme-dark、theme-accessibility）应用对应主题的设计令牌
5. THE UI_Layer SHALL 为每种主题定义完整的颜色令牌集合，迁移后各主题的视觉表现（颜色、间距、圆角）与迁移前 Sass 版本保持一致
6. THE UI_Layer SHALL 通过 UnoCSS shortcuts 或 rules 配置实现可复用的自定义样式组合，不得在 Vue 组件中使用 Sass/SCSS 语法的 `<style>` 块
7. WHEN 构建产物生成时，THE Build_System SHALL 确保最终 CSS 产物体积不超过迁移前 Sass 编译产物体积的 100%

### Requirement 4: UI 现代化升级

**User Story:** 作为用户，我希望扩展界面更加美观现代，以获得更好的使用体验。

#### Acceptance Criteria

1. THE UI_Layer SHALL 采用现代化的视觉设计风格，包含圆角（最小 4px）、阴影和适当的间距（元素间最小 8px）
2. THE UI_Layer SHALL 使用平滑的过渡动画（持续时间 150ms-300ms）处理页面切换和元素状态变化
3. THE UI_Layer SHALL 在 320px 宽度的弹出窗口中正确显示所有内容，无水平溢出或截断
4. THE UI_Layer SHALL 提供清晰的视觉层次结构区分标题、内容和操作区域
5. THE UI_Layer SHALL 对 OTP 验证码使用等宽字体显示，并提供倒计时进度指示（圆形或线性进度条）
6. WHEN OTP 验证码剩余有效时间少于 5 秒时，THE UI_Layer SHALL 通过视觉变化（如颜色从正常色变为警告色）提醒用户
7. THE UI_Layer SHALL 符合 WCAG 2.1 AA 级别的无障碍访问标准，所有交互元素的颜色对比度不低于 4.5:1

### Requirement 5: WebDAV 同步备份功能

**User Story:** 作为用户，我希望能通过 WebDAV 协议同步备份我的 OTP 数据，以便使用自建服务器或支持 WebDAV 的网盘进行数据备份。

#### Acceptance Criteria

1. THE Backup_System SHALL 支持 WebDAV 作为备份提供者，与现有的 Google Drive、Dropbox、OneDrive 并列显示在备份服务列表中
2. WHEN 用户配置 WebDAV 连接时，THE WebDAV_Provider SHALL 要求用户提供服务器地址（完整 HTTPS URL，最大长度 2048 字符）、用户名（最大长度 256 字符）和密码（最大长度 256 字符）
3. IF 用户提供的服务器地址不以 "https://" 开头，THEN THE WebDAV_Provider SHALL 拒绝该地址并向用户显示错误提示，说明仅支持 HTTPS 协议
4. WHEN 执行备份上传时，THE WebDAV_Provider SHALL 将加密后的 OTP 数据以 JSON 文件格式上传到用户配置的服务器根路径下
5. THE WebDAV_Provider SHALL 使用日期作为备份文件名（格式：YYYYMMDD.json），若同一天重复备份则覆盖已有文件
6. WHEN WebDAV 服务器返回认证失败（HTTP 401）时，THE WebDAV_Provider SHALL 通知用户凭据无效并清除已保存的凭据
7. IF WebDAV 服务器在 30 秒内未响应或不可达，THEN THE WebDAV_Provider SHALL 向用户显示连接失败的错误提示并保留已配置的凭据
8. WHEN 用户请求验证连接状态时，THE WebDAV_Provider SHALL 向 WebDAV 服务器发送验证请求，并显示当前已认证的用户名或连接失败状态
9. THE Backup_System SHALL 支持对 WebDAV 备份数据进行加密，使用与其他备份提供者相同的加密开关和加密机制（默认启用加密）

### Requirement 6: 代码优化与依赖升级

**User Story:** 作为开发者，我希望优化代码质量并升级过时的依赖库，以提高项目的可维护性和安全性。

#### Acceptance Criteria

1. THE Extension SHALL 将所有 dependencies 和 devDependencies 升级到与项目兼容的最新稳定版本（major 版本升级需确保无破坏性变更）
2. THE Extension SHALL 移除不再需要的依赖（vue2-dragula、vuex、sass、webpack、webpack-cli、webpack-merge、fork-ts-checker-webpack-plugin、base64-loader、ts-loader、url-loader、vue-loader、vue-svg-loader、vue-template-compiler）
3. THE Extension SHALL 使用 ESLint 9+ flat config 和 Prettier 3+ 进行代码规范检查，且代码库通过检查时产生零 error 级别违规
4. THE Backup_System SHALL 使用 Fetch API 替代 XMLHttpRequest 进行网络请求
5. THE Extension SHALL 使用 async/await 模式替代回调和手动 Promise 构造
6. THE Encryption_Module SHALL 保持与现有 CryptoJS AES 加密算法和数据格式的兼容性，确保升级后能正确解密升级前加密的 OTP 数据和备份文件
7. WHEN 用户从旧版本升级时，THE Extension SHALL 自动迁移已有的设置（UserSettings）、OTP 条目数据和加密密钥，无需用户手动操作
8. IF 数据迁移过程中发生错误，THEN THE Extension SHALL 保留原始数据不做修改，并向用户显示迁移失败的错误提示

### Requirement 7: 浏览器扩展兼容性

**User Story:** 作为用户，我希望重构后的扩展在所有支持的浏览器上正常工作。

#### Acceptance Criteria

1. THE Extension SHALL 在 Chrome 浏览器（Manifest V3，版本 88 及以上）上成功加载、渲染弹出界面并执行所有核心功能（OTP 生成、二维码扫描、自动填充、备份）
2. THE Extension SHALL 在 Firefox 浏览器（Manifest V3，版本 126.0 及以上）上成功加载、渲染弹出界面并执行所有核心功能（OTP 生成、二维码扫描、自动填充、备份）
3. THE Extension SHALL 在 Edge 浏览器（Manifest V3，版本 88 及以上）上成功加载、渲染弹出界面并执行所有核心功能（OTP 生成、二维码扫描、自动填充、备份）
4. THE Extension SHALL 在所有支持的浏览器上保留 scan-qr 键盘快捷键命令，触发后在当前页面注入内容脚本并启动二维码捕获界面
5. THE Extension SHALL 在所有支持的浏览器上保留 autofill 键盘快捷键命令，触发后将匹配的 OTP 代码填充到当前页面的目标输入框中
6. THE Extension SHALL 在所有支持的浏览器上保留右键菜单集成功能，点击后打开包含当前页面 URL 上下文的弹出窗口
7. WHEN 内容脚本通过 chrome.scripting.executeScript 注入到当前标签页时，THE Extension SHALL 成功注入脚本并建立与 background service worker 的消息通信
8. IF 某浏览器不支持特定 API（如 Chrome 的 oauth2 identity.getAuthToken 在 Firefox 中不可用），THEN THE Extension SHALL 通过替代方式（如 identity.launchWebAuthFlow）提供等效功能，且不影响用户可见的功能结果
