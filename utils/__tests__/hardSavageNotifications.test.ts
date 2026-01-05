import { pickDeterministicLine, renderLine, buildNotificationBody } from '../hardSavageNotifications';

describe('Hard Savage Notifications', () => {
    it('should be deterministic based on notificationId', () => {
        const id1 = 'Focus Block-09:00';
        const line1 = pickDeterministicLine(id1);
        const line2 = pickDeterministicLine(id1);
        expect(line1).toBe(line2);

        const id2 = 'Focus Block-10:00';
        const line3 = pickDeterministicLine(id2);
        const line4 = pickDeterministicLine(id2);
        expect(line3).toBe(line4);
    });

    it('should replace tokens correctly', () => {
        const template = "{time}. {blockTitle}. Do it.";
        const tokens = { blockTitle: "Deep Work", time: "9:00 AM" };
        const result = renderLine(template, tokens);
        expect(result).toBe("9:00 AM. Deep Work. Do it.");
    });

    it('should truncate excessively long lines', () => {
        const longTitle = "A very long title that goes on and on and on and on and on and on and on and on to force a truncate eventually";
        const result = buildNotificationBody('test-id', longTitle, '9:00 AM');
        expect(result.length).toBeLessThanOrEqual(130);
        if (result.length === 130) {
            expect(result.endsWith('...')).toBe(true);
        }
    });

    it('should produce readable output for normal inputs', () => {
        const result = buildNotificationBody('normal-id', 'Gym', '6:00 AM');
        expect(result).toContain('Gym');
        expect(result).not.toContain('{time}');
        expect(result).not.toContain('{blockTitle}');
        expect(result.length).toBeGreaterThan(10);
    });
});
