import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CryptoService, CryptoPriceMap } from './crypto.service';

@Controller('crypto')
@UseGuards(JwtAuthGuard)
export class CryptoController {
  constructor(private readonly cryptoService: CryptoService) {}

  @Get('prices')
  async getPrices(): Promise<CryptoPriceMap> {
    return this.cryptoService.getPrices();
  }
}
