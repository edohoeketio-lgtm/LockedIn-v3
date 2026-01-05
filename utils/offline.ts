import { DayRecord, Insight, JournalEntry } from "@/types";

export function generateOfflineInsights(day: DayRecord, entry: JournalEntry): Insight {
    const { progressSnapshot } = entry;

    // 1. Generate Summary
    // E.g. "You completed 5 of 8 blocks (62%). Core focus was strong, hitting Money and Delivery."
    const percent = Math.round((progressSnapshot.completedBlocks / (progressSnapshot.totalBlocks || 1)) * 100);
    const moodMap = { 1: 'struggling', 2: 'low energy', 3: 'steady', 4: 'strong', 5: 'unstoppable' };
    const moodStr = entry.mood ? moodMap[entry.mood as keyof typeof moodMap] : 'focused';

    let summary = `You finished the day ${moodStr} with ${percent}% completion. `;

    if (progressSnapshot.coreWins.money && progressSnapshot.coreWins.delivery) {
        summary += "Awesome work hitting both Money and Delivery targets.";
    } else if (progressSnapshot.coreWins.money) {
        summary += "Good job securing the Money target.";
    } else if (progressSnapshot.coreWins.delivery) {
        summary += "Solid delivery progress made today.";
    } else {
        summary += "Tomorrow, let's try to hit at least one core target.";
    }

    // 2. Wins (Derived from completed blocks + core wins)
    const wins: string[] = [];
    if (progressSnapshot.coreWins.money) wins.push("Pipeline/Money block secured.");
    if (progressSnapshot.coreWins.delivery) wins.push("Deep Work delivery achieved.");
    if (progressSnapshot.coreWins.workout) wins.push("Health & Fitness maintained.");
    if (progressSnapshot.coreWins.relocation) wins.push("Steps taken towards Relocation.");

    // Fill with top completed blocks if needed
    if (wins.length < 2) {
        const completed = day.blocks.filter(b => b.status === 'completed' && !b.isBreak).slice(0, 2);
        completed.forEach(b => wins.push(`Completed '${b.title}'.`));
    }

    // 3. Misses (Skipped blocks)
    const misses: string[] = [];
    const skipped = day.blocks.filter(b => b.status === 'skipped');
    skipped.forEach(b => {
        const reason = b.skipReason ? ` (${b.skipReason})` : '';
        misses.push(`Missed '${b.title}'${reason}.`);
    });

    if (misses.length === 0) misses.push("No blocks skipped today. Clean sweep!");

    // 4. Tomorrow Focus
    // E.g. "Prioritize [Missed Core Category] or [Next Pipeline Step]"
    const focus: string[] = [];
    if (!progressSnapshot.coreWins.money) focus.push("Prioritize Revenue/Pipeline first.");
    if (!progressSnapshot.coreWins.delivery) focus.push("Carve out uninterruptible Deep Work.");
    if (focus.length === 0) focus.push("Maintain this momentum. You're Locked In.");

    return {
        summary,
        wins: wins.slice(0, 3),
        misses: misses.slice(0, 3),
        tomorrowFocus: focus
    };
}
