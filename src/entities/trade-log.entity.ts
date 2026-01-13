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

    @CreateDateColumn()
    timestamp: Date;
}
