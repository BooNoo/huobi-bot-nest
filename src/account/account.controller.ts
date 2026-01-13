import { Controller, Get } from '@nestjs/common';
import { FakeAccountService } from './fake-account.service';

@Controller('account')
export class AccountController {
    constructor(private readonly fakeAccountService: FakeAccountService) {}

    /**
     * Получение текущего состояния кошелька с расчётом рыночной стоимости.
     */
    @Get('portfolio')
    async getPortfolioValue() {
        return this.fakeAccountService.calculatePortfolioValue();
    }
}
