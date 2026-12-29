import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { OAuth2Client } from 'google-auth-library'

export interface GoogleProfile {
  googleId: string
  email: string
  fullName: string
}

@Injectable()
export class GoogleTokenVerifier {
  private readonly logger = new Logger(GoogleTokenVerifier.name)
  private readonly client = new OAuth2Client()

  async verify(credential: string): Promise<GoogleProfile> {
    const audience = process.env.GOOGLE_CLIENT_ID
    if (!audience) throw new ServiceUnavailableException('Google sign-in is not configured')

    const payload = await this.readPayload(credential, audience)
    if (!payload?.email || !payload.email_verified) {
      throw new UnauthorizedException('Google account has no verified email')
    }

    return {
      googleId: payload.sub,
      email: payload.email,
      fullName: (payload.name?.trim() || payload.email.split('@')[0]).slice(0, 100),
    }
  }

  // Checks the signature, the issuer, the expiry time and that the token was made for this site.
  private async readPayload(idToken: string, audience: string) {
    try {
      return (await this.client.verifyIdToken({ idToken, audience })).getPayload()
    } catch (error) {
      // After the first colon the library puts the token itself, which must not reach the logs.
      this.logger.warn(`Google token refused: ${(error as Error).message.split(':')[0]}`)
      throw new UnauthorizedException('Invalid Google token')
    }
  }
}
