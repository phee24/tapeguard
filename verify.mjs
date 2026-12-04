import { ethers } from "ethers";
import fs from "fs";

const RPC = "https://testrpc.xlayer.tech/terigon";
const ADDR = "0xaFb235c69E2300A3a1Fff823860a038ad31529A6";
const abi = JSON.parse(fs.readFileSync("/home/hatch/workspace/hackathons-dec-2026/xlayer-tapeout/app/contracts/TapeGuard.abi.json", "utf8"));

const provider = new ethers.JsonRpcProvider(RPC);
const c = new ethers.Contract(ADDR, abi, provider);

const code = await provider.getCode(ADDR);
console.log("code length:", (code.length - 2) / 2, "bytes");
const [sum, carry, ops] = await c.evaluateAdder(9, 7);
console.log("adder(9,7): sum", Number(sum), "carry", carry, "nandOps", Number(ops), "(expect sum 0, carry true)");
const [m7] = await c.evaluateLock(7);
console.log("evaluateLock(7):", m7, "(expect true)");
const [m3] = await c.evaluateLock(3);
console.log("evaluateLock(3):", m3, "(expect false)");
const ser = (v) => JSON.stringify(v, (k, x) => typeof x === "bigint" ? x.toString() : x);
console.log("circuits(1):", ser(await c.circuits(1)));
console.log("circuits(2):", ser(await c.circuits(2)));
console.log("PROCESSOR_NAME:", await c.PROCESSOR_NAME());
console.log("VERSION:", await c.VERSION());
console.log("CODE_BITS:", Number(await c.CODE_BITS()));
console.log("MAX_FAILED_ATTEMPTS:", Number(await c.MAX_FAILED_ATTEMPTS()));
console.log("nextCircuitId:", Number(await c.nextCircuitId()));
console.log("owner:", await c.owner());
console.log("lockedOut:", await c.lockedOut());
console.log("unlocked:", await c.unlocked());
console.log("failedAttempts:", Number(await c.failedAttempts()));
console.log("latchState:", await c.latchState());
