import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ethers } from "ethers";
import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";
import { ClimateWitnessABI } from "@/abi/ClimateWitnessABI";
import { ClimateWitnessAddresses } from "@/abi/ClimateWitnessAddresses";

export type WitnessStatus = "Pending" | "Verified" | "Rejected" | "Contested";

export type WitnessRecord = {
  id: bigint;
  submitter: string;
  eventType: number;
  evidenceCID: string;
  sensorHash: string;
  locationHash: string;
  timestamp: number;
  status: WitnessStatus;
  verifyCount: number;
  rejectCount: number;
  encryptedSeverity: string;
  encryptedRainfall: string;
  encryptedHasMediaKey: string;
  decrypted?: {
    severityScore?: bigint;
    rainfallMm?: bigint;
    hasMediaKey?: boolean;
  };
};

export type WitnessGroup = {
  id: bigint;
  creator: string;
  groupCID: string;
  createdAt: number;
  witnessIds: bigint[];
};

type SubmitPayloadInternal = {
  eventType: number;
  locationHash: string;
  evidenceCID: string;
  sensorHash: string;
  severityScore: bigint;
  rainfallMm: bigint;
  hasEncryptedMediaKey: boolean;
};

type VerifyPayloadInternal = {
  witnessId: bigint;
  approve: boolean;
  verifyCID: string;
};

type UseClimateWitnessParams = {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<(signer: ethers.JsonRpcSigner | undefined) => boolean>;
};

type InternalState = {
  witnessList: WitnessRecord[];
  groups: WitnessGroup[];
  isLoading: boolean;
  isSubmitting: boolean;
  isVerifying: boolean;
  error?: string;
};

type DecryptedCacheRecord = {
  severity: number;
  rainfall: number;
  hasMediaKey: boolean;
};

function toBigInt(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(Math.trunc(value));
  if (typeof value === "string") {
    try {
      return BigInt(value);
    } catch {
      return BigInt(0);
    }
  }
  return BigInt(0);
}

export function useClimateWitness({
  instance,
  fhevmDecryptionSignatureStorage,
  chainId,
  ethersSigner,
  ethersReadonlyProvider,
  sameChain,
  sameSigner,
}: UseClimateWitnessParams) {
  const [state, setState] = useState<InternalState>({
    witnessList: [],
    groups: [],
    isLoading: false,
    isSubmitting: false,
    isVerifying: false,
  });
  const [message, setMessage] = useState<string | undefined>(undefined);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [decryptedCache, setDecryptedCache] = useState<Record<string, DecryptedCacheRecord>>({});

  const refreshingRef = useRef(false);
  const decryptingRef = useRef(false);

  const networkConfig = useMemo(() => {
    if (!chainId) return undefined;
    return ClimateWitnessAddresses[chainId.toString() as keyof typeof ClimateWitnessAddresses];
  }, [chainId]);

  const contract = useMemo(() => {
    if (!ethersReadonlyProvider || !networkConfig?.address || networkConfig.address === ethers.ZeroAddress) {
      return undefined;
    }
    return new ethers.Contract(networkConfig.address, ClimateWitnessABI.abi, ethersReadonlyProvider);
  }, [networkConfig?.address, ethersReadonlyProvider]);

  const contractWithSigner = useMemo(() => {
    if (!ethersSigner || !networkConfig?.address || networkConfig.address === ethers.ZeroAddress) {
      return undefined;
    }
    return new ethers.Contract(networkConfig.address, ClimateWitnessABI.abi, ethersSigner);
  }, [networkConfig?.address, ethersSigner]);

  const refreshWitnesses = useCallback(async () => {
    if (!contract || refreshingRef.current) return;

    refreshingRef.current = true;
    setState((prev) => ({ ...prev, isLoading: true, error: undefined }));

    try {
      const nextId: bigint = await contract.nextWitnessId();
      const records: WitnessRecord[] = [];

      for (let i = BigInt(1); i < nextId; i = i + BigInt(1)) {
        const witness = await contract.getWitness(i);
        const status = resolveStatus(Number(witness.status));
        records.push({
          id: i,
          submitter: witness.submitter,
          eventType: Number(witness.eventType),
          evidenceCID: witness.evidenceCID,
          sensorHash: witness.sensorHash,
          locationHash: witness.locationHash,
          timestamp: Number(witness.timestamp),
          status,
          verifyCount: Number(witness.verifyCount),
          rejectCount: Number(witness.rejectCount),
          encryptedSeverity: witness.encryptedSeverity,
          encryptedRainfall: witness.encryptedRainfall,
          encryptedHasMediaKey: witness.encryptedHasMediaKey,
        });
      }

      const nextGroup: bigint = await contract.nextGroupId();
      const groupList: WitnessGroup[] = [];
      for (let g = BigInt(1); g < nextGroup; g = g + BigInt(1)) {
        const [group, witnessIds] = await contract.getGroup(g);
        if (group.creator === ethers.ZeroAddress) continue;
        groupList.push({
          id: g,
          creator: group.creator,
          groupCID: group.groupCID,
          createdAt: Number(group.createdAt),
          witnessIds: witnessIds.map((w: bigint) => w),
        });
      }

      setState((prev) => ({
        ...prev,
        witnessList: records,
        groups: groupList,
        isLoading: false,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: (error as Error)?.message ?? "无法刷新见证列表",
      }));
    } finally {
      refreshingRef.current = false;
    }
  }, [contract]);

  const decryptWitnesses = useCallback(
    async (witnessIds: bigint[]) => {
      if (!instance || !ethersSigner || !networkConfig?.address || decryptingRef.current) return;
      if (!sameChain.current?.(chainId) || !sameSigner.current?.(ethersSigner)) return;

      decryptingRef.current = true;
      setState((prev) => ({ ...prev, error: undefined }));

      try {
        const handles = state.witnessList
          .filter((w) => witnessIds.includes(w.id))
          .flatMap((w) => [
            { handle: w.encryptedSeverity, contractAddress: networkConfig.address as `0x${string}` },
            { handle: w.encryptedRainfall, contractAddress: networkConfig.address as `0x${string}` },
            { handle: w.encryptedHasMediaKey, contractAddress: networkConfig.address as `0x${string}` },
          ]);

        if (handles.length === 0) {
          decryptingRef.current = false;
          return;
        }

        const signature = await FhevmDecryptionSignature.loadOrSign(
          instance,
          [networkConfig.address as `0x${string}`],
          ethersSigner,
          fhevmDecryptionSignatureStorage
        );

        if (!signature) {
          setState((prev) => ({
            ...prev,
            error: "无法生成或加载解密签名",
          }));
          decryptingRef.current = false;
          return;
        }

        const result = await instance.userDecrypt(
          handles,
          signature.privateKey,
          signature.publicKey,
          signature.signature,
          signature.contractAddresses,
          signature.userAddress,
          signature.startTimestamp,
          signature.durationDays
        );

        const resultMap = result as unknown as Record<string, string | number | bigint>;
        setDecryptedCache((prev) => {
          const next = { ...prev };
          for (const id of witnessIds) {
            const witness = state.witnessList.find((w) => w.id === id);
            if (!witness) continue;
            const severityRaw = toBigInt(resultMap[witness.encryptedSeverity]);
            const rainfallRaw = toBigInt(resultMap[witness.encryptedRainfall]);
            const hasMediaRaw = toBigInt(resultMap[witness.encryptedHasMediaKey]);
            next[id.toString()] = {
              severity: Number(severityRaw) / 1000,
              rainfall: Number(rainfallRaw) / 100,
              hasMediaKey: hasMediaRaw !== BigInt(0),
            };
          }
          return next;
        });
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: (error as Error)?.message ?? "解密失败",
        }));
      } finally {
        decryptingRef.current = false;
      }
    },
    [
      chainId,
      instance,
      networkConfig?.address,
      sameChain,
      sameSigner,
      ethersSigner,
      state.witnessList,
      fhevmDecryptionSignatureStorage,
    ]
  );

  const submitWitness = useCallback(
    async (payload: SubmitPayloadInternal) => {
      if (!instance || !contractWithSigner || !ethersSigner || !networkConfig?.address) {
        setState((prev) => ({
          ...prev,
          error: "链或钱包未准备好",
        }));
        return;
      }

      setState((prev) => ({ ...prev, isSubmitting: true, error: undefined }));

      try {
        const severityInput = instance.createEncryptedInput(
          networkConfig.address as `0x${string}`,
          ethersSigner.address as `0x${string}`
        );
        severityInput.add32(payload.severityScore);
        const severityEnc = await severityInput.encrypt();

        const rainfallInput = instance.createEncryptedInput(
          networkConfig.address as `0x${string}`,
          ethersSigner.address as `0x${string}`
        );
        rainfallInput.add64(payload.rainfallMm);
        const rainfallEnc = await rainfallInput.encrypt();

        const mediaInput = instance.createEncryptedInput(
          networkConfig.address as `0x${string}`,
          ethersSigner.address as `0x${string}`
        );
        mediaInput.addBool(payload.hasEncryptedMediaKey);
        const mediaEnc = await mediaInput.encrypt();

        const tx = await contractWithSigner.submitWitness(
          payload.eventType,
          payload.locationHash,
          payload.evidenceCID,
          payload.sensorHash,
          severityEnc.handles[0],
          severityEnc.inputProof,
          rainfallEnc.handles[0],
          rainfallEnc.inputProof,
          mediaEnc.handles[0],
          mediaEnc.inputProof
        );
        const receipt = await tx.wait();
        if (!receipt?.status) {
          throw new Error("交易未成功");
        }

        setMessage("见证提交成功，等待区块确认与验证者审核。");
        await refreshWitnesses();
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: (error as Error)?.message ?? "提交见证失败",
        }));
      } finally {
        setState((prev) => ({ ...prev, isSubmitting: false }));
      }
    },
    [contractWithSigner, instance, networkConfig?.address, refreshWitnesses, ethersSigner]
  );

  const verifyWitness = useCallback(
    async ({ witnessId, approve, verifyCID }: VerifyPayloadInternal) => {
      if (!contractWithSigner) {
        setState((prev) => ({ ...prev, error: "缺少签名钱包" }));
        return;
      }

      setState((prev) => ({ ...prev, isVerifying: true, error: undefined }));

      try {
        const tx = await contractWithSigner.verifyWitness(witnessId, approve, verifyCID);
        const receipt = await tx.wait();
        if (!receipt?.status) {
          throw new Error("验证交易失败");
        }

        setMessage(approve ? "已确认该见证。" : "已拒绝该见证。");
        await refreshWitnesses();
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: (error as Error)?.message ?? "验证失败",
        }));
      } finally {
        setState((prev) => ({ ...prev, isVerifying: false }));
      }
    },
    [contractWithSigner, refreshWitnesses]
  );

  const createGroup = useCallback(
    async (groupCID: string) => {
      if (!contractWithSigner) {
        setState((prev) => ({ ...prev, error: "缺少签名钱包" }));
        return;
      }
      try {
        const tx = await contractWithSigner.createEventGroup(groupCID);
        const receipt = await tx.wait();
        if (!receipt?.status) {
          throw new Error("创建事件组失败");
        }
        await refreshWitnesses();
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: (error as Error)?.message ?? "创建事件组失败",
        }));
      }
    },
    [contractWithSigner, refreshWitnesses]
  );

  const attachWitnessToGroup = useCallback(
    async (groupId: bigint, witnessId: bigint) => {
      if (!contractWithSigner) {
        setState((prev) => ({ ...prev, error: "缺少签名钱包" }));
        return;
      }
      try {
        const tx = await contractWithSigner.attachWitnessToGroup(groupId, witnessId);
        const receipt = await tx.wait();
        if (!receipt?.status) {
          throw new Error("关联见证失败");
        }
        await refreshWitnesses();
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: (error as Error)?.message ?? "关联见证失败",
        }));
      }
    },
    [contractWithSigner, refreshWitnesses]
  );

  const decryptWitness = useCallback(
    async (witnessId: bigint) => {
      setIsDecrypting(true);
      try {
        await decryptWitnesses([witnessId]);
      } finally {
        setIsDecrypting(false);
      }
    },
    [decryptWitnesses]
  );

  useEffect(() => {
    if (!contract) return;
    refreshWitnesses();
  }, [contract, refreshWitnesses]);

  const canSubmit = useMemo(() => {
    return Boolean(instance && contractWithSigner && ethersSigner && networkConfig?.address);
  }, [instance, contractWithSigner, ethersSigner, networkConfig?.address]);

  const canDecrypt = useMemo(() => {
    return Boolean(instance && ethersSigner && networkConfig?.address);
  }, [instance, ethersSigner, networkConfig?.address]);

  const isDeployed = useMemo(() => {
    return Boolean(networkConfig?.address && networkConfig.address !== ethers.ZeroAddress);
  }, [networkConfig?.address]);

  const isRefreshing = state.isLoading;

  return {
    witnesses: state.witnessList,
    groups: state.groups,
    isRefreshing,
    isSubmitting: state.isSubmitting,
    isVerifying: state.isVerifying,
    error: state.error,
    message,
    isDecrypting,
    decryptedData: decryptedCache,
    networkConfig,
    isDeployed,
    canSubmit,
    canDecrypt,
    refreshWitnesses,
    submitWitness,
    verifyWitness,
    decryptWitness,
    createGroup,
    attachWitnessToGroup,
  };
}

function resolveStatus(status: number): WitnessStatus {
  switch (status) {
    case 1:
      return "Verified";
    case 2:
      return "Rejected";
    case 3:
      return "Contested";
    default:
      return "Pending";
  }
}


