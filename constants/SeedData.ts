import { Block, Goal } from '@/types';

export const SCHEDULE_TEMPLATE: Omit<Block, 'id' | 'status'>[] = [
    {
        title: 'Daily Planning & Triage',
        startTime: '09:00',
        endTime: '09:20',
        category: 'Admin',
        isBreak: false,
    },
    {
        title: 'Client Project Work',
        startTime: '09:20',
        endTime: '11:20',
        category: 'Delivery',
        isBreak: false,
    },
    {
        title: 'Break',
        startTime: '11:20',
        endTime: '11:35',
        category: 'Break',
        isBreak: true,
    },
    {
        title: 'Sales & Outreach',
        startTime: '11:35',
        endTime: '12:35',
        category: 'Money',
        isBreak: false,
    },
    {
        title: 'Lunch',
        startTime: '12:35',
        endTime: '13:15',
        category: 'Break',
        isBreak: true,
    },
    {
        title: 'Production Sprint',
        startTime: '13:15',
        endTime: '15:15',
        category: 'Delivery',
        isBreak: false,
    },
    {
        title: 'Break/Walk',
        startTime: '15:15',
        endTime: '15:35',
        category: 'Break',
        isBreak: true,
    },
    {
        title: 'Visa & Immigration Logistics',
        startTime: '15:35',
        endTime: '16:35',
        category: 'Relocation',
        isBreak: false,
    },
    {
        title: 'Admin & Workflow Audit',
        startTime: '16:35',
        endTime: '17:00',
        category: 'Admin',
        isBreak: false,
    },
    {
        title: 'Physical Training',
        startTime: '17:00',
        endTime: '18:15',
        category: 'Health',
        isBreak: false,
    },
    {
        title: 'Refuel',
        startTime: '18:15',
        endTime: '18:45',
        category: 'Break',
        isBreak: true,
    },
    {
        title: 'Professional Development',
        startTime: '18:45',
        endTime: '19:30',
        category: 'Learning',
        isBreak: false,
    },
    {
        title: 'Client Communications',
        startTime: '19:30',
        endTime: '20:30',
        category: 'Money',
        isBreak: false,
    },
    {
        title: 'Low-stim Break',
        startTime: '20:30',
        endTime: '21:00',
        category: 'Break',
        isBreak: true,
    },
    {
        title: 'Market Analysis',
        startTime: '21:00',
        endTime: '21:40',
        category: 'Learning',
        isBreak: false,
    },
    {
        title: 'End of Day Review',
        startTime: '21:40',
        endTime: '22:00',
        category: 'Admin',
        isBreak: false,
    },
];

export const INITIAL_GOALS: Goal[] = [
    {
        id: 'north-star',
        title: '2026 North Star',
        description: 'Relocate to British Columbia, Canada via Study route and maintain consistent income of at least $5,000/month from legitimate work.',
        category: 'Income', // Broad cat
    },
    {
        id: 'income',
        title: 'Monthly Income Floor',
        description: '$5,000/month via Loopy Studios',
        category: 'Income',
        target: 5000,
        progress: 0,
    },
    {
        id: 'relocation',
        title: 'Relocation to BC',
        description: 'Complete study permit application steps',
        category: 'Relocation',
    },
    {
        id: 'health',
        title: 'Health & Fitness',
        description: 'Consistent workouts + Lose 30 pounds',
        category: 'Health',
    },
    {
        id: 'books',
        title: 'Reading List',
        description: 'Read 5 core books (Deep Work, Atomic Habits, $100M Offers, Win Without Pitching, Psychology of Money)',
        category: 'Learning',
        target: 5,
        progress: 0,
    }
];

export const DAY_THEMES = {
    1: 'Monday: Pipeline & Planning',
    2: 'Tuesday: Delivery & Shipping',
    3: 'Wednesday: Sales Calls & Closing',
    4: 'Thursday: Systems & Visibility',
    5: 'Friday: Cash, Review & Relocation Milestone',
};
