import solc from "solc";
import fs from "fs";
const source = fs.readFileSync("contracts/TapeGuard.sol", "utf8");
const input = { language: "Solidity", sources: { "TapeGuard.sol": { content: source } },
  settings: { optimizer: { enabled: true, runs: 200 }, outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } } };
const out = JSON.parse(solc.compile(JSON.stringify(input)));
if (out.errors) for (const e of out.errors) console.log(e.severity.toUpperCase(), e.formattedMessage);
const c = out.contracts["TapeGuard.sol"]["TapeGuard"];
if (!c) { console.log("COMPILE FAILED"); process.exit(1); }
fs.writeFileSync("contracts/TapeGuard.abi.json", JSON.stringify(c.abi, null, 2));
fs.writeFileSync("contracts/TapeGuard.bytecode.txt", "0x" + c.evm.bytecode.object);
console.log("COMPILED OK, bytecode bytes:", c.evm.bytecode.object.length / 2);
