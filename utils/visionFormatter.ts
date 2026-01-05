import { VisionDoc, PillarData } from '@/types';
import { FULL_MANIFESTO_RAW } from '@/context/ManifestoContent';

export const formatVisionDocToMarkdown = (doc: VisionDoc, section?: string): string => {
    // If no specific section requested, return the full raw manifesto
    if (!section) {
        return FULL_MANIFESTO_RAW;
    }

    let md = '';

    // If specific section requested (Pillar)
    if (section && doc.pillars && doc.pillars[section as keyof typeof doc.pillars]) {
        const pillar = doc.pillars[section as keyof typeof doc.pillars] as PillarData;
        const title = section.charAt(0).toUpperCase() + section.slice(1);
        
        md += `# ${title}\n\n`;
        
        if (pillar.target) md += `**Target:** ${pillar.target}\n\n`;
        if (pillar.route) md += `**Route:** ${pillar.route}\n\n`; // Relocation specific
        
        if (pillar.floorText) md += `**Income Floor:** ${pillar.floorText}\n`;
        if (pillar.primaryEngine) md += `**Primary Engine:** ${pillar.primaryEngine}\n`;
        if (pillar.secondaryEngine) md += `**Secondary Engine:** ${pillar.secondaryEngine}\n`;
        if (pillar.operatingRule) md += `\n> ${pillar.operatingRule}\n\n`;
        
        if (pillar.identity) md += `**Identity:** ${pillar.identity}\n`;
        if (pillar.knownFor) md += `**Known For:** ${pillar.knownFor}\n`;
        if (pillar.positioningStatement) md += `\n> **Positioning:** ${pillar.positioningStatement}\n\n`;

        
        if (pillar.baseline) md += `**Baseline:** ${pillar.baseline}\n`;
        
        // Skills specific
        if (pillar.top3 && pillar.top3.length > 0) {
            md += `### Top 3 Focus\n`;
            pillar.top3.forEach(s => md += `- ${s}\n`);
            md += `\n`;
        }
        if (pillar.deprioritized) md += `**Deprioritized:** ${pillar.deprioritized}\n\n`;
        if (pillar.approach && pillar.approach.length > 0) {
            md += `### Approach\n`;
            pillar.approach.forEach(a => md += `- ${a}\n`);
            md += `\n`;
        }
        
        // Network specific
        if (pillar.needAccessTo) md += `**Need Access To:** ${pillar.needAccessTo}\n`;
        if (pillar.whoHasAccess) md += `**Who Has Access:** ${pillar.whoHasAccess}\n\n`;
        if (pillar.visibility && pillar.visibility.length > 0) {
            md += `### Visibility Strategy\n`;
            pillar.visibility.forEach(v => md += `- ${v}\n`);
            md += `\n`;
        }
        if (pillar.boundaries && pillar.boundaries.length > 0) {
            md += `### Boundaries\n`;
            pillar.boundaries.forEach(b => md += `- ${b}\n`);
            md += `\n`;
        }


        if (pillar.successMetrics && pillar.successMetrics.length > 0) {
            md += `### Success Metrics\n`;
            pillar.successMetrics.forEach(m => md += `- ${m}\n`);
            md += `\n`;
        }

        if (pillar.risks && pillar.risks.length > 0) {
            md += `### Risks\n`;
            pillar.risks.forEach(m => md += `- ${m}\n`);
            md += `\n`;
        }

        if (pillar.controls && pillar.controls.length > 0) {
            md += `### Controls\n`;
            pillar.controls.forEach(m => md += `- ${m}\n`);
            md += `\n`;
        }

        if (pillar.nonNegotiables && pillar.nonNegotiables.length > 0) {
            md += `### Non-Negotiables\n`;
            pillar.nonNegotiables.forEach(m => md += `- ${m}\n`);
            md += `\n`;
        }

        if (pillar.responsePlan && pillar.responsePlan.length > 0) {
            md += `### Response Plan\n`;
            pillar.responsePlan.forEach(m => md += `- ${m}\n`);
            md += `\n`;
        }

        return md;
    }

    // Default: Full Doc
    
    // Title & Success
    md += `# ${doc.title}\n\n`;
    md += `### Definition of Success\n${doc.definitionOfSuccess}\n\n`;

    // Non-Negotiables
    md += `### Non-Negotiables\n`;
    doc.nonNegotiables.forEach(n => md += `- ${n}\n`);
    md += `\n---\n`;

    // Pillars (Detailed Blueprint)
    if (doc.pillars) {
        Object.entries(doc.pillars).forEach(([key, pillar]: [string, any]) => {
            const p = pillar as PillarData;
            const title = key.charAt(0).toUpperCase() + key.slice(1);
            
            md += `## ${title}\n`;
            
            // Core Identity / Target
            if (p.target) md += `**Target:** ${p.target}\n\n`;
            if (p.floorText) md += `**Floor:** ${p.floorText}\n\n`;
            if (p.identity) md += `**Identity:** ${p.identity}\n\n`;
            if (p.baseline) md += `**Baseline:** ${p.baseline}\n\n`;
            
            // Engines & Rules
            if (p.primaryEngine) md += `**Primary Engine:** ${p.primaryEngine}\n`;
            if (p.secondaryEngine) md += `**Secondary Engine:** ${p.secondaryEngine}\n`;
            if (p.operatingRule) md += `> *Rule: ${p.operatingRule}*\n\n`;
            
            // Metrics
            if (p.successMetrics && p.successMetrics.length > 0) {
                 md += `**Success Metrics:**\n` + p.successMetrics.map(m => `- ${m}`).join('\n') + `\n\n`;
            }
            
            // Risks
            if (p.risks && p.risks.length > 0) {
                 md += `**Risks:**\n` + p.risks.map(r => `- ${r}`).join('\n') + `\n\n`;
            }
            
            // New: Current Status
            if (p.currentValue) {
                md += `**Current Status:** ${p.currentValue}\n\n`;
            }

            md += `\n---\n`;
        });
    }

    // Execution System
    md += `# Execution System\n\n`;
    if (doc.executionSystem?.daily) {
        md += `## Daily Scorecard\n`;
        Object.entries(doc.executionSystem.daily).forEach(([k, v]) => {
             if (v && v.length > 0) {
                 md += `### ${k.charAt(0).toUpperCase() + k.slice(1)}\n`;
                 v.forEach(i => md += `- ${i}\n`);
             }
        });
        md += `\n`;
    }
    
    // Books
    if (doc.books && doc.books.length > 0) {
        md += `# The Library\n`;
        doc.books.forEach(b => {
            md += `- **${b.title}** — ${b.author} _(${b.why})_\n`;
        });
        md += `\n`;
    }

    // Locked In Rule
    md += `## Locked-In Rule\n`;
    md += `**${doc.lockedInRule}**\n`;

    return md;
};
