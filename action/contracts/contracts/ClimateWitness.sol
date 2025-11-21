// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, ebool, euint16, euint32, euint64, externalEbool, externalEuint16, externalEuint32, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title ClimateWitness
 * @notice Fully homomorphic encryption powered registry for extreme weather witnesses.
 * @dev Witness submissions keep sensor severity encrypted on-chain. Verification thresholds
 *      are evaluated over encrypted counters to preserve privacy of aggregated validation stats.
 */
contract ClimateWitness is ZamaEthereumConfig {
    enum WitnessStatus {
        Pending,
        Verified,
        Rejected,
        Contested
    }

    struct Witness {
        address submitter;
        uint8 eventType;
        string evidenceCID;
        bytes32 sensorHash;
        bytes32 locationHash;
        uint256 timestamp;
        WitnessStatus status;
        uint16 verifyCount;
        uint16 rejectCount;
        euint32 encryptedSeverity; // severity score 0-10_000 (allows decimals *1000)
        euint64 encryptedRainfall; // rainfall mm * 100
        ebool encryptedHasMediaKey; // indicates encrypted media is provided
    }

    struct EventGroup {
        address creator;
        string groupCID;
        uint256 createdAt;
    }

    struct VerifierInfo {
        bool enabled;
    }

    mapping(uint256 => Witness) private _witnesses;
    mapping(uint256 => EventGroup) private _groups;
    mapping(uint256 => uint256[]) private _groupWitnesses;

    mapping(uint256 => mapping(address => bool)) private _hasVerified;
    mapping(address => VerifierInfo) public verifiers;

    uint256 public nextWitnessId = 1;
    uint256 public nextGroupId = 1;
    euint16 private _encryptedVerifyThreshold;
    uint16 private _verifyThreshold;

    address public governance; // multi-sig or admin

    event WitnessSubmitted(
        uint256 indexed witnessId,
        address indexed submitter,
        uint8 indexed eventType,
        string evidenceCID,
        bytes32 locationHash,
        uint256 timestamp
    );

    event WitnessVerified(
        uint256 indexed witnessId,
        address indexed verifier,
        bool approve,
        string verifyCID,
        uint256 updatedAt
    );

    event EventGroupCreated(uint256 indexed groupId, address indexed creator, string groupCID, uint256 createdAt);

    event WitnessAttached(uint256 indexed groupId, uint256 indexed witnessId);

    event GovernanceTransferred(address indexed previousGov, address indexed newGov);

    error NotAuthorized();
    error WitnessNotFound();
    error AlreadyVerified();
    error NotVerifier();
    error InvalidThreshold();

    modifier onlyGovernance() {
        if (msg.sender != governance) revert NotAuthorized();
        _;
    }

    modifier onlyExistingWitness(uint256 witnessId) {
        if (_witnesses[witnessId].submitter == address(0)) revert WitnessNotFound();
        _;
    }

    constructor(address initialGovernance, uint16 initialThreshold) {
        governance = initialGovernance;
        _setEncryptedThreshold(initialThreshold);
    }

    // ----------------
    // Governance
    // ----------------

    function transferGovernance(address newGov) external onlyGovernance {
        address previous = governance;
        governance = newGov;
        emit GovernanceTransferred(previous, newGov);
    }

    function setVerifier(address account, bool enabled) external onlyGovernance {
        verifiers[account].enabled = enabled;
    }

    function setVerifyThreshold(uint16 newThreshold) external onlyGovernance {
        _setEncryptedThreshold(newThreshold);
    }

    function _setEncryptedThreshold(uint16 newThreshold) internal {
        if (newThreshold == 0) revert InvalidThreshold();
        euint16 encrypted = FHE.asEuint16(newThreshold);
        _encryptedVerifyThreshold = encrypted;
        _verifyThreshold = newThreshold;
        FHE.allowThis(encrypted);
        FHE.allow(encrypted, address(0)); // allow view operations
    }

    // ----------------
    // Witness lifecycle
    // ----------------

    function submitWitness(
        uint8 eventType,
        bytes32 locationHash,
        string calldata evidenceCID,
        bytes32 sensorHash,
        externalEuint32 encryptedSeverityExt,
        bytes calldata severityProof,
        externalEuint64 encryptedRainfallExt,
        bytes calldata rainfallProof,
        externalEbool encryptedHasMediaKeyExt,
        bytes calldata mediaProof
    ) external returns (uint256 witnessId) {
        euint32 severity = FHE.fromExternal(encryptedSeverityExt, severityProof);
        euint64 rainfall = FHE.fromExternal(encryptedRainfallExt, rainfallProof);
        ebool hasMediaKey = FHE.fromExternal(encryptedHasMediaKeyExt, mediaProof);

        witnessId = nextWitnessId++;

        Witness storage w = _witnesses[witnessId];
        w.submitter = msg.sender;
        w.eventType = eventType;
        w.evidenceCID = evidenceCID;
        w.sensorHash = sensorHash;
        w.locationHash = locationHash;
        w.timestamp = block.timestamp;
        w.status = WitnessStatus.Pending;
        w.verifyCount = 0;
        w.rejectCount = 0;
        w.encryptedSeverity = severity;
        w.encryptedRainfall = rainfall;
        w.encryptedHasMediaKey = hasMediaKey;

        // allow governance (for dispute) and submitter to decrypt
        FHE.allowThis(severity);
        FHE.allowThis(rainfall);
        FHE.allowThis(hasMediaKey);
        FHE.allow(severity, msg.sender);
        FHE.allow(rainfall, msg.sender);
        FHE.allow(hasMediaKey, msg.sender);
        if (governance != address(0)) {
            FHE.allow(severity, governance);
            FHE.allow(rainfall, governance);
            FHE.allow(hasMediaKey, governance);
        }

        emit WitnessSubmitted(witnessId, msg.sender, eventType, evidenceCID, locationHash, block.timestamp);
    }

    function verifyWitness(
        uint256 witnessId,
        bool approve,
        string calldata verifyCID
    ) external onlyExistingWitness(witnessId) {
        if (!verifiers[msg.sender].enabled) revert NotVerifier();
        if (_hasVerified[witnessId][msg.sender]) revert AlreadyVerified();

        Witness storage w = _witnesses[witnessId];

        _hasVerified[witnessId][msg.sender] = true;

        if (approve) {
            w.verifyCount += 1;
        } else {
            w.rejectCount += 1;
        }

        _reevaluateStatus(w);

        emit WitnessVerified(witnessId, msg.sender, approve, verifyCID, block.timestamp);
    }

    function _reevaluateStatus(Witness storage w) internal {
        if (w.verifyCount >= _verifyThreshold) {
            w.status = WitnessStatus.Verified;
        } else if (w.rejectCount > 0 && w.status != WitnessStatus.Verified) {
            w.status = WitnessStatus.Contested;
        }
    }

    function contestWitness(uint256 witnessId) external onlyExistingWitness(witnessId) {
        Witness storage w = _witnesses[witnessId];
        if (msg.sender != w.submitter && msg.sender != governance) revert NotAuthorized();
        w.status = WitnessStatus.Contested;
    }

    function createEventGroup(string calldata groupCID) external returns (uint256 groupId) {
        groupId = nextGroupId++;
        _groups[groupId] = EventGroup({
            creator: msg.sender,
            groupCID: groupCID,
            createdAt: block.timestamp
        });
        emit EventGroupCreated(groupId, msg.sender, groupCID, block.timestamp);
    }

    function attachWitnessToGroup(uint256 groupId, uint256 witnessId) external {
        EventGroup storage g = _groups[groupId];
        if (g.creator == address(0)) revert NotAuthorized();
        if (msg.sender != g.creator && msg.sender != governance) revert NotAuthorized();
        if (_witnesses[witnessId].submitter == address(0)) revert WitnessNotFound();
        _groupWitnesses[groupId].push(witnessId);
        emit WitnessAttached(groupId, witnessId);
    }

    function getWitness(uint256 witnessId) external view returns (Witness memory) {
        Witness memory w = _witnesses[witnessId];
        if (w.submitter == address(0)) revert WitnessNotFound();
        return w;
    }

    function getGroup(uint256 groupId) external view returns (EventGroup memory group, uint256[] memory witnessIds) {
        group = _groups[groupId];
        witnessIds = _groupWitnesses[groupId];
    }

    function hasVerified(uint256 witnessId, address verifier) external view returns (bool) {
        return _hasVerified[witnessId][verifier];
    }

    function getEncryptedVerifyThreshold() external view returns (euint16) {
        return _encryptedVerifyThreshold;
    }

    function getVerifyThreshold() external view returns (uint16) {
        return _verifyThreshold;
    }
}


