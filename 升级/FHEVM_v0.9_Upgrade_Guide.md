# FHEVM v0.9 & Relayer SDK 0.3.0 升级指南

## 📋 目录
- [升级概述](#升级概述)
- [依赖版本变更](#依赖版本变更)
- [合约层变更](#合约层变更)
- [前端层变更](#前端层变更)
- [Mock 环境变更](#mock-环境变更)
- [遇到的问题与解决方案](#遇到的问题与解决方案)
- [测试验证](#测试验证)
- [注意事项](#注意事项)

---

## 升级概述

### 升级目标
- **Hardhat 合约层**: 升级到 FHEVM v0.9 (Solidity `@fhevm/solidity@^0.9.1`)
- **前端 SDK**: 升级到 Relayer SDK `0.3.0-5`
- **Mock 工具**: 升级到 `@fhevm/mock-utils@0.3.0-1`

### 主要变化
1. **移除 Zama Oracle**: v0.9 不再需要 Oracle 合约
2. **配置类变更**: `SepoliaConfig` → `ZamaEthereumConfig`
3. **Mock API 变更**: `MockFhevmInstance.create` 需要第 4 个参数 `properties`
4. **SDK 格式**: 需使用 UMD 格式 (`.umd.cjs`)，不是 ES 模块格式 (`.js`)

---

## 依赖版本变更

### Hardhat 项目 (`fhevm-hardhat-template/package.json`)

```json
{
  "dependencies": {
    "@fhevm/solidity": "^0.9.1"  // 从 0.8.x 升级
  },
  "devDependencies": {
    "@fhevm/hardhat-plugin": "^0.3.0-1",  // 从 0.2.x 升级
    "@zama-fhe/relayer-sdk": "^0.3.0-5"   // 从 0.2.0 升级
    // 移除: "@zama-fhe/oracle-solidity"
  }
}
```

**安装命令**:
```bash
cd fhevm-hardhat-template
npm install @fhevm/solidity@^0.9.1 @fhevm/hardhat-plugin@^0.3.0-1 @zama-fhe/relayer-sdk@^0.3.0-5
npm uninstall @zama-fhe/oracle-solidity
```

### 前端项目 (`privymiles-frontend/package.json`)

```json
{
  "dependencies": {
    "@fhevm/mock-utils": "0.3.0-1",    // 从 0.1.0 升级
    "@zama-fhe/relayer-sdk": "^0.3.0-5" // 从 0.2.0 升级
  }
}
```

**安装命令**:
```bash
cd privymiles-frontend
npm install @fhevm/mock-utils@0.3.0-1 @zama-fhe/relayer-sdk@^0.3.0-5
```

---

## 合约层变更

### 1. 配置导入变更

**❌ 旧代码** (v0.8):
```solidity
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

contract MyContract is SepoliaConfig {
    // ...
}
```

**✅ 新代码** (v0.9):
```solidity
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

contract MyContract is ZamaEthereumConfig {
    // ...
}
```

### 2. 移除 Oracle 依赖

**v0.9 不再需要**:
- ~~`import "@zama-fhe/oracle-solidity/contracts/Oracle.sol";`~~
- ~~`Oracle` 合约相关代码~~

### 3. 编译和测试

```bash
cd fhevm-hardhat-template
npx hardhat compile
npx hardhat test
```

**部署到 Sepolia**:
```bash
npx hardhat ignition deploy ignition/modules/FitnessLeaderboard.ts --network sepolia
```

---

## 前端层变更

### 1. Relayer SDK CDN 配置

**关键文件**: `privymiles-frontend/fhevm/internal/constants.ts`

```typescript
export const SDK_CDN_URL =
  "https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.umd.cjs";
export const SDK_LOCAL_URL = "/relayer-sdk-js.umd.cjs";
```

**⚠️ 重要**: 
- 必须使用 **UMD 格式** (`.umd.cjs`)，不能使用 ES 模块格式 (`.js`)
- ES 模块格式包含 `import.meta`，无法作为普通脚本加载
- CDN 域名: `cdn.zama.org` (不是 `cdn.zama.ai`)

### 2. 下载本地备份

```bash
cd privymiles-frontend
curl -o public/relayer-sdk-js.umd.cjs \
  "https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.umd.cjs"
```

### 3. WASM 文件配置

**复制必需的 WASM 文件**:
```bash
cd privymiles-frontend
cp node_modules/@zama-fhe/relayer-sdk/dist/tfhe_bg.wasm public/
cp node_modules/@zama-fhe/relayer-sdk/dist/kms_lib_bg.wasm public/
```

**Next.js 配置** (`next.config.mjs`):
```javascript
const nextConfig = {
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
      {
        source: '/:path*.wasm',
        headers: [
          { key: 'Content-Type', value: 'application/wasm' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ];
  },
};
```

### 4. 类型定义更新

**文件**: `privymiles-frontend/fhevm/fhevmTypes.ts`

```typescript
// v0.3.0 重命名了类型
export type UserDecryptResults = RelayerSDKBundle.UserDecryptResults;

// 向后兼容别名
export type DecryptedResults = UserDecryptResults;
```

---

## Mock 环境变更

### 1. MockFhevmInstance API 变更

**文件**: `privymiles-frontend/fhevm/internal/mock/fhevmMock.ts`

**❌ 旧 API** (v0.1.0):
```typescript
const instance = await MockFhevmInstance.create(
  provider,
  provider,
  config
);
```

**✅ 新 API** (v0.3.0):
```typescript
const instance = await MockFhevmInstance.create(
  provider,
  provider,
  config,
  {
    // 第 4 个参数：properties (必需)
    inputVerifierProperties: {},
    kmsVerifierProperties: {},
  }
);
```

### 2. EIP712 域匹配

**关键修复**: `verifyingContractAddressInputVerification` 必须匹配 `InputVerifier` 合约的 EIP712 domain。

```typescript
// 查询 InputVerifier 合约的 EIP712 domain
const inputVerifierContract = new Contract(
  parameters.metadata.InputVerifierAddress,
  ["function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])"],
  provider
);
const domain = await inputVerifierContract.eip712Domain();

// 使用实际的 verifyingContract 地址
const verifyingContractAddressInputVerification = domain[4]; // index 4
```

### 3. 类型兼容性处理

```typescript
// 类型断言：MockFhevmInstance → FhevmInstance
return instance as unknown as FhevmInstance;
```

---

## 遇到的问题与解决方案

### 问题 1: ES 模块格式错误

**错误信息**:
```
Uncaught SyntaxError: Cannot use 'import.meta' outside a module
```

**原因**: 
- 下载了 ES 模块格式的 SDK (`.js`)
- 使用 `script.type = "text/javascript"` 无法加载

**解决方案**:
- 改用 UMD 格式: `relayer-sdk-js.umd.cjs`
- 保持 `script.type = "text/javascript"`

---

### 问题 2: Mock 模式断言失败

**错误信息**:
```
FhevmError: Fhevm assertion failed
```

**原因**: 
- `@fhevm/mock-utils@0.1.0` 与 v0.9 不兼容
- `verifyingContractAddressInputVerification` 地址不匹配
- `gatewayChainId` 配置不正确

**解决方案**:
1. 升级到 `@fhevm/mock-utils@0.3.0-1`
2. 动态查询 `InputVerifier` 的 EIP712 domain
3. 使用查询到的实际地址和 chainId

---

### 问题 3: MockFhevmInstance 创建失败

**错误信息**:
```
TypeError: Cannot read properties of undefined (reading 'kmsVerifierProperties')
```

**原因**: 
- v0.3.0 API 变更，`create` 方法需要第 4 个参数

**解决方案**:
```typescript
const instance = await MockFhevmInstance.create(
  provider,
  provider,
  config,
  {
    inputVerifierProperties: {},
    kmsVerifierProperties: {},
  }
);
```

---

### 问题 4: 类型定义变更

**错误信息**:
```
'"@zama-fhe/relayer-sdk/bundle"' has no exported member named 'DecryptedResults'
```

**原因**: 
- v0.3.0 重命名: `DecryptedResults` → `UserDecryptResults`

**解决方案**:
```typescript
export type UserDecryptResults = RelayerSDKBundle.UserDecryptResults;
// 向后兼容
export type DecryptedResults = UserDecryptResults;
```

---

### 问题 5: WASM 文件 404

**错误信息**:
```
GET http://localhost:3000/tfhe_bg.wasm 404 (Not Found)
```

**原因**: 
- WASM 文件未复制到 `public/` 目录

**解决方案**:
```bash
cp node_modules/@zama-fhe/relayer-sdk/dist/*.wasm public/
```

并在 `next.config.mjs` 中添加 WASM 文件的正确 headers。

---

## 测试验证

### 1. 合约测试

```bash
cd fhevm-hardhat-template
npx hardhat compile
npx hardhat test
```

**期望输出**:
```
✓ All tests passing
```

### 2. 前端构建

```bash
cd privymiles-frontend
npm run build
```

**期望输出**:
```
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Generating static pages (8/8)
```

### 3. Mock 模式测试

**启动 Hardhat 节点**:
```bash
cd fhevm-hardhat-template
npx hardhat node --verbose
```

**启动前端**:
```bash
cd privymiles-frontend
npm run dev:mock
```

**期望控制台日志**:
```
[tryFetchFHEVMHardhatNodeRelayerMetadata] FHEVM metadata: {...}
[fhevmMockCreateInstance] InputVerifier EIP712 domain chainId: 10901
[fhevmMockCreateInstance] ✅ Mock FHEVM instance created successfully
```

### 4. Sepolia 测试

**启动前端**:
```bash
npm run dev
```

**期望控制台日志**:
```
[RelayerSDKLoader] Successfully loaded from CDN
[createFhevmInstance] Using SepoliaConfig
```

---

## 注意事项

### 1. CDN 域名变更

- ✅ 正确: `cdn.zama.org`
- ❌ 错误: `cdn.zama.ai`

### 2. 文件格式选择

- ✅ 浏览器加载: **UMD 格式** (`.umd.cjs`)
- ❌ 避免: ES 模块格式 (`.js`) 除非使用 `type="module"`

### 3. Mock vs 真实环境

**Mock 模式** (`dev:mock`):
- 连接到 `localhost:8545` (chainId 31337)
- 使用 `@fhevm/mock-utils`
- 需要 Hardhat 节点运行

**真实环境** (`dev`):
- 连接到 Sepolia (chainId 11155111)
- 使用 `@zama-fhe/relayer-sdk`
- 需要真实钱包和测试网 ETH

### 4. 地址映射更新

部署合约后，**必须**更新前端地址映射文件:
```typescript
// privymiles-frontend/abi/FitnessLeaderboardAddresses.ts
export const FitnessLeaderboardAddresses = {
  "localhost": {
    "address": "0x..."  // 本地部署地址
  },
  "sepolia": {
    "address": "0x..."  // Sepolia 部署地址
  }
} as const;
```

### 5. 静态导出配置

确保 `next.config.mjs` 包含:
```javascript
const nextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  // ... headers 配置
};
```

---

## 快速升级检查清单

- [ ] 更新 Hardhat 项目依赖
- [ ] 更新合约导入 (`SepoliaConfig` → `ZamaEthereumConfig`)
- [ ] 移除 Oracle 依赖
- [ ] 编译和测试合约
- [ ] 更新前端依赖
- [ ] 修改 SDK CDN URL (使用 UMD 格式)
- [ ] 下载 SDK 文件到 `public/`
- [ ] 复制 WASM 文件到 `public/`
- [ ] 更新 `next.config.mjs` headers
- [ ] 更新类型定义 (`DecryptedResults` → `UserDecryptResults`)
- [ ] 修复 Mock 模式 (添加 `properties` 参数)
- [ ] 测试前端构建
- [ ] 测试 Mock 模式
- [ ] 测试 Sepolia 真实环境
- [ ] 更新合约地址映射

---

## 参考资源

### 官方文档
- [FHEVM v0.9 Migration Guide](https://docs.zama.ai/fhevm/guides/migration)
- [Relayer SDK Documentation](https://docs.zama.ai/fhevm/guides/frontend)

### CDN 资源
- UMD 格式: `https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.umd.cjs`
- ES 模块格式: `https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.js`

### 关键文件
- 合约配置: `fhevm-hardhat-template/contracts/*.sol`
- SDK 加载器: `privymiles-frontend/fhevm/internal/RelayerSDKLoader.ts`
- Mock 实例: `privymiles-frontend/fhevm/internal/mock/fhevmMock.ts`
- 常量配置: `privymiles-frontend/fhevm/internal/constants.ts`

---

## 升级时间线

| 步骤 | 预计时间 |
|------|----------|
| 依赖更新 | 5 分钟 |
| 合约修改 | 10 分钟 |
| 前端配置 | 15 分钟 |
| Mock 环境修复 | 20 分钟 |
| 测试验证 | 15 分钟 |
| **总计** | **~65 分钟** |

---

## 联系与支持

如有问题，请参考：
- [Zama Discord](https://discord.fhe.org)
- [FHEVM GitHub Issues](https://github.com/zama-ai/fhevm)

---

**文档版本**: 1.0  
**创建日期**: 2025-11-20  
**适用版本**: FHEVM v0.9, Relayer SDK 0.3.0-5

