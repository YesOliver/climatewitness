"use client";

import { useState } from "react";
import { ethers } from "ethers";

import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useClimateWitness, type WitnessRecord } from "@/hooks/useClimateWitness";

const EVENT_TYPES = [
  { value: 1, label: "暴雨", icon: "🌧️", color: "#4A90E2" },
  { value: 2, label: "台风", icon: "🌀", color: "#FF6B35" },
  { value: 3, label: "龙卷风", icon: "🌪️", color: "#9333EA" },
  { value: 4, label: "洪水", icon: "🌊", color: "#0891B2" },
  { value: 5, label: "高温", icon: "🌡️", color: "#DC2626" },
  { value: 6, label: "冰雹", icon: "🧊", color: "#6366F1" },
];

export const ClimateWitnessApp = () => {
  const { storage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const climateWitness = useClimateWitness({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage: storage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const [activeView, setActiveView] = useState<"feed" | "submit" | "verify">("feed");
  const [submitForm, setSubmitForm] = useState({
    eventType: 1,
    severityScore: 5,
    rainfallMm: 0,
    evidenceCID: "",
    sensorHash: "",
    locationHash: "",
    hasEncryptedMediaKey: false,
  });

  const [selectedWitness, setSelectedWitness] = useState<WitnessRecord | null>(null);

  const handleSubmitWitness = async () => {
    if (!climateWitness.canSubmit) return;
    
    const sensorHashBytes = submitForm.sensorHash 
      ? ethers.keccak256(ethers.toUtf8Bytes(submitForm.sensorHash))
      : ethers.ZeroHash;
    
    const locationHashBytes = submitForm.locationHash
      ? ethers.keccak256(ethers.toUtf8Bytes(submitForm.locationHash))
      : ethers.ZeroHash;

    await climateWitness.submitWitness({
      eventType: submitForm.eventType,
      severityScore: BigInt(Math.round(submitForm.severityScore * 1000)),
      rainfallMm: BigInt(Math.round(submitForm.rainfallMm * 100)),
      evidenceCID: submitForm.evidenceCID,
      sensorHash: sensorHashBytes,
      locationHash: locationHashBytes,
      hasEncryptedMediaKey: submitForm.hasEncryptedMediaKey,
    });
  };

  if (!isConnected) {
    return (
      <div className="climate-bg min-h-screen flex items-center justify-center p-6">
        <div className="glass-card max-w-2xl w-full rounded-3xl p-12 text-center card-elevation-3">
          <div className="mb-8">
            <h1 className="text-6xl font-bold mb-4 gradient-text font-['Poppins']">
              ClimateWitness
            </h1>
            <p className="text-2xl text-[var(--climate-deep-blue)] mb-2">
              极端天气见证存证
            </p>
            <p className="text-gray-600 text-lg">
              连接钱包即可提交经 FHE 加密的极端天气证据，并协同验证全球气候事件。
            </p>
          </div>
          
          <div className="space-y-6 mb-8">
            <div className="grid grid-cols-3 gap-4">
              {EVENT_TYPES.map((type) => (
                <div key={type.value} className="text-center p-4 rounded-xl bg-white/50">
                  <div className="text-4xl mb-2">{type.icon}</div>
                  <div className="text-sm font-medium text-gray-700">{type.label}</div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={connect}
            className="btn-primary text-white px-12 py-4 rounded-xl font-semibold text-lg w-full max-w-md mx-auto"
          >
            连接 MetaMask
          </button>
          
          <div className="mt-8 text-sm text-gray-500">
            <p>需要 MetaMask 钱包扩展程序</p>
            <p className="mt-1">本地开发: Chain ID 31337 (Hardhat)</p>
          </div>
        </div>
      </div>
    );
  }

  if (climateWitness.isDeployed === false) {
    return (
      <div className="climate-bg min-h-screen flex items-center justify-center p-6">
        <div className="glass-card max-w-2xl w-full rounded-3xl p-12 text-center card-elevation-3">
          <div className="text-6xl mb-6">⚠️</div>
          <h2 className="text-3xl font-bold text-[var(--climate-alert-orange)] mb-4">
            合约未部署
          </h2>
          <p className="text-gray-700 mb-6">
            ClimateWitness 合约尚未部署到当前网络 (Chain ID: {chainId})
          </p>
          <div className="bg-gray-100 rounded-xl p-4 font-mono text-sm text-left">
            <p className="text-gray-500 mb-2"># 从合约目录运行:</p>
            <p className="text-[var(--climate-deep-blue)]">
              npx hardhat deploy --network {chainId === 11155111 ? "sepolia" : "localhost"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="climate-bg min-h-screen">
      {/* Top Navigation Bar */}
      <nav className="glass-card sticky top-0 z-50 border-b border-white/20">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="text-3xl">🌪️</div>
            <div>
              <h1 className="text-2xl font-bold gradient-text font-['Poppins']">
                ClimateWitness
              </h1>
              <p className="text-xs text-gray-500">极端天气见证链</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-gray-600">
                  {accounts?.[0]?.slice(0, 6)}...{accounts?.[0]?.slice(-4)}
                </span>
              </div>
              <div className="text-xs text-gray-400">
                Chain: {chainId === 31337 ? "Hardhat" : chainId}
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-6 pb-2">
          <div className="flex space-x-2">
            {[
              { id: "feed", label: "发现", icon: "🔍" },
              { id: "submit", label: "提交证据", icon: "📸" },
              { id: "verify", label: "验证", icon: "✅" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveView(tab.id as "feed" | "submit" | "verify")}
                className={`px-6 py-2 rounded-lg font-medium transition-all ${
                  activeView === tab.id
                    ? "bg-white/90 text-[var(--climate-deep-blue)] shadow-md"
                    : "text-gray-600 hover:bg-white/50"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Feed View */}
        {activeView === "feed" && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6 card-elevation-2">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[var(--climate-deep-blue)]">
                  最新事件
                </h2>
                <button
                  onClick={climateWitness.refreshWitnesses}
                  disabled={climateWitness.isRefreshing}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-gray-50 border border-gray-200 text-sm font-medium"
                >
                  {climateWitness.isRefreshing ? "刷新中..." : "🔄 刷新"}
                </button>
              </div>

              {climateWitness.witnesses.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <div className="text-6xl mb-4">📭</div>
                  <p>暂无事件记录</p>
                  <p className="text-sm mt-2">成为第一个提交极端天气证据的见证者</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                   {climateWitness.witnesses.map((witness) => {
                    const eventType = EVENT_TYPES.find((t) => t.value === witness.eventType);
                    return (
                      <div
                         key={witness.id.toString()}
                        onClick={() => setSelectedWitness(witness)}
                        className="bg-white rounded-xl p-5 border border-gray-200 hover:border-[var(--climate-sky)] hover:shadow-lg transition-all cursor-pointer card-elevation-1"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className="text-3xl">{eventType?.icon}</div>
                            <div>
                              <h3 className="font-semibold text-gray-800">{eventType?.label}</h3>
                               <p className="text-xs text-gray-500">#{witness.id.toString()}</p>
                            </div>
                          </div>
                          <span
                            className={`status-${witness.status.toLowerCase()} text-white text-xs px-3 py-1 rounded-full font-medium`}
                          >
                            {witness.status}
                          </span>
                        </div>

                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between text-gray-600">
                            <span>验证数:</span>
                            <span className="font-semibold text-green-600">{witness.verifyCount}</span>
                          </div>
                          <div className="flex justify-between text-gray-600">
                            <span>拒绝数:</span>
                            <span className="font-semibold text-red-600">{witness.rejectCount}</span>
                          </div>
                          <div className="text-xs text-gray-400 mt-3 truncate">
                            {new Date(Number(witness.timestamp) * 1000).toLocaleString("zh-CN")}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Submit View */}
        {activeView === "submit" && (
          <div className="max-w-3xl mx-auto">
            <div className="glass-card rounded-2xl p-8 card-elevation-2">
              <h2 className="text-2xl font-bold text-[var(--climate-deep-blue)] mb-6">
                📸 提交极端天气证据
              </h2>

              <div className="space-y-6">
                {/* Event Type Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    事件类型
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {EVENT_TYPES.map((type) => (
                      <button
                        key={type.value}
                        onClick={() => setSubmitForm({ ...submitForm, eventType: type.value })}
                        className={`p-4 rounded-xl border-2 transition-all ${
                          submitForm.eventType === type.value
                            ? "border-[var(--climate-sky)] bg-blue-50"
                            : "border-gray-200 hover:border-gray-300 bg-white"
                        }`}
                      >
                        <div className="text-3xl mb-2">{type.icon}</div>
                        <div className="text-sm font-medium">{type.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Severity Score */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    严重程度 (1-10) <span className="text-[var(--climate-alert-orange)]">*FHE加密</span>
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={submitForm.severityScore}
                    onChange={(e) =>
                      setSubmitForm({ ...submitForm, severityScore: Number(e.target.value) })
                    }
                    className="w-full h-2 bg-gradient-to-r from-blue-200 to-orange-500 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-sm text-gray-600 mt-2">
                    <span>轻微</span>
                    <span className="font-bold text-lg">{submitForm.severityScore}</span>
                    <span>极端</span>
                  </div>
                </div>

                {/* Rainfall */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    降雨量 (mm) <span className="text-[var(--climate-alert-orange)]">*FHE加密</span>
                  </label>
                  <input
                    type="number"
                    value={submitForm.rainfallMm}
                    onChange={(e) =>
                      setSubmitForm({ ...submitForm, rainfallMm: Number(e.target.value) })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[var(--climate-sky)] focus:ring-2 focus:ring-blue-100 outline-none"
                    placeholder="例如: 150"
                  />
                </div>

                {/* Evidence CID */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    证据 CID (IPFS/Arweave)
                  </label>
                  <input
                    type="text"
                    value={submitForm.evidenceCID}
                    onChange={(e) =>
                      setSubmitForm({ ...submitForm, evidenceCID: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[var(--climate-sky)] focus:ring-2 focus:ring-blue-100 outline-none font-mono text-sm"
                    placeholder="Qm... 或 ar://"
                  />
                </div>

                {/* Sensor Hash */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    传感器数据标识
                  </label>
                  <input
                    type="text"
                    value={submitForm.sensorHash}
                    onChange={(e) =>
                      setSubmitForm({ ...submitForm, sensorHash: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[var(--climate-sky)] focus:ring-2 focus:ring-blue-100 outline-none font-mono text-sm"
                    placeholder="device:sensor:timestamp"
                  />
                </div>

                {/* Location Hash */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    位置标识 (可选，用于模糊化)
                  </label>
                  <input
                    type="text"
                    value={submitForm.locationHash}
                    onChange={(e) =>
                      setSubmitForm({ ...submitForm, locationHash: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[var(--climate-sky)] focus:ring-2 focus:ring-blue-100 outline-none font-mono text-sm"
                    placeholder="city:region 或留空"
                  />
                </div>

                {/* Encrypted Media Toggle */}
                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="hasMediaKey"
                    checked={submitForm.hasEncryptedMediaKey}
                    onChange={(e) =>
                      setSubmitForm({ ...submitForm, hasEncryptedMediaKey: e.target.checked })
                    }
                    className="w-5 h-5 text-[var(--climate-sky)] rounded"
                  />
                  <label htmlFor="hasMediaKey" className="text-sm text-gray-700">
                    媒体已加密 <span className="text-[var(--climate-alert-orange)]">(FHE标记)</span>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  onClick={handleSubmitWitness}
                  disabled={!climateWitness.canSubmit}
                  className={`w-full py-4 rounded-xl font-semibold text-white text-lg ${
                    climateWitness.canSubmit
                      ? "btn-alert"
                      : "bg-gray-300 cursor-not-allowed"
                  }`}
                >
                  {climateWitness.isSubmitting ? "提交中..." : "🚀 提交见证"}
                </button>

                {climateWitness.message && (
                  <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-[var(--climate-deep-blue)]">
                    {climateWitness.message}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Verify View */}
        {activeView === "verify" && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6 card-elevation-2">
              <h2 className="text-2xl font-bold text-[var(--climate-deep-blue)] mb-6">
                ✅ 验证者控制台
              </h2>
              <p className="text-gray-600 mb-4">
                作为验证者，您可以对待审核的事件进行确认或拒绝。
              </p>
              
              {climateWitness.witnesses.filter((w) => w.status === "Pending").length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <div className="text-6xl mb-4">✨</div>
                  <p>当前无待审核事件</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {climateWitness.witnesses
                    .filter((w) => w.status === "Pending")
                    .map((witness) => {
                      const eventType = EVENT_TYPES.find((t) => t.value === witness.eventType);
                      return (
                        <div
                          key={witness.id.toString()}
                          className="bg-white rounded-xl p-6 border border-gray-200 card-elevation-1"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center space-x-4">
                              <div className="text-5xl">{eventType?.icon}</div>
                              <div>
                                <h3 className="text-xl font-semibold text-gray-800">
                                  {eventType?.label}
                                </h3>
                                <p className="text-sm text-gray-500">事件 #{witness.id.toString()}</p>
                                <p className="text-xs text-gray-400 mt-1">
                                  提交者: {witness.submitter.slice(0, 6)}...{witness.submitter.slice(-4)}
                                </p>
                              </div>
                            </div>
                            <span className="status-pending text-white text-sm px-4 py-2 rounded-full">
                              待审核
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <span className="text-gray-600">验证数:</span>
                              <span className="ml-2 font-semibold text-green-600">
                                {witness.verifyCount}
                              </span>
                            </div>
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <span className="text-gray-600">拒绝数:</span>
                              <span className="ml-2 font-semibold text-red-600">
                                {witness.rejectCount}
                              </span>
                            </div>
                          </div>

                          <div className="flex space-x-3">
                            <button
                              onClick={() =>
                                climateWitness.verifyWitness({
                                  witnessId: witness.id,
                                  approve: true,
                                  verifyCID: "",
                                })
                              }
                              disabled={climateWitness.isVerifying}
                              className="flex-1 btn-primary text-white py-3 rounded-xl font-medium"
                            >
                              ✅ 确认真实
                            </button>
                            <button
                              onClick={() =>
                                climateWitness.verifyWitness({
                                  witnessId: witness.id,
                                  approve: false,
                                  verifyCID: "",
                                })
                              }
                              disabled={climateWitness.isVerifying}
                              className="flex-1 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-3 rounded-xl font-medium transition-all"
                            >
                              ❌ 拒绝
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Witness Detail Modal */}
      {selectedWitness && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 z-50"
          onClick={() => setSelectedWitness(null)}
        >
          <div
            className="glass-card max-w-2xl w-full rounded-2xl p-8 card-elevation-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-4">
                <div className="text-6xl">
                  {EVENT_TYPES.find((t) => t.value === selectedWitness.eventType)?.icon}
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-[var(--climate-deep-blue)]">
                    {EVENT_TYPES.find((t) => t.value === selectedWitness.eventType)?.label}
                  </h2>
                  <p className="text-gray-500">事件 #{selectedWitness.id.toString()}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedWitness(null)}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-white/50 rounded-xl p-4">
                <div className="text-sm text-gray-600 mb-1">状态</div>
                <span
                  className={`status-${selectedWitness.status.toLowerCase()} text-white px-4 py-2 rounded-full text-sm font-medium inline-block`}
                >
                  {selectedWitness.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/50 rounded-xl p-4">
                  <div className="text-sm text-gray-600 mb-1">验证数</div>
                  <div className="text-2xl font-bold text-green-600">
                    {selectedWitness.verifyCount}
                  </div>
                </div>
                <div className="bg-white/50 rounded-xl p-4">
                  <div className="text-sm text-gray-600 mb-1">拒绝数</div>
                  <div className="text-2xl font-bold text-red-600">
                    {selectedWitness.rejectCount}
                  </div>
                </div>
              </div>

              <div className="bg-white/50 rounded-xl p-4">
                <div className="text-sm text-gray-600 mb-1">提交者</div>
                <div className="font-mono text-sm">{selectedWitness.submitter}</div>
              </div>

              <div className="bg-white/50 rounded-xl p-4">
                <div className="text-sm text-gray-600 mb-1">提交时间</div>
                <div>{new Date(Number(selectedWitness.timestamp) * 1000).toLocaleString("zh-CN")}</div>
              </div>

              {selectedWitness.evidenceCID && (
                <div className="bg-white/50 rounded-xl p-4">
                  <div className="text-sm text-gray-600 mb-1">证据 CID</div>
                  <div className="font-mono text-xs break-all">{selectedWitness.evidenceCID}</div>
                </div>
              )}

              <button
                onClick={() => climateWitness.decryptWitness(selectedWitness.id)}
                disabled={!climateWitness.canDecrypt || climateWitness.isDecrypting}
                className={`w-full py-3 rounded-xl font-medium text-white ${
                  climateWitness.canDecrypt && !climateWitness.isDecrypting
                    ? "btn-primary"
                    : "bg-gray-300 cursor-not-allowed"
                }`}
              >
                {climateWitness.isDecrypting ? "解密中..." : "🔓 解密加密数据"}
              </button>

              {climateWitness.decryptedData[selectedWitness.id.toString()] && (
                <div className="bg-gradient-to-br from-blue-50 to-orange-50 rounded-xl p-6 border-2 border-[var(--climate-sky)]">
                  <div className="text-sm font-semibold text-[var(--climate-deep-blue)] mb-3">
                    🔓 已解密数据
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">严重程度:</span>
                      <span className="font-bold text-[var(--climate-alert-orange)]">
                        {climateWitness.decryptedData[selectedWitness.id.toString()].severity} / 10
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">降雨量:</span>
                      <span className="font-bold text-blue-600">
                        {climateWitness.decryptedData[selectedWitness.id.toString()].rainfall} mm
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">媒体加密:</span>
                      <span className="font-bold">
                        {climateWitness.decryptedData[selectedWitness.id.toString()].hasMediaKey ? "✅ 是" : "❌ 否"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FHEVM Status Indicator */}
      <div className="fixed bottom-6 right-6 glass-card rounded-xl p-4 card-elevation-2 text-sm">
        <div className="flex items-center space-x-2">
          <div
            className={`w-3 h-3 rounded-full ${
              fhevmStatus === "ready" ? "bg-green-500 animate-pulse" : "bg-yellow-500"
            }`}
          ></div>
          <span className="text-gray-700">
            FHEVM: {fhevmStatus === "ready" ? "就绪" : "加载中"}
          </span>
        </div>
        {chainId === 31337 && (
          <div className="text-xs text-gray-500 mt-1">Mock 模式 (本地)</div>
        )}
      </div>
    </div>
  );
};
