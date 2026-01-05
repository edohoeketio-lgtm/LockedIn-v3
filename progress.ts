import { Block, DayRecord } from '@/types';

export function calculateProgress(blocks: Block[]): { total: number; core: number; coreWins: DayRecord['coreWins'] } {
    const totalBlocks = blocks.filter((b) => !b.isBreak);
    const completedBlocks = totalBlocks.filter((b) => b.status === 'completed');

    const totalProgress = totalBlocks.length > 0 ? completedBlocks.length / totalBlocks.length : 0;

    // Core Wins Logic
    // 1. Money Block (Pipeline)
    const pipelineDone = blocks.some(b => b.category === 'Money' && b.title.includes('Pipeline') && b.status === 'completed');

    // 2. Delivery (Deep Work) - at least one completed
    const deepWorkDone = blocks.some(b => b.category === 'Delivery' && b.status === 'completed');

    // 3. Relocation Block
    const relocationDone = blocks.some(b => b.category === 'Relocation' && b.status === 'completed');

    // 4. Workout (Health)
    const workoutDone = blocks.some(b => b.category === 'Health' && b.title === 'Workout' && b.status === 'completed');

    const coreWins = {
        money: pipelineDone,
        delivery: deepWorkDone,
        relocation: relocationDone,
        workout: workoutDone,
    };

    const coreCount = [pipelineDone, deepWorkDone, relocationDone, workoutDone].filter(Boolean).length;
    const coreProgress = coreCount / 4;

    return {
        total: totalProgress,
        core: coreProgress,
        coreWins,
    };
}

import { JournalEntry } from '@/types';
import { eachDayOfInterval, eachMonthOfInterval, endOfWeek, endOfYear, format, startOfWeek, startOfYear } from 'date-fns';

export function calculateHistoryStats(entries: Record<string, JournalEntry>, viewMode: 'weekly' | 'monthly') {
    const entryList = Object.values(entries);
    const now = new Date();

    let chartData: number[] = [];
    let chartLabels: string[] = [];

    if (viewMode === 'weekly') {
        const start = startOfWeek(now, { weekStartsOn: 1 }); // Monday start
        const end = endOfWeek(now, { weekStartsOn: 1 });

        const days = eachDayOfInterval({ start, end });

        chartLabels = days.map(d => format(d, 'eeeee')); // M, T, W...
        chartData = days.map(d => {
            const dateKey = format(d, 'yyyy-MM-dd');
            const entry = entries[dateKey];
            return entry ? Math.round(entry.progressSnapshot.total * 100) : 0;
        });

    } else {
        // "Monthly" here seems to imply "Yearly" view based on the J, F, M labels in the component
        const start = startOfYear(now);
        const end = endOfYear(now);
        const months = eachMonthOfInterval({ start, end });

        chartLabels = months.map(d => format(d, 'MMMMM')); // J, F, M...
        chartData = months.map(d => {
            const monthStr = format(d, 'yyyy-MM');
            // Average for the month? or just total?
            // Let's take average daily progress for that month
            const monthEntries = entryList.filter(e => e.date.startsWith(monthStr));
            if (monthEntries.length === 0) return 0;

            const total = monthEntries.reduce((sum, e) => sum + e.progressSnapshot.total, 0);
            return Math.round((total / monthEntries.length) * 100);
        });
    }

    // Consistency Breakdown (All time? Or aligned with view?)
    // Averages over the selected period would be best, but "All Time" is easier and likely expected for "Habits sticking"
    // Let's do All Time for populated days to show general trends
    // OR filter by the view range. Let's filter by view range for consistency.

    // Filter entries to the relevant range
    let relevantEntries = entryList;
    if (viewMode === 'weekly') {
        const start = startOfWeek(now, { weekStartsOn: 1 });
        relevantEntries = entryList.filter(e => e.date >= format(start, 'yyyy-MM-dd'));
    } else {
        const start = startOfYear(now);
        relevantEntries = entryList.filter(e => e.date >= format(start, 'yyyy-MM-dd'));
    }

    const count = relevantEntries.length; // Denominator is days with data? Or all days? 
    // "Consistency" usually means "Frequency". If I tracked 0 days, it's 0%.
    // If I tracked 1 day and did it, it's 100%.
    // Let's use days with data as denominator to be encouraging, or total days passed if we want strictness.
    // For MVP, using 'relevantEntries.length' (days journaled) is safer to avoid 0% for days we haven't reached yet.

    // But if relevantEntries is 0, we return 0.
    const denominator = count === 0 ? 1 : count;

    const consistency = [
        {
            label: 'Deep Work', // Delivery
            value: relevantEntries.reduce((acc, e) => acc + (e.progressSnapshot.coreWins.delivery ? 1 : 0), 0) / denominator,
            color: '#FFD700' // Gold/Warning color from original mocks? Or Accent? Let's use UI provided colors later
        },
        {
            label: 'Workout', // Health
            value: relevantEntries.reduce((acc, e) => acc + (e.progressSnapshot.coreWins.workout ? 1 : 0), 0) / denominator,
            color: '#4CD964' // Success
        },
        {
            label: 'Money', // Pipeline (Replacing "Reading" which isn't a core win)
            value: relevantEntries.reduce((acc, e) => acc + (e.progressSnapshot.coreWins.money ? 1 : 0), 0) / denominator,
            color: '#FF3B30' // Danger
        },
        {
            label: 'Relocation', // Relocation (Replacing "Meditation")
            value: relevantEntries.reduce((acc, e) => acc + (e.progressSnapshot.coreWins.relocation ? 1 : 0), 0) / denominator,
            color: '#5856D6' // Indigo
        }
    ];

    return { chartData, chartLabels, consistency };
}
—,"(ad63af13ed984d946cb7cd564079aa81f3d6848727file:///Users/sk/Documents/Goalkeeper/utils/progress.ts:%file:///Users/sk/Documents/Goalkeeper