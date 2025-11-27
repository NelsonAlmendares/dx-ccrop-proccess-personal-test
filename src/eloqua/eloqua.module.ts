import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { EloquaService } from './eloqua.service';
import { EloquaController } from './eloqua.controller';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [EloquaController],
  providers: [EloquaService],
  exports: [EloquaService],
})
export class EloquaModule {}
