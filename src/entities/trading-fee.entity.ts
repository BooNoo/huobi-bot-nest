import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity()
@Index(['symbol']) // Add index for faster queries by symbol
export class TradingFee {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    symbol: string;

    @Column({ type: 'float' })
    makerFee: number;

    @Column({ type: 'float' })
    takerFee: number;

    @CreateDateColumn()
    lastUpdated: Date;
}
