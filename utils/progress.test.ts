import { Block } from '../types';
import { calculateProgress } from './progress';

const mockBlock = (id: string, category: any, isBreak: boolean, status: 'pending' | 'completed' | 'skipped', title: string = 'Test'): Block => ({
    id, title, category, isBreak, status, startTime: '09:00', endTime: '10:00'
});

describe('calculateProgress', () => {
    it('should exclude breaks from total progress', () => {
        const blocks = [
            mockBlock('1', 'Relocation', false, 'completed'),
            mockBlock('2', 'Break', true, 'pending'), // Should be ignored
            mockBlock('3', 'Delivery', false, 'pending'),
        ];
        // Total non-breaks = 2. Completed non-breaks = 1. Progress = 50%.
        const result = calculateProgress(blocks);
        expect(result.total).toBe(0.5);
    });

    it('should calculate core wins correctly', () => {
        const blocks = [
            mockBlock('1', 'Money', false, 'completed', 'Pipeline'), // Core Win 1
            mockBlock('2', 'Delivery', false, 'completed', 'Audit'), // Core Win 2
            mockBlock('3', 'Relocation', false, 'pending', 'Visa'),
            mockBlock('4', 'Health', false, 'completed', 'Workout'), // Core Win 4
        ];
        // 3 out of 4 core wins
        const result = calculateProgress(blocks);
        expect(result.core).toBe(0.75);
        expect(result.coreWins.money).toBe(true);
        expect(result.coreWins.delivery).toBe(true);
        expect(result.coreWins.relocation).toBe(false);
        expect(result.coreWins.workout).toBe(true);
    });
});
