import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatformSettings } from './entities/platform-settings.entity';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { SettingsResponseDto } from './dto/settings-response.dto';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(PlatformSettings)
    private readonly repo: Repository<PlatformSettings>
  ) {}

  async getSettings(): Promise<SettingsResponseDto> {
    let settings = await this.repo.findOne({ where: { id: 1 } });
    if (!settings) {
      settings = this.repo.create({ id: 1, topUpMinAmount: '1000' as unknown as string });
      settings = await this.repo.save(settings);
    }
    return SettingsResponseDto.fromEntity(settings);
  }

  async updateSettings(dto: UpdateSettingsDto): Promise<SettingsResponseDto> {
    let settings = await this.repo.findOne({ where: { id: 1 } });
    if (!settings) {
      settings = this.repo.create({ id: 1, topUpMinAmount: '1000' as unknown as string });
    }
    if (dto.topUpMinAmount !== undefined) {
      settings.topUpMinAmount = dto.topUpMinAmount.toFixed(2) as unknown as string;
    }
    if (dto.cryptoWalletAddress !== undefined) settings.cryptoWalletAddress = dto.cryptoWalletAddress || null;
    if (dto.bankIban !== undefined) settings.bankIban = dto.bankIban || null;
    if (dto.bankBic !== undefined) settings.bankBic = dto.bankBic || null;
    if (dto.bankBeneficiaryName !== undefined) settings.bankBeneficiaryName = dto.bankBeneficiaryName || null;
    if (dto.bankReference !== undefined) settings.bankReference = dto.bankReference || null;
    if (dto.bankName !== undefined) settings.bankName = dto.bankName || null;
    if (dto.bankAddress !== undefined) settings.bankAddress = dto.bankAddress || null;
    if (dto.clientAddress !== undefined) settings.clientAddress = dto.clientAddress || null;
    const saved = await this.repo.save(settings);
    return SettingsResponseDto.fromEntity(saved);
  }
}
