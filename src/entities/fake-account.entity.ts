import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class FakeAccount {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'float', default: 1000 })
    balance_usdt: number;

    @Column({ type: 'float', default: 0 })
    balance_btc: number;

    @Column({ type: 'float', default: 0 })
    balance_ton: number;

    @Column({ type: 'float', default: 0 })
    balance_trump: number;

    @Column({ type: 'float', default: 100 })
    usdt_limit: number;
}
