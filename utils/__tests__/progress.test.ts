import { Block } from '@/types';
import { calculateProgress } from '../progress';

// Mock blocks
const createBlock = (category: any, status: any, isBreak = false, title = 'Test Block'): Block => ({
    id: '1',
    title,
    startTime: '09:00',
    endTime: '10:00',
    category,
    isBreak,
    status
});

describe('calculateProgress', () => {
    it('should ignore breaks in total progress', () => {
        const blocks = [
            createBlock('Admin', 'completed', false),
            createBlock('Break', 'completed', true), // Should be ignored
            createBlock('Admin', 'pending', false)
        ];

        const { total } = calculateProgress(blocks);
        // Total non-break = 2. Completed = 1. Progress = 0.5
        expect(total).toBe(0.5);
    });

    it('should calculate core wins correctly', () => {
        const blocks = [
            createBlock('Money', 'completed', false, 'Pipeline Block'), // Core Win 1
            createBlock('Delivery', 'completed', false), // Core Win 2
            createBlock('Relocation', 'pending', false),
            createBlock('Health', 'completed', false, 'Workout'), // Core Win 4
        ];

        const { coreWins, core } = calculateProgress(blocks);

        expect(coreWins.money).toBe(true);
        expect(coreWins.delivery).toBe(true);
        expect(coreWins.relocation).toBe(false);
        expect(coreWins.workout).toBe(true);

        // 3 out of 4 core wins = 0.75
        expect(core).toBe(0.75);
    });
});
