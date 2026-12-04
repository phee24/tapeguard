import { ethers } from "ethers";
const FACTORY = "0x1f09daefa827f02cbb40967cc91b259763760761";
const provider = new ethers.JsonRpcProvider("https://rpc.xlayer.tech");
const code = await provider.getCode(FACTORY);
console.log("factory code length:", code.length, "deployed:", code !== "0x");
for (const sig of ["cpuCount()", "cpuAt(uint256)"]) {
  console.log(sig, "selector:", ethers.id(sig).slice(0, 10));
}
const cpuCountData = ethers.id("cpuCount()").slice(0, 10);
const res = await provider.call({ to: FACTORY, data: cpuCountData });
console.log("cpuCount() raw:", res, "=>", Number(BigInt(res)));
// first processor address
const cpuAtData = ethers.id("cpuAt(uint256)").slice(0, 10) + "0".repeat(64);
const res2 = await provider.call({ to: FACTORY, data: cpuAtData });
console.log("cpuAt(0) raw:", res2);
const proc0 = "0x" + res2.slice(26);
console.log("processor[0]:", proc0);
// nextId() on processor 0
const nextIdData = ethers.id("nextId()").slice(0, 10);
try {
  const res3 = await provider.call({ to: proc0, data: nextIdData });
  console.log("processor[0].nextId() raw:", res3, "=>", Number(BigInt(res3)));
} catch (e) { console.log("nextId() failed:", e.message.slice(0, 200)); }
const bal = await provider.getBalance("0xf257C40fB919d3DAB03D04f68DDc453f95BaA6C8").catch(()=>null);
console.log("mainnet balance of new wallet (expect 0):", bal?.toString());
const tprovider = new ethers.JsonRpcProvider("https://testrpc.xlayer.tech/terigon");
const tbal = await tprovider.getBalance("0xf257C40fB919d3DAB03D04f68DDc453f95BaA6C8");
console.log("testnet balance of new wallet:", ethers.formatEther(tbal), "OKB");
console.log("testnet block:", await tprovider.getBlockNumber());
