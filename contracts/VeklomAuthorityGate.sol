// SPDX-License-Identifier: Apache-2.0
pragma solidity >=0.8.24;

/**
 * @title VeklomAuthorityGate
 * @notice On-chain Smart Allowance spending gate for autonomous AI agents on Base L2 / Base Sepolia.
 *         Enforces hard per-transaction caps, 24-hour rolling daily budgets, and an operator kill switch
 *         directly at the EVM execution layer so runaway agents revert atomically with zero funds lost.
 */
contract VeklomAuthorityGate {
    address public owner;
    address public agent;

    // Limits denominated in USDC 6-decimal base units (e.g., 150_000_000 = $150.00 USDC)
    uint256 public dailyLimit;
    uint256 public perTxCap;
    uint256 public dailySpent;
    uint256 public windowStart;
    bool public emergencyPaused;

    uint256 public totalAuthorizedCount;
    uint256 public totalAuthorizedVolume;

    uint256 public constant WINDOW_DURATION = 1 days;

    error UnauthorizedCaller(address caller);
    error EmergencyPaused();
    error InvalidAddress();
    error InvalidAmount();
    error InvalidLimits(uint256 dailyLimit, uint256 perTxCap);
    error ExceedsPerTxCap(uint256 requested, uint256 cap);
    error ExceedsDailyLimit(uint256 projected, uint256 limit);

    event SpendAuthorized(
        address indexed caller,
        address indexed recipient,
        uint256 amount,
        uint256 dailySpentAfter,
        bytes32 indexed intentHash
    );
    event LimitsUpdated(uint256 dailyLimit, uint256 perTxCap);
    event EmergencyPauseUpdated(bool paused);
    event AgentUpdated(address indexed previousAgent, address indexed newAgent);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    modifier onlyOwner() {
        if (msg.sender != owner) revert UnauthorizedCaller(msg.sender);
        _;
    }

    constructor(address initialAgent, uint256 initialDailyLimit, uint256 initialPerTxCap) {
        if (initialAgent == address(0)) revert InvalidAddress();
        if (initialDailyLimit == 0 || initialPerTxCap == 0 || initialPerTxCap > initialDailyLimit) {
            revert InvalidLimits(initialDailyLimit, initialPerTxCap);
        }
        owner = msg.sender;
        agent = initialAgent;
        dailyLimit = initialDailyLimit;
        perTxCap = initialPerTxCap;
        windowStart = block.timestamp;

        emit OwnershipTransferred(address(0), msg.sender);
        emit AgentUpdated(address(0), initialAgent);
        emit LimitsUpdated(initialDailyLimit, initialPerTxCap);
    }

    function _effectiveDailySpent() internal view returns (uint256) {
        if (block.timestamp >= windowStart + WINDOW_DURATION) {
            return 0;
        }
        return dailySpent;
    }

    /**
     * @notice Enforces Smart Allowance rules on-chain and records authorized agent spend.
     *         Reverts atomically if paused, unauthorized, above perTxCap, or above dailyLimit.
     */
    function checkAndRecordSpend(
        uint256 amount,
        address recipient,
        bytes32 intentHash
    ) external returns (uint256 remainingDaily) {
        if (msg.sender != agent && msg.sender != owner) revert UnauthorizedCaller(msg.sender);
        if (emergencyPaused) revert EmergencyPaused();
        if (recipient == address(0)) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();
        if (amount > perTxCap) revert ExceedsPerTxCap(amount, perTxCap);

        if (block.timestamp >= windowStart + WINDOW_DURATION) {
            windowStart = block.timestamp;
            dailySpent = 0;
        }

        uint256 projected = dailySpent + amount;
        if (projected > dailyLimit) revert ExceedsDailyLimit(projected, dailyLimit);

        dailySpent = projected;
        totalAuthorizedCount += 1;
        totalAuthorizedVolume += amount;
        remainingDaily = dailyLimit - projected;

        emit SpendAuthorized(msg.sender, recipient, amount, projected, intentHash);
    }

    /**
     * @notice Read-only pre-flight check callable via eth_call with zero gas.
     */
    function simulateCheck(
        uint256 amount
    )
        external
        view
        returns (bool allowed, uint256 remainingDaily, uint256 activePerTxCap, bool paused)
    {
        uint256 currentSpent = _effectiveDailySpent();
        uint256 rem = dailyLimit > currentSpent ? dailyLimit - currentSpent : 0;
        bool ok = !emergencyPaused && amount > 0 && amount <= perTxCap && amount <= rem;
        return (ok, rem, perTxCap, emergencyPaused);
    }

    function getGateState()
        external
        view
        returns (
            address currentOwner,
            address currentAgent,
            uint256 currentDailyLimit,
            uint256 currentPerTxCap,
            uint256 currentDailySpent,
            bool isPaused,
            uint256 authorizedCount,
            uint256 authorizedVolume
        )
    {
        return (
            owner,
            agent,
            dailyLimit,
            perTxCap,
            _effectiveDailySpent(),
            emergencyPaused,
            totalAuthorizedCount,
            totalAuthorizedVolume
        );
    }

    function setLimits(uint256 newDailyLimit, uint256 newPerTxCap) external onlyOwner {
        if (newDailyLimit == 0 || newPerTxCap == 0 || newPerTxCap > newDailyLimit) {
            revert InvalidLimits(newDailyLimit, newPerTxCap);
        }
        dailyLimit = newDailyLimit;
        perTxCap = newPerTxCap;
        emit LimitsUpdated(newDailyLimit, newPerTxCap);
    }

    function setEmergencyPause(bool paused) external onlyOwner {
        emergencyPaused = paused;
        emit EmergencyPauseUpdated(paused);
    }

    function setAgent(address newAgent) external onlyOwner {
        if (newAgent == address(0)) revert InvalidAddress();
        address prev = agent;
        agent = newAgent;
        emit AgentUpdated(prev, newAgent);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert InvalidAddress();
        address prev = owner;
        owner = newOwner;
        emit OwnershipTransferred(prev, newOwner);
    }
}
