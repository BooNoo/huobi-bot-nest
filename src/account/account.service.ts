import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FakeAccount } from 'src/entities/fake-account.entity';
import { HuobiService } from 'src/huobi/huobi.service';

@Injectable()
export class AccountService {
    constructor(
        @InjectRepository(FakeAccount)
        private readonly fakeAccountRepository: Repository<FakeAccount>,
        private readonly huobiService: HuobiService,
    ) {}
}
