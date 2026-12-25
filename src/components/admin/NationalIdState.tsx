import { encryptionAvailable } from '../../lib/crypto.ts'
import { NationalIdBanner } from './NationalIdBanner.tsx'

/** Tells the banner whether the hosting has the encryption key (never the key itself). */
export function NationalIdState() {
  return <NationalIdBanner keyReady={encryptionAvailable()} />
}
