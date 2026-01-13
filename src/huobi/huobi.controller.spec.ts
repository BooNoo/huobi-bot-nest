import { Test, TestingModule } from '@nestjs/testing';
import { HuobiController } from './huobi.controller';

describe('HuobiController', () => {
  let controller: HuobiController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HuobiController],
    }).compile();

    controller = module.get<HuobiController>(HuobiController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
