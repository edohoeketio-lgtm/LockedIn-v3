import { VisionDoc } from '@/types';

export const NEUTRAL_VISION_TEMPLATE: VisionDoc = {
    profileId: '',
    title: "2026 Manifesto",
    definitionOfSuccess: "By December 31, 2026, I have relocated from Nigeria to British Columbia, Canada (via the Study route) and built consistent monthly income of at least $5,000 from legitimate, repeatable work supported by a reliable client pipeline.",
    nonNegotiables: [
        "Relocation happens: Canada → British Columbia",
        "Income floor: $5,000/month (minimum standard, not a dream)",
        "No fraud / no shady money",
        "Distraction discipline: everything I do must either: 1) create income, 2) improve health/energy, or 3) move relocation forward"
    ],
    pillars: {
        relocation: {
            target: "British Columbia (Vancouver / Surrey / Burnaby / Victoria)",
            route: "Study (backup only if necessary)",
            successMetrics: [
                "School/program secured + tuition plan finalized",
                "Application submitted + visa process progressing",
                "Relocation timeline executed (housing, funds, documents)"
            ],
            risks: [
                "Admissions/visa timeline delays",
                "Funding pressure + weak cashflow",
                "Poor planning (missing documents, late submissions)"
            ],
            controls: [
                "Weekly relocation admin block (non-negotiable)",
                "Monthly milestone checklist (docs, fees, deadlines)",
                "Dedicated Relocation Fund with automated contributions"
            ]
        },
        income: {
            floorText: "$5,000/month",
            primaryEngine: "Loopy Studios (Web Design/Dev Agency)",
            secondaryEngine: "Crypto trading (strict rules — not rent money)",
            operatingRule: "Crypto remains supplemental unless I've proven consistent profitability for 6–12 months with strict risk management. Agency cashflow stays king.",
            successMetrics: [
                "$5k/month for 3+ consecutive months",
                "3–4 retained clients OR a predictable project pipeline",
                "3–6 months runway saved as income scales"
            ],
            currentValue: "$0/mo" // User can update this
        },
        career: {
            identity: "Web Development Agency Owner",
            knownFor: "high-quality builds + fast turnaround + business results",
            refuses: ["fraud", "unethical deals", "quick money traps"],
            positioningStatement: "Loopy Studios builds high-converting websites and web apps for service businesses and startups — fast, clean, and conversion-led."
        },
        skills: {
            top3: [
                "Vibe Coding / shipping fast (execution speed)",
                "Sales & marketing (pipeline + closing)",
                "Crypto trading (risk-managed, systematic)"
            ],
            deprioritized: "design (only as needed to ship)",
            approach: [
                "Learn by doing + structured practice (not endless YouTube)",
                "Content must translate into an output: proposal, landing page, cold outreach, shipped feature, trade journal"
            ]
        },
        network: {
            needAccessTo: "US/Canada clients (including diaspora business owners)",
            whoHasAccess: "family + close friends (small circle)",
            visibility: [
                "Targeted ads",
                "Direct outbound",
                "Proof content (case studies, results, demos)"
            ],
            boundaries: [
                "No time-wasting hangouts",
                "No doomscrolling / 'just checking something'",
                "Block people/places/behaviors that break momentum"
            ]
        },
        health: {
            baseline: "consistent training starting Jan 2026",
            nonNegotiables: [
                "Reduce smoking + alcohol drastically",
                "Higher protein + fruits daily",
                "Sleep minimum standard (energy is the engine)"
            ],
            stressSignals: ["Mood swings", "Depression", "Constant fatigue"],
            responsePlan: ["simplify schedule", "reduce trading risk", "increase sleep", "return to basics"]
        }
    },
    executionSystem: {
        daily: {
            income: [
                "1 pipeline action/day: outreach, follow-up, proposal, portfolio post, ad optimization",
                "2–4 hours deep work: client delivery OR acquisition"
            ],
            relocation: ["30 minutes/day: docs, research, savings, application steps (no zero days)"],
            health: [
                "Movement: 30–60 mins training/walk",
                "Nutrition: protein + fruit minimum",
                "Smoking/drinking: track daily (no 'it's fine')"
            ],
            discipline: [
                "Phone limits: fixed windows (e.g., 20 mins/day total social)",
                "End-of-day review (10 mins): What moved money? What moved relocation?"
            ]
        },
        weekly: {
            agency: [
                "20–40 targeted outreaches (or fewer if running ads, but still do direct outbound)",
                "3–5 sales calls OR 3–5 serious lead conversations",
                "Ship 1 visible proof of work: case study, result, before/after, short build demo"
            ],
            relocation: ["1 clear milestone/week: docs ready, shortlist complete, application step done"],
            health: [
                "3–5 workouts/week",
                "Meal plan/grocery control",
                "Review smoking/drinking log + tighten"
            ],
            systems: ["Weekly review (30 mins): pipeline, cash, tasks, next week priorities"]
        },
        monthly: {
            money: [
                "Aim above $5k so $5k becomes easy",
                "Add/retain 1 client OR increase LTV of existing clients",
                "Save fixed % into: Relocation Fund, Runway Fund"
            ],
            relocation: ["Complete 1–2 major steps/month (applications, fees, submissions, key documents)"],
            brand: [
                "Publish 1–2 strong case studies/month",
                "Improve offer (package, pricing, outcomes)"
            ],
            health: ["Weight trend check + training consistency report", "Adjust diet if slipping"]
        }
    },
    priorityGoals: {
        shortTerm: [
            "Reach $5,000/month consistently (3 consecutive months minimum)",
            "Lose 30 pounds (safe, structured plan)",
            "Upgrade wardrobe (after income stabilizes)",
            "Relocation actively moving (school + application milestones)",
            "Read 5 books and apply them"
        ],
        longTerm: [
            "Build $200,000 in savings (requires income scaling)",
            "Visibly fit + consistent (identity-level habit)",
            "Relocated + in a healthy relationship (no chaos)",
            "Mum + sister financially stable and supported",
            "Travel to 8 countries (planned, not impulsive)"
        ]
    },
    books: [
        { title: "Deep Work", author: "Cal Newport", why: "focus system + distraction elimination" },
        { title: "Atomic Habits", author: "James Clear", why: "habits > motivation" },
        { title: "$100M Offers", author: "Alex Hormozi", why: "offer design + pricing + value" },
        { title: "The Win Without Pitching Manifesto", author: "Blair Enns", why: "agency positioning + selling" },
        { title: "The Psychology of Money", author: "Morgan Housel", why: "money discipline + risk awareness" }
    ],
    readingPlan: {
        q1: ["Deep Work", "Atomic Habits"],
        q2: ["$100M Offers"],
        q3: ["Win Without Pitching"],
        q4: ["Psychology of Money"]
    },
    lockedInRule: "Obsessed with outputs, not inputs. You're not rewarded for watching videos. You're rewarded for: proposals sent, calls booked, projects shipped, documents submitted, workouts completed.",
    updatedAt: new Date().toISOString()
};

// Legacy alias
export const LEGACY_MAURICE_TEMPLATE = NEUTRAL_VISION_TEMPLATE;
