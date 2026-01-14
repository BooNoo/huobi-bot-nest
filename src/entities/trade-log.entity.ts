import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class TradeLog {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    symbol: string;

    @Column()
    type: string; // buy или sell

    @Column({ type: 'float' })
    price: number;

    @Column({ type: 'float' })
    amount: number;

    @Column({ type: 'float', nullable: true })
    fee: number; // Сумма комиссии

    @Column({ type: 'varchar', nullable: true })
    orderType: string; // market или limit

    @Column({ type: 'float', nullable: true })
    priceSlippage: number; // Проскальзывание цены для рыночных ордеров

    @CreateDateColumn()
    timestamp: Date;
}
