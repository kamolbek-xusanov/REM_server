import { Injectable } from '@nestjs/common'

@Injectable()
export class AppService {
  getStatus() {
    return { name: 'UyTop API', status: 'ok' }
  }
}
