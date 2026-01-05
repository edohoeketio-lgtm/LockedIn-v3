import { Card } from '@/components/ui/Card';
import { BookTracker } from '@/components/ui/BookTracker';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useStorage } from '@/context/StorageContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function VisionScreen() {
    
    const { visionDoc, updateVisionDoc, bookProgress, updateBookProgress, clients } = useStorage();
    const router = useRouter();

    const handleUpdateProgress = (pillarKey: string, currentVal: string | undefined) => {
        Alert.prompt(
            "Update Progress",
            "Enter your current status (e.g. $3,200/mo)",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Save",
                    onPress: (text) => {
                        if (!text || !visionDoc) return;
                        const updatedPillars = { ...visionDoc.pillars };
                        if (updatedPillars[pillarKey]) {
                            updatedPillars[pillarKey] = {
                                ...updatedPillars[pillarKey],
                                currentValue: text,
                                lastUpdated: Date.now()
                            };

                            updateVisionDoc({ ...visionDoc, pillars: updatedPillars });
                        }
                    }
                }
            ],
            "plain-text",
            currentVal
        );
    };

    const handleBookUpdate = (index: number, updates: Partial<typeof fallbackBooks[0]>) => {
        if (!updateBookProgress) return;
        const current = fallbackBooks;
        const updated = [...current];
        updated[index] = { ...updated[index], ...updates };
        updateBookProgress(updated);
    };

    const pillars = useMemo(() => {
        if (!visionDoc?.pillars) return [];
        return Object.entries(visionDoc.pillars).map(([key, data]) => ({
            key,
            title: key.charAt(0).toUpperCase() + key.slice(1),
            data
        })).filter(p => p.data); // Filter out undefined pillars if any
    }, [visionDoc]);
    // Calculate total income from clients
    const totalIncome = useMemo(() => {
        if (!clients || clients.length === 0) return 0;
        return clients.reduce((sum, c) => sum + (c.paidAmount || 0), 0);
    }, [clients]);


    // Fallback books if none loaded
    const fallbackBooks = bookProgress && bookProgress.length > 0 && bookProgress[0].totalPages ? bookProgress : [
        { title: "Deep Work", author: "Cal Newport", why: "Focus system", status: 'not_started' as const, currentPage: 0, totalPages: 304 },
        { title: "Atomic Habits", author: "James Clear", why: "Habits > motivation", status: 'not_started' as const, currentPage: 0, totalPages: 320 },
        { title: "$100M Offers", author: "Alex Hormozi", why: "Offer design", status: 'not_started' as const, currentPage: 0, totalPages: 208 },
        { title: "Win Without Pitching", author: "Blair Enns", why: "Positioning", status: 'not_started' as const, currentPage: 0, totalPages: 176 },
        { title: "Psychology of Money", author: "Morgan Housel", why: "Discipline", status: 'not_started' as const, currentPage: 0, totalPages: 256 }
    ];

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <ThemedText variant="largeTitle" weight="bold">{visionDoc?.title || 'Vision'}</ThemedText>
                <ThemedText variant="caption1" color={Colors.text.tertiary} style={{ marginTop: 4 }}>
                    Daily execution compounds.
                </ThemedText>
            </View>
            <ScrollView contentContainerStyle={styles.content}>
                {/* HERO CARD - Link to Full Manifesto */}
                <ScalePressable onPress={() => router.push('/manifesto')}>
                    <Card style={[styles.goalCard, styles.visionCard]}>
                        <View style={styles.visionRow}>
                            <View style={{ flex: 1 }}>
                                <ThemedText variant="caption1" color={Colors.accent} style={{ marginBottom: 4 }}>
                                    BLUEPRINT
                                </ThemedText>
                                <ThemedText variant="title3" weight="semibold" style={{ marginBottom: 6 }}>
                                    Full Vision & Rules
                                </ThemedText>
                                <ThemedText variant="caption1" color={Colors.text.secondary} numberOfLines={2}>
                                    {visionDoc?.definitionOfSuccess || "Define your 2026 success..."}
                                </ThemedText>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={Colors.text.tertiary} />
                        </View>
                    </Card>
                </ScalePressable>

                {/* PILLARS */}
                {pillars.map((pillar) => (
                    <ScalePressable key={pillar.key} onPress={() => {
                        if (pillar.key === 'income') {
                            router.push('/income');
                        } else {
                            router.push(`/manifesto?section=${pillar.key}`);
                        }
                    }}>
                        <Card style={styles.goalCard}>
                            <View style={styles.cardHeader}>
                                <ThemedText variant="caption1" color={Colors.accent} style={{ marginBottom: 4 }}>
                                    PILLAR
                                </ThemedText>
                            </View>

                            <ThemedText variant="title3" weight="semibold" style={{ marginBottom: 8 }}>
                                {pillar.title}
                            </ThemedText>
                            
                            {/* Dynamic Description based on Pillar Type */}
                            
                            {pillar.key === 'income' && (
                                <View style={{ marginBottom: 16 }}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                                        <View>
                                            <ThemedText variant="caption2" color={Colors.text.secondary}>RECEIVED THIS MONTH</ThemedText>
                                            <ThemedText variant="title2" weight="bold" color={Colors.accent}>${totalIncome.toLocaleString()}/mo</ThemedText>
                                            <ThemedText variant="caption2" color={Colors.text.tertiary}>Target: {pillar.data?.floorText}</ThemedText>
                                        </View>
                                        <Ionicons name="chevron-forward" size={18} color={Colors.text.tertiary} />
                                    </View>
                                    
                                    {/* Progress Bar */}
                                    <View style={styles.progressBarBg}>
                                        <View style={[
                                            styles.progressBarFill,
                                            { width: `${Math.min(100, (parseFloat((pillar.data?.currentValue || '$0').replace(/[^0-9.]/g, '')) / 5000) * 100)}%` }
                                        ]} />
                                    </View>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                                        <ThemedText variant="caption2" color={Colors.accent}>${totalIncome.toLocaleString()}</ThemedText>
                                        <ThemedText variant="caption2" color={Colors.text.tertiary}>$5,000 goal</ThemedText>
                                    </View>
                                    
                                    {pillar.data?.primaryEngine && (
                                        <ThemedText variant="caption1" color={Colors.text.secondary} style={{ marginTop: 8 }}>
                                            🚀 {pillar.data.primaryEngine}
                                        </ThemedText>
                                    )}
                                </View>
                            )}

                            <ThemedText variant="body" color={Colors.text.secondary} style={{ marginBottom: 16 }} numberOfLines={4}>
                                {pillar.key === 'relocation' && (pillar.data?.target ? `Target: ${pillar.data.target}\nRoute: ${pillar.data?.route}` : 'Target: British Columbia (Vancouver/Surrey)\nRoute: Study')}
                                {/* Income handled separately */}
                                {pillar.key === 'career' && (pillar.data?.identity ? `Identity: ${pillar.data.identity}\nKnown For: ${pillar.data?.knownFor}` : 'Web Development Agency Owner\nKnown For: High-quality builds + fast turnaround')}
                                {pillar.key === 'skills' && pillar.data?.top3 && `Focus: ${Array.isArray(pillar.data.top3) ? pillar.data.top3.join(', ') : pillar.data.top3}`}
                                {pillar.key === 'network' && pillar.data?.needAccessTo && `Access: ${pillar.data.needAccessTo}`}
                                {pillar.key === 'health' && (pillar.data?.baseline ? `Baseline: ${pillar.data.baseline}` : 'Consistent training starting Jan 2026')}
                                
                                {/* Fallback */}
                                {!['relocation', 'income', 'career', 'skills', 'network', 'health'].includes(pillar.key) && "Tap to view details."}
                            </ThemedText>
                            
                            {/* KPI / Metric Preview (First Success Metric) */}
                            {pillar.data?.successMetrics && pillar.data.successMetrics.length > 0 && (
                                <View style={styles.metricRow}>
                                    <Ionicons name="flag-outline" size={14} color={Colors.text.tertiary} />
                                    <ThemedText variant="caption2" color={Colors.text.tertiary}>
                                        {pillar.data.successMetrics[0]}
                                    </ThemedText>
                                </View>
                            )}
                        </Card>
                    </ScalePressable>
                ))}
                
                {/* Book Progress Tracker */}
                {bookProgress && (
                    <BookTracker 
                        books={fallbackBooks} 
                        onUpdateBook={handleBookUpdate}
                    />
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        paddingHorizontal: Layout.spacing.lg,
        paddingTop: Layout.spacing.md,
        paddingBottom: Layout.spacing.md,
    },
    content: {
        padding: Layout.spacing.lg,
        paddingTop: 0,
    },
    goalCard: {
        marginBottom: Layout.spacing.md,
        minHeight: 120, // Aesthetic Minimum
    },
    visionCard: {
        borderColor: Colors.accent + '30',
        borderWidth: 1,
        backgroundColor: Colors.surfaceHighlight + '40',
    },
    visionRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    progressBarBg: {
        height: 6,
        backgroundColor: Colors.surfaceHighlight,
        borderRadius: 100,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: Colors.accent,
        borderRadius: 100,
    },
    metricRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingTop: 8,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: Colors.border,
    }
});
