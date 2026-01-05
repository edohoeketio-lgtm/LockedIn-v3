export const HARD_SAVAGE_LINES = [
    "{time}. {blockTitle}. Stop acting confused and start.",
    "Reminder: {blockTitle}. Your excuses are not a deliverable.",
    "{blockTitle} now. You’re not ‘busy’—you’re dodging.",
    "{time}: {blockTitle}. Discipline isn’t vibes. Move.",
    "Do {blockTitle}. You’ve procrastinated enough for a season finale.",
    "{blockTitle}. If you skip, at least admit you chose average.",
    "{time}. {blockTitle}. The plan is tired of your stories.",
    "{blockTitle} time. Your comfort zone is getting disrespectful.",
    "Tap start. You’re not negotiating. You’re stalling.",
    "{time}: {blockTitle}. Results don’t come from ‘thinking about it.’",
    "Do {blockTitle}. ‘Later’ has been scamming you.",
    "{blockTitle}. Stop moving like progress offended you.",
    "{time}. {blockTitle}. Be serious. Just once.",
    "Reminder: {blockTitle}. Your future self is embarrassed already.",
    "Do {blockTitle}. You can’t finesse consistency.",
    "{blockTitle} now. Motivation isn’t coming. Start anyway.",
    "{time}: {blockTitle}. If you delay, you’re paying in regret.",
    "{blockTitle}. This is not a ‘maybe’. It’s scheduled.",
    "Tap start. You love goals but hate effort. Fix it.",
    "{time}. {blockTitle}. Enough ‘one quick thing.’",
    "Do {blockTitle}. Your potential is not decorative.",
    "{blockTitle} time. Stop auditioning for ‘stuck.’",
    "{time}: {blockTitle}. You said locked in. Act like it.",
    "Reminder: {blockTitle}. Your discipline just left the chat.",
    "Do {blockTitle}. The procrastination is getting loud.",
    "{blockTitle}. Start messy. But start. No more speeches.",
    "{time}. {blockTitle}. The only thing ‘loading’ should be the timer.",
    "Do {blockTitle}. You’re not resting. You’re avoiding.",
    "{blockTitle} now. If you ghost this, don’t complain later.",
    "{time}: {blockTitle}. Your excuses are impressive. Your output isn’t.",
    "Do {blockTitle}. Comfort is not a career plan.",
    "{blockTitle}. If you ignore this, log it like a grown-up.",
    "{time}. {blockTitle}. Stop romanticizing struggle. Do the work.",
    "Do {blockTitle}. Your habits are choosing your life for you.",
    "{blockTitle} time. Don’t make ‘tomorrow’ clean your mess.",
    "{time}: {blockTitle}. You’re not ‘preparing.’ You’re postponing.",
    "Do {blockTitle}. Your goals aren’t self-driving.",
    "{blockTitle}. Tap start. Prove you meant what you said.",
    "{time}. {blockTitle}. No more cute delays.",
    "Do {blockTitle}. If you can scroll, you can start.",
    "{blockTitle} now. Stop letting laziness call the shots.",
    "{time}: {blockTitle}. The plan is simple. You’re complicating it.",
    "Do {blockTitle}. Your consistency is currently missing. Find it.",
    "{blockTitle}. Start. Because excuses don’t count as progress.",
    "{time}. {blockTitle}. You’re either building or begging later.",
    "Do {blockTitle}. Your comfort is costing you interest.",
    "{blockTitle} time. Quit stalling like it’s a hobby.",
    "{time}: {blockTitle}. You wanted results, not rehearsal.",
    "Do {blockTitle}. This isn’t punishment. It’s the path.",
    "{blockTitle}. Start the timer. Stop the theater."
];

/**
 * Deterministically picks a line based on a hash of the notificationId.
 * @param notificationId - Unique identifier for the notification event.
 */
export function pickDeterministicLine(notificationId: string): string {
    let hash = 0;
    for (let i = 0; i < notificationId.length; i++) {
        const char = notificationId.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    const index = Math.abs(hash) % HARD_SAVAGE_LINES.length;
    return HARD_SAVAGE_LINES[index];
}

/**
 * Replaces tokens in the template strings.
 */
export function renderLine(template: string, tokens: { blockTitle: string; time: string }): string {
    return template
        .replace('{blockTitle}', tokens.blockTitle)
        .replace('{time}', tokens.time);
}

/**
 * Builds the final notification body.
 * Truncates if necessary to remain reasonable, though source lines are short.
 */
export function buildNotificationBody(notificationId: string, blockTitle: string, time: string): string {
    const rawLine = pickDeterministicLine(notificationId);
    const rendered = renderLine(rawLine, { blockTitle, time });

    // Safety truncate max length ~120 to be safe (User requested ~110 max)
    if (rendered.length > 130) {
        return rendered.substring(0, 127) + '...';
    }
    return rendered;
}
