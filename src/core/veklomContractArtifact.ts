/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * AUTO-GENERATED from contracts/VeklomAuthorityGate.sol via real solc (0.9.0+commit.e1c1dafd.Emscripten.clang).
 * Contains verified EVM creation bytecode, ABI, and 4-byte method selectors for Base Sepolia / Base Mainnet.
 */

export const VEKLOM_GATE_ARTIFACT = {
  contractName: 'VeklomAuthorityGate',
  compilerVersion: "0.9.0+commit.e1c1dafd.Emscripten.clang",
  evmVersion: 'paris',
  optimizerRuns: 200,
  bytecode: "0x608060405234801561001057600080fd5b50604051610b15380380610b1583398101604081905261002f91610171565b6001600160a01b0383166100565760405163e6c4247b60e01b815260040160405180910390fd5b811580610061575080155b8061006b57508181115b1561009757604051633cc6da4360e21b8152600481018390526024810182905260440160405180910390fd5b60008054336001600160a01b031991821681178355600180549092166001600160a01b0387161790915560028490556003839055426005556040519091907f8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e0908290a36040516001600160a01b038416906000907fee7760cb405d3beb1072ae2e716857daa45a5dd52bc1383a21173199d32c7dee908290a360408051838152602081018390527f4d4981437d0211f9e6843eb024d9ada1fa3a99514d4343d4aece106dd11524bb910160405180910390a15050506101b4565b60008060006060848603121561018657600080fd5b83516001600160a01b038116811461019d57600080fd5b602085015160409095015190969495509392505050565b610952806101c36000396000f3fe608060405234801561001057600080fd5b506004361061010b5760003560e01c8063b178760e116100a2578063c4590d3f11610071578063c4590d3f14610250578063c55fdd1f14610263578063d8d1a6571461026d578063f2fde38b14610280578063f5ff5c761461029357600080fd5b8063b178760e14610216578063ba48c21714610229578063bc3fdbe514610232578063bcf685ed1461023b57600080fd5b806367eeba0c116100de57806367eeba0c146101d05780638da5cb5b146101d9578063ad82cbea14610204578063b0c2783a1461020d57600080fd5b80630a9ea635146101105780630bc6b89c1461016557806327c830a91461017c578063346f1d8b14610199575b600080fd5b6101186102a6565b604080516001600160a01b03998a1681529890971660208901529587019490945260608601929092526080850152151560a084015260c083015260e0820152610100015b60405180910390f35b61016e60045481565b60405190815260200161015c565b6006546101899060ff1681565b604051901515815260200161015c565b6101ac6101a736600461080a565b61030e565b6040805194151585526020850193909352918301521515606082015260800161015c565b61016e60025481565b6000546101ec906001600160a01b031681565b6040516001600160a01b03909116815260200161015c565b61016e60035481565b61016e60055481565b61016e61022436600461083f565b61038d565b61016e60075481565b61016e60085481565b61024e610249366004610874565b610575565b005b61024e61025e366004610896565b61061b565b61016e6201518081565b61024e61027b3660046108b8565b6106cc565b61024e61028e366004610874565b610740565b6001546101ec906001600160a01b031681565b60008060008060008060008060008054906101000a90046001600160a01b0316600160009054906101000a90046001600160a01b03166002546003546102ea6107e4565b600654600754600854969f959e50939c50919a50985060ff16965094509092509050565b600080600080600061031e6107e4565b905060008160025411610332576000610340565b8160025461034091906108f0565b60065490915060009060ff161580156103595750600088115b801561036757506003548811155b80156103735750818811155b600354600654919a939950975060ff169550909350505050565b6001546000906001600160a01b031633148015906103b657506000546001600160a01b03163314155b156103db5760405163d86ad9cf60e01b81523360048201526024015b60405180910390fd5b60065460ff16156103ff57604051634cb3183d60e01b815260040160405180910390fd5b6001600160a01b0383166104265760405163e6c4247b60e01b815260040160405180910390fd5b836000036104475760405163162908e360e11b815260040160405180910390fd5b6003548411156104785760035460405163f7c017e360e01b81526103d2918691600401918252602082015260400190565b620151806005546104899190610909565b4210610499574260055560006004555b6000846004546104a99190610909565b90506002548111156104dc5760025460405163239d191360e11b81526103d2918391600401918252602082015260400190565b806004819055506001600760008282546104f69190610909565b92505081905550846008600082825461050f9190610909565b90915550506002546105229082906108f0565b604080518781526020810184905291935084916001600160a01b0387169133917f2ab870c151b41151fddd084b772a1530ca7bb4245e6e9d86f589e8556a3abaef910160405180910390a4509392505050565b6000546001600160a01b031633146105a25760405163d86ad9cf60e01b81523360048201526024016103d2565b6001600160a01b0381166105c95760405163e6c4247b60e01b815260040160405180910390fd5b600180546001600160a01b038381166001600160a01b0319831681179093556040519116919082907fee7760cb405d3beb1072ae2e716857daa45a5dd52bc1383a21173199d32c7dee90600090a35050565b6000546001600160a01b031633146106485760405163d86ad9cf60e01b81523360048201526024016103d2565b811580610653575080155b8061065d57508181115b1561068557604051633cc6da4360e21b815260048101839052602481018290526044016103d2565b6002829055600381905560408051838152602081018390527f4d4981437d0211f9e6843eb024d9ada1fa3a99514d4343d4aece106dd11524bb910160405180910390a15050565b6000546001600160a01b031633146106f95760405163d86ad9cf60e01b81523360048201526024016103d2565b6006805460ff19168215159081179091556040519081527fed1f3e12429ce88e77b14ddf9c2eb89f0b9e1e0faa7e33a95d0ce1bbc90a1c2f9060200160405180910390a150565b6000546001600160a01b0316331461076d5760405163d86ad9cf60e01b81523360048201526024016103d2565b6001600160a01b0381166107945760405163e6c4247b60e01b815260040160405180910390fd5b600080546001600160a01b038381166001600160a01b0319831681178455604051919092169283917f8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e09190a35050565b6000620151806005546107f79190610909565b42106108035750600090565b5060045490565b60006020828403121561081c57600080fd5b5035919050565b80356001600160a01b038116811461083a57600080fd5b919050565b60008060006060848603121561085457600080fd5b8335925061086460208501610823565b9150604084013590509250925092565b60006020828403121561088657600080fd5b61088f82610823565b9392505050565b600080604083850312156108a957600080fd5b50508035926020909101359150565b6000602082840312156108ca57600080fd5b8135801515811461088f57600080fd5b634e487b7160e01b600052601160045260246000fd5b81810381811115610903576109036108da565b92915050565b80820180821115610903576109036108da56fea2646970667358221220cb933f188b5838c4117ef9085a82ab167896fc6770f0159b737ca404f96edac364736f6c63430009000033",
  bytecodeSizeBytes: 2837,
  bytecodeSha256: "9d1ee1465210881115d9ff8a3f37a797fd2c2938b0b786e58f8931d3512a9af2",
  methodIdentifiers: {
  "WINDOW_DURATION()": "c55fdd1f",
  "agent()": "f5ff5c76",
  "checkAndRecordSpend(uint256,address,bytes32)": "b178760e",
  "dailyLimit()": "67eeba0c",
  "dailySpent()": "0bc6b89c",
  "emergencyPaused()": "27c830a9",
  "getGateState()": "0a9ea635",
  "owner()": "8da5cb5b",
  "perTxCap()": "ad82cbea",
  "setAgent(address)": "bcf685ed",
  "setEmergencyPause(bool)": "d8d1a657",
  "setLimits(uint256,uint256)": "c4590d3f",
  "simulateCheck(uint256)": "346f1d8b",
  "totalAuthorizedCount()": "ba48c217",
  "totalAuthorizedVolume()": "bc3fdbe5",
  "transferOwnership(address)": "f2fde38b",
  "windowStart()": "b0c2783a"
},
  abi: [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "initialAgent",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "initialDailyLimit",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "initialPerTxCap",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [],
    "name": "EmergencyPaused",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "projected",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "limit",
        "type": "uint256"
      }
    ],
    "name": "ExceedsDailyLimit",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "requested",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "cap",
        "type": "uint256"
      }
    ],
    "name": "ExceedsPerTxCap",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidAddress",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidAmount",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "dailyLimit",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "perTxCap",
        "type": "uint256"
      }
    ],
    "name": "InvalidLimits",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "caller",
        "type": "address"
      }
    ],
    "name": "UnauthorizedCaller",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousAgent",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newAgent",
        "type": "address"
      }
    ],
    "name": "AgentUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "bool",
        "name": "paused",
        "type": "bool"
      }
    ],
    "name": "EmergencyPauseUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "dailyLimit",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "perTxCap",
        "type": "uint256"
      }
    ],
    "name": "LimitsUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "caller",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "recipient",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "dailySpentAfter",
        "type": "uint256"
      },
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "intentHash",
        "type": "bytes32"
      }
    ],
    "name": "SpendAuthorized",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "WINDOW_DURATION",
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
    "name": "agent",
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
        "name": "amount",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "recipient",
        "type": "address"
      },
      {
        "internalType": "bytes32",
        "name": "intentHash",
        "type": "bytes32"
      }
    ],
    "name": "checkAndRecordSpend",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "remainingDaily",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "dailyLimit",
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
    "name": "dailySpent",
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
    "name": "emergencyPaused",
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
    "name": "getGateState",
    "outputs": [
      {
        "internalType": "address",
        "name": "currentOwner",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "currentAgent",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "currentDailyLimit",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "currentPerTxCap",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "currentDailySpent",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isPaused",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "authorizedCount",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "authorizedVolume",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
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
    "inputs": [],
    "name": "perTxCap",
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
        "name": "newAgent",
        "type": "address"
      }
    ],
    "name": "setAgent",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bool",
        "name": "paused",
        "type": "bool"
      }
    ],
    "name": "setEmergencyPause",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "newDailyLimit",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "newPerTxCap",
        "type": "uint256"
      }
    ],
    "name": "setLimits",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "simulateCheck",
    "outputs": [
      {
        "internalType": "bool",
        "name": "allowed",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "remainingDaily",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "activePerTxCap",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "paused",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalAuthorizedCount",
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
    "name": "totalAuthorizedVolume",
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
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "transferOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "windowStart",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
],
  sourceCode: "// SPDX-License-Identifier: Apache-2.0\npragma solidity >=0.8.24;\n\n/**\n * @title VeklomAuthorityGate\n * @notice On-chain Smart Allowance spending gate for autonomous AI agents on Base L2 / Base Sepolia.\n *         Enforces hard per-transaction caps, 24-hour rolling daily budgets, and an operator kill switch\n *         directly at the EVM execution layer so runaway agents revert atomically with zero funds lost.\n */\ncontract VeklomAuthorityGate {\n    address public owner;\n    address public agent;\n\n    // Limits denominated in USDC 6-decimal base units (e.g., 150_000_000 = $150.00 USDC)\n    uint256 public dailyLimit;\n    uint256 public perTxCap;\n    uint256 public dailySpent;\n    uint256 public windowStart;\n    bool public emergencyPaused;\n\n    uint256 public totalAuthorizedCount;\n    uint256 public totalAuthorizedVolume;\n\n    uint256 public constant WINDOW_DURATION = 1 days;\n\n    error UnauthorizedCaller(address caller);\n    error EmergencyPaused();\n    error InvalidAddress();\n    error InvalidAmount();\n    error InvalidLimits(uint256 dailyLimit, uint256 perTxCap);\n    error ExceedsPerTxCap(uint256 requested, uint256 cap);\n    error ExceedsDailyLimit(uint256 projected, uint256 limit);\n\n    event SpendAuthorized(\n        address indexed caller,\n        address indexed recipient,\n        uint256 amount,\n        uint256 dailySpentAfter,\n        bytes32 indexed intentHash\n    );\n    event LimitsUpdated(uint256 dailyLimit, uint256 perTxCap);\n    event EmergencyPauseUpdated(bool paused);\n    event AgentUpdated(address indexed previousAgent, address indexed newAgent);\n    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);\n\n    modifier onlyOwner() {\n        if (msg.sender != owner) revert UnauthorizedCaller(msg.sender);\n        _;\n    }\n\n    constructor(address initialAgent, uint256 initialDailyLimit, uint256 initialPerTxCap) {\n        if (initialAgent == address(0)) revert InvalidAddress();\n        if (initialDailyLimit == 0 || initialPerTxCap == 0 || initialPerTxCap > initialDailyLimit) {\n            revert InvalidLimits(initialDailyLimit, initialPerTxCap);\n        }\n        owner = msg.sender;\n        agent = initialAgent;\n        dailyLimit = initialDailyLimit;\n        perTxCap = initialPerTxCap;\n        windowStart = block.timestamp;\n\n        emit OwnershipTransferred(address(0), msg.sender);\n        emit AgentUpdated(address(0), initialAgent);\n        emit LimitsUpdated(initialDailyLimit, initialPerTxCap);\n    }\n\n    function _effectiveDailySpent() internal view returns (uint256) {\n        if (block.timestamp >= windowStart + WINDOW_DURATION) {\n            return 0;\n        }\n        return dailySpent;\n    }\n\n    /**\n     * @notice Enforces Smart Allowance rules on-chain and records authorized agent spend.\n     *         Reverts atomically if paused, unauthorized, above perTxCap, or above dailyLimit.\n     */\n    function checkAndRecordSpend(\n        uint256 amount,\n        address recipient,\n        bytes32 intentHash\n    ) external returns (uint256 remainingDaily) {\n        if (msg.sender != agent && msg.sender != owner) revert UnauthorizedCaller(msg.sender);\n        if (emergencyPaused) revert EmergencyPaused();\n        if (recipient == address(0)) revert InvalidAddress();\n        if (amount == 0) revert InvalidAmount();\n        if (amount > perTxCap) revert ExceedsPerTxCap(amount, perTxCap);\n\n        if (block.timestamp >= windowStart + WINDOW_DURATION) {\n            windowStart = block.timestamp;\n            dailySpent = 0;\n        }\n\n        uint256 projected = dailySpent + amount;\n        if (projected > dailyLimit) revert ExceedsDailyLimit(projected, dailyLimit);\n\n        dailySpent = projected;\n        totalAuthorizedCount += 1;\n        totalAuthorizedVolume += amount;\n        remainingDaily = dailyLimit - projected;\n\n        emit SpendAuthorized(msg.sender, recipient, amount, projected, intentHash);\n    }\n\n    /**\n     * @notice Read-only pre-flight check callable via eth_call with zero gas.\n     */\n    function simulateCheck(\n        uint256 amount\n    )\n        external\n        view\n        returns (bool allowed, uint256 remainingDaily, uint256 activePerTxCap, bool paused)\n    {\n        uint256 currentSpent = _effectiveDailySpent();\n        uint256 rem = dailyLimit > currentSpent ? dailyLimit - currentSpent : 0;\n        bool ok = !emergencyPaused && amount > 0 && amount <= perTxCap && amount <= rem;\n        return (ok, rem, perTxCap, emergencyPaused);\n    }\n\n    function getGateState()\n        external\n        view\n        returns (\n            address currentOwner,\n            address currentAgent,\n            uint256 currentDailyLimit,\n            uint256 currentPerTxCap,\n            uint256 currentDailySpent,\n            bool isPaused,\n            uint256 authorizedCount,\n            uint256 authorizedVolume\n        )\n    {\n        return (\n            owner,\n            agent,\n            dailyLimit,\n            perTxCap,\n            _effectiveDailySpent(),\n            emergencyPaused,\n            totalAuthorizedCount,\n            totalAuthorizedVolume\n        );\n    }\n\n    function setLimits(uint256 newDailyLimit, uint256 newPerTxCap) external onlyOwner {\n        if (newDailyLimit == 0 || newPerTxCap == 0 || newPerTxCap > newDailyLimit) {\n            revert InvalidLimits(newDailyLimit, newPerTxCap);\n        }\n        dailyLimit = newDailyLimit;\n        perTxCap = newPerTxCap;\n        emit LimitsUpdated(newDailyLimit, newPerTxCap);\n    }\n\n    function setEmergencyPause(bool paused) external onlyOwner {\n        emergencyPaused = paused;\n        emit EmergencyPauseUpdated(paused);\n    }\n\n    function setAgent(address newAgent) external onlyOwner {\n        if (newAgent == address(0)) revert InvalidAddress();\n        address prev = agent;\n        agent = newAgent;\n        emit AgentUpdated(prev, newAgent);\n    }\n\n    function transferOwnership(address newOwner) external onlyOwner {\n        if (newOwner == address(0)) revert InvalidAddress();\n        address prev = owner;\n        owner = newOwner;\n        emit OwnershipTransferred(prev, newOwner);\n    }\n}\n",
} as const;
