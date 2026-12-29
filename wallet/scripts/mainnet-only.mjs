// Release check: no test network id in any built file except the opt-in testnets entry. Apps with a
// no-test-network gate (Zayden) scan what they bundle; the main entry and every chunk it can load must pass.
import { readdirSync, readFileSync } from 'node:fs'
export const TESTNET_IDS = /solana:(devnet|testnet)|\b(11155111|84532|421614|97|7878787|485590)\b(?=\s*[,}\])])|sepolia/i
export function offenders(dir = 'dist') {
  return readdirSync(dir)
    .filter((f) => /\.(c?js)$/.test(f) && !/^testnets\./.test(f))
    .filter((f) => TESTNET_IDS.test(readFileSync(`${dir}/${f}`, 'utf8')))
}
if (process.argv[1]?.endsWith('mainnet-only.mjs')) {
  const bad = offenders()
  if (bad.length) { console.error(`mainnet-only: test network ids in ${bad.join(', ')}`); process.exit(1) }
  console.log('mainnet-only: ok')
}
