import React from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { ThemedText } from './ThemedText';
import { Card } from './Card';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { Ionicons } from '@expo/vector-icons';
import { BookProgress } from '@/types';
import Svg, { Circle } from 'react-native-svg';

interface BookTrackerProps {
    books: BookProgress[];
    onUpdateBook: (index: number, updates: Partial<BookProgress>) => void;
}

const CircularProgress = ({ progress, size = 40 }: { progress: number; size?: number }) => {
    const strokeWidth = 3;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const strokeDashoffset = circumference - (progress / 100) * circumference;
    
    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={size} height={size} style={{ position: 'absolute' }}>
                <Circle
                    stroke={Colors.surfaceHighlight}
                    fill="none"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    strokeWidth={strokeWidth}
                />
                <Circle
                    stroke={Colors.accent}
                    fill="none"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${circumference} ${circumference}`}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    rotation="-90"
                    origin={`${size / 2}, ${size / 2}`}
                />
            </Svg>
            <ThemedText variant="caption2" weight="bold" color={Colors.accent}>
                {Math.round(progress)}%
            </ThemedText>
        </View>
    );
};

export const BookTracker: React.FC<BookTrackerProps> = ({ books, onUpdateBook }) => {
    const handleUpdatePage = (index: number, book: BookProgress) => {
        Alert.prompt(
            `${book.title}`,
            `Enter current page (of ${book.totalPages})`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Save",
                    onPress: (text) => {
                        const page = parseInt(text || '0', 10);
                        if (isNaN(page) || page < 0) return;
                        const cappedPage = Math.min(page, book.totalPages);
                        const newStatus = cappedPage === 0 ? 'not_started' : 
                                         cappedPage >= book.totalPages ? 'completed' : 'reading';
                        onUpdateBook(index, { 
                            currentPage: cappedPage,
                            status: newStatus,
                            ...(newStatus === 'completed' ? { completedAt: Date.now() } : {}),
                            ...(newStatus === 'reading' && !book.startedAt ? { startedAt: Date.now() } : {})
                        });
                    }
                }
            ],
            "plain-text",
            String(book.currentPage || 0)
        );
    };
    
    const completedCount = books.filter(b => b.status === 'completed').length;
    const totalProgress = books.reduce((sum, b) => sum + (b.currentPage / b.totalPages) * 100, 0) / books.length;
    
    return (
        <Card style={styles.container}>
            <View style={styles.header}>
                <View>
                    <ThemedText variant="caption1" color={Colors.accent}>THE LIBRARY</ThemedText>
                    <ThemedText variant="title3" weight="semibold">5 Books Challenge</ThemedText>
                </View>
                <CircularProgress progress={totalProgress} size={50} />
            </View>
            
            <View style={styles.bookList}>
                {books.map((book, index) => {
                    const progress = book.totalPages > 0 ? (book.currentPage / book.totalPages) * 100 : 0;
                    
                    return (
                        <TouchableOpacity 
                            key={book.title} 
                            style={styles.bookRow}
                            onPress={() => handleUpdatePage(index, book)}
                            activeOpacity={0.7}
                        >
                            <CircularProgress progress={progress} size={36} />
                            <View style={styles.bookInfo}>
                                <ThemedText 
                                    variant="body" 
                                    weight={book.status === 'reading' ? 'semibold' : 'regular'}
                                    style={book.status === 'completed' ? styles.completed : undefined}
                                >
                                    {book.title}
                                </ThemedText>
                                <ThemedText variant="caption2" color={Colors.text.tertiary}>
                                    {book.author} • Page {book.currentPage} of {book.totalPages}
                                </ThemedText>
                            </View>
                            {book.status === 'reading' && (
                                <View style={styles.readingBadge}>
                                    <ThemedText variant="caption2" weight="bold" color={Colors.accent}>NOW</ThemedText>
                                </View>
                            )}
                            {book.status === 'completed' && (
                                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                            )}
                        </TouchableOpacity>
                    );
                })}
            </View>
            
            <ThemedText variant="caption2" color={Colors.text.tertiary} style={styles.hint}>
                Tap any book to update your page
            </ThemedText>
        </Card>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: Layout.spacing.md,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Layout.spacing.md,
    },
    bookList: {
        gap: 12,
    },
    bookRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.border,
    },
    bookInfo: {
        flex: 1,
    },
    completed: {
        textDecorationLine: 'line-through',
        opacity: 0.6,
    },
    readingBadge: {
        backgroundColor: Colors.accent + '20',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    hint: {
        marginTop: Layout.spacing.md,
        textAlign: 'center',
    },
});
