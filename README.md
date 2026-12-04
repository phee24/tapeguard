# TapeGuard ,  Circuit-Gated Access Control on X Layer

Built for the **X Layer TapeOut Accelerate** hackathon (Dec 2026).

The lock is not an if-statement: it is a NAND-gate circuit evaluated on-chain,
in the TapeOut model (NAND + LATCH → Circuit → Processor).

## What it is

A Processor-style contract on X Layer testnet (chain 1952) that:
- implements TapeOut primitives **NAND** + **LATCH** as pure on-chain functions,
- registers 2 circuits: **Circuit 1** ,  4-bit combination lock (28 NAND gates),
  **Circuit 2** ,  4-bit ripple-carry adder (60 NAND gates),
- runs a vault whose unlock decision is computed by the circuit on-chain, with a
  1-bit LATCH that locks out after 3 wrong guesses (owner-only reset).

The web app also reads live data from the official TapeOut factory on X Layer
mainnet (chain 196): `0x1f09daefa827f02cbb40967cc91b259763760761`.

## Deployed (X Layer testnet, chain 1952)

- Contract: `0xaFb235c69E2300A3a1Fff823860a038ad31529A6` (deployed 5 Dec 2026, initial code 7)
- Deploy tx: `0xc281c1fe0007c4eccf4ec8aac5e454f2f922dd24de94e75dd368afa789ef2e8b` (block 47819634, status success)
- Explorer: https://www.okx.com/web3/explorer/xlayer-test/address/0xaFb235c69E2300A3a1Fff823860a038ad31529A6
- Verified on-chain: adder(5,3) = 8, carry false, 60 NAND ops; adder(9,7) = 0, carry true; lock(7) = true, lock(3) = false; 3-strike lockout + owner reset demonstrated in 4 real txs (see `../hidden/lock-demo.json` ,  hashes only, no keys).
- Verify live: `node verify.mjs`

## Run

Open `index.html` (static page, no build step) or serve it:
`python3 -m http.server 8000`. Reads work without a wallet; writes need an
EVM wallet on X Layer Testnet (chain 1952).

## Verify

- Contract source: `contracts/TapeGuard.sol` (Solidity 0.8.24, no imports).
- Logic tests: `node test-logic.mjs` (exhaustive: adder 256 combos, lock 256 combos).
- Deploy: `node deploy.mjs` (needs testnet OKB from the official faucet).

## Links

- Live demo: https://phee24.github.io/tapeguard/
- TapeOut: https://tapeout.net/
