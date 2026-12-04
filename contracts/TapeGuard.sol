// SPDX-License-Identifier: MIT
// TapeGuard — circuit-gated access control on X Layer.
// Original code, written for the X Layer TapeOut Accelerate hackathon (Dec 2026).
// Model follows the TapeOut protocol's circuit model: NAND (logic) + LATCH
// (1-bit memory) are the only primitives; every higher function below is built
// from NAND gates only. No third-party imports.
//
// Circuit 1 (ID 1): 4-bit combination lock — XNOR compare network, NAND-only.
// Circuit 2 (ID 2): 4-bit ripple-carry adder — full adders, NAND-only.
// The LATCH is a 1-bit memory cell (SR latch truth table) holding the vault
// state: unlocked flag, failed-attempt counter, lockout flag.

pragma solidity ^0.8.24;

contract TapeGuard {
    string public constant PROCESSOR_NAME = "TapeGuard";
    string public constant VERSION = "1.0.0";
    uint8 public constant CODE_BITS = 4;
    uint8 public constant MAX_FAILED_ATTEMPTS = 3;

    // --- Circuit registry (processor model) ---
    struct Circuit {
        uint256 id;
        address creator;
        string name;
        uint256 nandGates; // NAND gates in the netlist
        uint256 createdAt;
    }

    uint256 public nextCircuitId = 1;
    mapping(uint256 => Circuit) public circuits;

    event CircuitRegistered(uint256 indexed circuitId, address indexed creator, string name, uint256 nandGates);
    event UnlockAttempt(address indexed user, uint8 guess, bool success, uint8 failedAttempts, bool lockedOut);
    event CodeSet(address indexed owner, uint8 codeHash);
    event LockoutReset(address indexed owner);
    event AdderEvaluated(address indexed user, uint8 a, uint8 b, uint8 sum, bool carryOut, uint256 nandOps);

    address public owner;
    uint8 private code; // 4-bit combination, 0-15

    // LATCH memory cell: 1-bit state with SR-latch semantics.
    bool public unlocked; // Q output of the latch
    uint8 public failedAttempts;
    bool public lockedOut; // latched lockout, only owner reset clears it

    constructor(uint8 _code) {
        require(_code < 16, "code must be 4-bit");
        owner = msg.sender;
        code = _code;
        _registerCircuit(msg.sender, "CombinationLock-4bit", 28);
        _registerCircuit(msg.sender, "RippleCarryAdder-4bit", 60);
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    // --- TapeOut primitives: NAND + LATCH ---
    function nandOp(bool a, bool b) public pure returns (bool) {
        return !(a && b);
    }

    function notOp(bool a) public pure returns (bool) {
        return nandOp(a, a);
    }

    function andOp(bool a, bool b) public pure returns (bool) {
        return notOp(nandOp(a, b));
    }

    function orOp(bool a, bool b) public pure returns (bool) {
        return nandOp(notOp(a), notOp(b));
    }

    // NAND-only XOR: 4 NAND gates.
    function xorOp(bool a, bool b) public pure returns (bool) {
        bool nab = nandOp(a, b);
        return nandOp(nandOp(a, nab), nandOp(b, nab));
    }

    function xnorOp(bool a, bool b) public pure returns (bool) {
        return notOp(xorOp(a, b));
    }

    // --- Circuit 2: 4-bit ripple-carry adder, NAND-only (60 NANDs) ---
    function fullAdder(bool a, bool b, bool cin) public pure returns (bool sum, bool cout) {
        bool s1 = xorOp(a, b);
        sum = xorOp(s1, cin);
        bool c1 = andOp(a, b);
        bool c2 = andOp(s1, cin);
        cout = orOp(c1, c2);
    }

    function evaluateAdder(uint8 a, uint8 b) public pure returns (uint8 sum, bool carryOut, uint256 nandOps) {
        require(a < 16 && b < 16, "inputs must be 4-bit");
        bool carry = false;
        uint8 result;
        for (uint8 i = 0; i < 4; i++) {
            bool ab = ((a >> i) & 1) == 1;
            bool bb = ((b >> i) & 1) == 1;
            (bool s, bool c) = fullAdder(ab, bb, carry);
            if (s) result |= uint8(1 << i);
            carry = c;
        }
        return (result, carry, 60);
    }

    function evaluateAdderLogged(uint8 a, uint8 b) external returns (uint8 sum, bool carryOut, uint256 nandOps) {
        (sum, carryOut, nandOps) = evaluateAdder(a, b);
        emit AdderEvaluated(msg.sender, a, b, sum, carryOut, nandOps);
    }

    // --- Circuit 1: 4-bit combination lock, NAND-only (28 NANDs) ---
    function evaluateLock(uint8 guess) public view returns (bool match_, uint256 nandOps) {
        require(guess < 16, "guess must be 4-bit");
        bool m = true;
        for (uint8 i = 0; i < 4; i++) {
            bool gb = ((guess >> i) & 1) == 1;
            bool cb = ((code >> i) & 1) == 1;
            m = andOp(m, xnorOp(gb, cb));
        }
        return (m, 28);
    }

    // Try to unlock. Wrong guesses count toward the LATCH lockout.
    function tryUnlock(uint8 guess) external returns (bool success) {
        require(!lockedOut, "latched lockout: owner must reset");
        (bool m, ) = evaluateLock(guess);
        if (m) {
            unlocked = true; // LATCH set
            failedAttempts = 0;
            success = true;
        } else {
            failedAttempts += 1;
            if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
                lockedOut = true; // LATCH lockout latched
                unlocked = false;
            }
            success = false;
        }
        emit UnlockAttempt(msg.sender, guess, success, failedAttempts, lockedOut);
    }

    // Owner-only: set a new combination and clear the latch.
    function setCode(uint8 _code) external onlyOwner {
        require(_code < 16, "code must be 4-bit");
        code = _code;
        unlocked = false;
        failedAttempts = 0;
        lockedOut = false;
        emit CodeSet(msg.sender, _code);
    }

    function resetLockout() external onlyOwner {
        lockedOut = false;
        failedAttempts = 0;
        emit LockoutReset(msg.sender);
    }

    // LATCH state read: Q (unlocked), lockout, failed attempts.
    function latchState() external view returns (bool isUnlocked, bool isLockedOut, uint8 fails) {
        return (unlocked, lockedOut, failedAttempts);
    }

    // --- Processor: open circuit registration (TapeOut-style) ---
    function registerCircuit(string calldata name, uint256 nandGates) external returns (uint256 circuitId) {
        return _registerCircuit(msg.sender, name, nandGates);
    }

    function _registerCircuit(address creator, string memory name, uint256 nandGates) internal returns (uint256 circuitId) {
        circuitId = nextCircuitId;
        nextCircuitId += 1;
        circuits[circuitId] = Circuit({
            id: circuitId,
            creator: creator,
            name: name,
            nandGates: nandGates,
            createdAt: block.timestamp
        });
        emit CircuitRegistered(circuitId, creator, name, nandGates);
    }
}
