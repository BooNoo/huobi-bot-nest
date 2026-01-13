import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('portfolio_log')
export class PortfolioLog {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'text' })
    timestamp: string;

    @Column({ type: 'float' })
    total_usdt_value: number;
}
