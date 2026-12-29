import { generateKeyPairSync } from 'node:crypto'
import { JwtService } from '@nestjs/jwt'
import { OAuth2Client } from 'google-auth-library'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GoogleTokenVerifier } from './google-token.verifier.js'

const pem = { publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } }
const googleKey = generateKeyPairSync('rsa', { modulusLength: 2048, ...pem } as never) as unknown as Keys
const otherKey = generateKeyPairSync('rsa', { modulusLength: 2048, ...pem } as never) as unknown as Keys

interface Keys {
  publicKey: string
  privateKey: string
}

const claims = {
  iss: 'https://accounts.google.com',
  aud: 'uytop-client',
  sub: 'g-1',
  email: 'ali@gmail.com',
  email_verified: true,
  name: 'Ali Valiyev',
}

const token = (over: object = {}, key = googleKey.privateKey, expiresIn = 600) =>
  new JwtService().sign({ ...claims, ...over }, { privateKey: key, algorithm: 'RS256', keyid: 'k1', expiresIn })

describe('GoogleTokenVerifier', () => {
  const verifier = new GoogleTokenVerifier()

  beforeEach(() => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'uytop-client')
    vi.spyOn(OAuth2Client.prototype, 'getFederatedSignonCertsAsync').mockResolvedValue({
      certs: { k1: googleKey.publicKey },
      format: 'PEM',
    } as never)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('returns the profile of a genuine token', async () => {
    expect(await verifier.verify(token())).toEqual({
      googleId: 'g-1',
      email: 'ali@gmail.com',
      fullName: 'Ali Valiyev',
    })
  })

  it('uses the email name when Google sends no full name', async () => {
    expect((await verifier.verify(token({ name: undefined }))).fullName).toBe('ali')
  })

  it.each([
    ['made for another site', () => token({ aud: 'other-client' })],
    ['from another issuer', () => token({ iss: 'https://evil.example' })],
    ['signed with another key', () => token({}, otherKey.privateKey)],
    ['that has expired', () => token({}, googleKey.privateKey, -3600)],
    ['with an unverified email', () => token({ email_verified: false })],
    ['that is not a token', () => 'abc'],
  ])('refuses a token %s', async (_name, make) => {
    await expect(verifier.verify(make())).rejects.toMatchObject({ status: 401 })
  })

  it('answers 503 when the client id is not set', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', '')
    await expect(verifier.verify(token())).rejects.toMatchObject({ status: 503 })
  })
})
