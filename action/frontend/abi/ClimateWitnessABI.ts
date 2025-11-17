
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ClimateWitnessABI = {
  "abi": [
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "initialGovernance",
          "type": "address"
        },
        {
          "internalType": "uint16",
          "name": "initialThreshold",
          "type": "uint16"
        }
      ],
      "stateMutability": "nonpayable",
      "type": "constructor"
    },
    {
      "inputs": [],
      "name": "AlreadyVerified",
      "type": "error"
    },
    {
      "inputs": [],
      "name": "InvalidThreshold",
      "type": "error"
    },
    {
      "inputs": [],
      "name": "NotAuthorized",
      "type": "error"
    },
    {
      "inputs": [],
      "name": "NotVerifier",
      "type": "error"
    },
    {
      "inputs": [],
      "name": "WitnessNotFound",
      "type": "error"
    },
    {
      "inputs": [],
      "name": "ZamaProtocolUnsupported",
      "type": "error"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "groupId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "creator",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "string",
          "name": "groupCID",
          "type": "string"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "createdAt",
          "type": "uint256"
        }
      ],
      "name": "EventGroupCreated",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "previousGov",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "newGov",
          "type": "address"
        }
      ],
      "name": "GovernanceTransferred",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "groupId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        }
      ],
      "name": "WitnessAttached",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "submitter",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "uint8",
          "name": "eventType",
          "type": "uint8"
        },
        {
          "indexed": false,
          "internalType": "string",
          "name": "evidenceCID",
          "type": "string"
        },
        {
          "indexed": false,
          "internalType": "bytes32",
          "name": "locationHash",
          "type": "bytes32"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "WitnessSubmitted",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "verifier",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "bool",
          "name": "approve",
          "type": "bool"
        },
        {
          "indexed": false,
          "internalType": "string",
          "name": "verifyCID",
          "type": "string"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "updatedAt",
          "type": "uint256"
        }
      ],
      "name": "WitnessVerified",
      "type": "event"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "groupId",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        }
      ],
      "name": "attachWitnessToGroup",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "confidentialProtocolId",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        }
      ],
      "name": "contestWitness",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "string",
          "name": "groupCID",
          "type": "string"
        }
      ],
      "name": "createEventGroup",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "groupId",
          "type": "uint256"
        }
      ],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "getEncryptedVerifyThreshold",
      "outputs": [
        {
          "internalType": "euint16",
          "name": "",
          "type": "bytes32"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "groupId",
          "type": "uint256"
        }
      ],
      "name": "getGroup",
      "outputs": [
        {
          "components": [
            {
              "internalType": "address",
              "name": "creator",
              "type": "address"
            },
            {
              "internalType": "string",
              "name": "groupCID",
              "type": "string"
            },
            {
              "internalType": "uint256",
              "name": "createdAt",
              "type": "uint256"
            }
          ],
          "internalType": "struct ClimateWitness.EventGroup",
          "name": "group",
          "type": "tuple"
        },
        {
          "internalType": "uint256[]",
          "name": "witnessIds",
          "type": "uint256[]"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "getVerifyThreshold",
      "outputs": [
        {
          "internalType": "uint16",
          "name": "",
          "type": "uint16"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        }
      ],
      "name": "getWitness",
      "outputs": [
        {
          "components": [
            {
              "internalType": "address",
              "name": "submitter",
              "type": "address"
            },
            {
              "internalType": "uint8",
              "name": "eventType",
              "type": "uint8"
            },
            {
              "internalType": "string",
              "name": "evidenceCID",
              "type": "string"
            },
            {
              "internalType": "bytes32",
              "name": "sensorHash",
              "type": "bytes32"
            },
            {
              "internalType": "bytes32",
              "name": "locationHash",
              "type": "bytes32"
            },
            {
              "internalType": "uint256",
              "name": "timestamp",
              "type": "uint256"
            },
            {
              "internalType": "enum ClimateWitness.WitnessStatus",
              "name": "status",
              "type": "uint8"
            },
            {
              "internalType": "uint16",
              "name": "verifyCount",
              "type": "uint16"
            },
            {
              "internalType": "uint16",
              "name": "rejectCount",
              "type": "uint16"
            },
            {
              "internalType": "euint32",
              "name": "encryptedSeverity",
              "type": "bytes32"
            },
            {
              "internalType": "euint64",
              "name": "encryptedRainfall",
              "type": "bytes32"
            },
            {
              "internalType": "ebool",
              "name": "encryptedHasMediaKey",
              "type": "bytes32"
            }
          ],
          "internalType": "struct ClimateWitness.Witness",
          "name": "",
          "type": "tuple"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "governance",
      "outputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        },
        {
          "internalType": "address",
          "name": "verifier",
          "type": "address"
        }
      ],
      "name": "hasVerified",
      "outputs": [
        {
          "internalType": "bool",
          "name": "",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "nextGroupId",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "nextWitnessId",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "account",
          "type": "address"
        },
        {
          "internalType": "bool",
          "name": "enabled",
          "type": "bool"
        }
      ],
      "name": "setVerifier",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint16",
          "name": "newThreshold",
          "type": "uint16"
        }
      ],
      "name": "setVerifyThreshold",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint8",
          "name": "eventType",
          "type": "uint8"
        },
        {
          "internalType": "bytes32",
          "name": "locationHash",
          "type": "bytes32"
        },
        {
          "internalType": "string",
          "name": "evidenceCID",
          "type": "string"
        },
        {
          "internalType": "bytes32",
          "name": "sensorHash",
          "type": "bytes32"
        },
        {
          "internalType": "externalEuint32",
          "name": "encryptedSeverityExt",
          "type": "bytes32"
        },
        {
          "internalType": "bytes",
          "name": "severityProof",
          "type": "bytes"
        },
        {
          "internalType": "externalEuint64",
          "name": "encryptedRainfallExt",
          "type": "bytes32"
        },
        {
          "internalType": "bytes",
          "name": "rainfallProof",
          "type": "bytes"
        },
        {
          "internalType": "externalEbool",
          "name": "encryptedHasMediaKeyExt",
          "type": "bytes32"
        },
        {
          "internalType": "bytes",
          "name": "mediaProof",
          "type": "bytes"
        }
      ],
      "name": "submitWitness",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        }
      ],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "newGov",
          "type": "address"
        }
      ],
      "name": "transferGovernance",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "name": "verifiers",
      "outputs": [
        {
          "internalType": "bool",
          "name": "enabled",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "witnessId",
          "type": "uint256"
        },
        {
          "internalType": "bool",
          "name": "approve",
          "type": "bool"
        },
        {
          "internalType": "string",
          "name": "verifyCID",
          "type": "string"
        }
      ],
      "name": "verifyWitness",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    }
  ]
} as const;

