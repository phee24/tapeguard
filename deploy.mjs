import { ethers } from "ethers";
import fs from "fs";

const RPC = "https://testrpc.xlayer.tech/terigon";
const walletData = JSON.parse(fs.readFileSync("../hidden/xlayer-testnet-wallet.json", "utf8"));
const abi = JSON.parse(fs.readFileSync("contracts/TapeGuard.abi.json", "utf8"));
const bytecode = fs.readFileSync("contracts/TapeGuard.bytecode.txt", "utf8").trim();

const provider = new ethers.JsonRpcProvider(RPC);
const wallet = new ethers.Wallet(walletData.privateKey, provider);
console.log("deployer:", wallet.address);
const bal = await provider.getBalance(wallet.address);
console.log("balance:", ethers.formatEther(bal), "OKB");
if (bal === 0n) { console.log("NO FUNDS: claim faucet first: https://web3.okx.com/xlayer/faucet"); process.exit(2); }

const factory = new ethers.ContractFactory(abi, bytecode, wallet);
const initialCode = 7; // 4-bit combination, changeable by owner later
const contract = await factory.deploy(initialCode);
console.log("deploy tx:", contract.deploymentTransaction().hash);
await contract.waitForDeployment();
const addr = await contract.getAddress();
console.log("CONTRACT:", addr);

// on-chain verification calls
const [sum, carry, ops] = await contract.evaluateAdder(9, 7);
console.log("adder(9,7):", Number(sum), "carry:", carry, "nandOps:", Number(ops), "(expect sum 0, carry true)");
const [match] = await contract.evaluateLock(7);
console.log("evaluateLock(7):", match, "(expect true, code=7)");
const [nomatch] = await contract.evaluateLock(3);
console.log("evaluateLock(3):", nomatch, "(expect false)");
console.log("circuits: 1 =", JSON.stringify(await contract.circuits(1)));
console.log("circuits: 2 =", JSON.stringify(await contract.circuits(2)));

fs.writeFileSync("../hidden/deploy-testnet.json", JSON.stringify({
  network: "X Layer Testnet", chainId: 1952,
  contract: addr,
  deployTx: contract.deploymentTransaction().hash,
  deployer: wallet.address,
  initialCode,
  deployedAt: new Date().toISOString(),
  explorer: `https://www.okx.com/web3/explorer/xlayer-test/address/${addr}`,
  txExplorer: `https://www.okx.com/web3/explorer/xlayer-test/tx/${contract.deploymentTransaction().hash}`,
}, null, 2));
console.log("deploy info saved to ../hidden/deploy-testnet.json");
