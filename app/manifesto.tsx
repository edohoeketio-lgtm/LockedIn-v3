import { ScalePressable } from '@/components/ui/ScalePressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useStorage } from '@/context/StorageContext';
import { formatVisionDocToMarkdown } from '@/utils/visionFormatter';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ManifestoScreen() {
    const router = useRouter();
    const { section } = useLocalSearchParams<{ section: string }>();
    const { visionDoc } = useStorage();

    const content = useMemo(() => {
        if (!visionDoc) return "Loading Vision...";
        // Todo: Filter by section if provided
        return formatVisionDocToMarkdown(visionDoc, section);
    }, [visionDoc, section]);

    const handleCopyAll = useCallback(async () => {
        await Clipboard.setStringAsync(content);
        Alert.alert('Copied', 'Full vision copied to clipboard.');
    }, [content]);

    const handleEdit = useCallback(() => {
        // Placeholder for edit mode
        Alert.alert("Edit Vision", "Editing functionality will be available in the next update. Your vision is currently read-only.");
    }, []);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <ScalePressable onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={28} color={Colors.text.primary} />
                </ScalePressable>
                <ThemedText variant="headline" weight="semibold">
                    {section ? section.charAt(0).toUpperCase() + section.slice(1) : visionDoc?.title || "Vision"}
                </ThemedText>
                <View style={styles.headerActions}>
                     <ScalePressable onPress={handleEdit} style={styles.iconBtn}>
                        <Ionicons name="pencil" size={22} color={Colors.accent} />
                    </ScalePressable>
                    <ScalePressable onPress={handleCopyAll} style={styles.iconBtn}>
                        <Ionicons name="copy-outline" size={22} color={Colors.text.primary} />
                    </ScalePressable>
                </View>
            </View>

            {/* Content */}
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <Markdown style={markdownStyles}>
                    {content}
                </Markdown>
                <View style={{ height: 60 }} />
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
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Layout.spacing.md,
        paddingVertical: Layout.spacing.sm,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.border,
    },
    backBtn: {
        marginRight: Layout.spacing.sm,
    },
    headerActions: {
        flexDirection: 'row',
        marginLeft: 'auto',
        gap: Layout.spacing.sm,
    },
    iconBtn: {
        padding: 8,
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: Layout.spacing.lg,
    },
});

const markdownStyles: any = {
    body: {
        color: Colors.text.primary,
        fontSize: 16,
        lineHeight: 26,
        backgroundColor: 'transparent',
    },
    heading1: {
        color: Colors.text.primary,
        fontSize: 26,
        fontWeight: 'bold',
        marginTop: 28,
        marginBottom: 14,
        backgroundColor: 'transparent',
    },
    heading2: {
        color: Colors.accent,
        fontSize: 20,
        fontWeight: '600',
        marginTop: 24,
        marginBottom: 12,
        backgroundColor: 'transparent',
    },
    heading3: {
        color: Colors.text.primary,
        fontSize: 17,
        fontWeight: '600',
        marginTop: 18,
        marginBottom: 8,
        backgroundColor: 'transparent',
    },
    // List styling
    bullet_list: {
        backgroundColor: 'transparent',
    },
    ordered_list: {
        backgroundColor: 'transparent',
    },
    list_item: {
        marginBottom: 8,
        color: Colors.text.primary,
        backgroundColor: 'transparent',
        flexDirection: 'row',
    },
    bullet_list_icon: {
        color: Colors.accent,
        fontSize: 16,
        marginRight: 8,
    },
    ordered_list_icon: {
        color: Colors.accent,
        fontSize: 16,
        marginRight: 8,
    },
    // Text content
    paragraph: {
        marginBottom: 14,
        color: Colors.text.primary,
        backgroundColor: 'transparent',
    },
    text: {
        color: Colors.text.primary,
    },
    textgroup: {
        backgroundColor: 'transparent',
    },
    strong: {
        fontWeight: 'bold',
        color: Colors.text.primary,
    },
    em: {
        fontStyle: 'italic',
        color: Colors.text.secondary,
    },
    // Blockquotes
    blockquote: {
        backgroundColor: Colors.surfaceHighlight,
        borderLeftColor: Colors.accent,
        borderLeftWidth: 4,
        paddingLeft: 16,
        paddingVertical: 8,
        marginVertical: 12,
        borderRadius: 4,
    },
    // Horizontal rule
    hr: {
        backgroundColor: Colors.border,
        height: 1,
        marginVertical: 20,
    },
    // Code (in case needed)
    code_inline: {
        backgroundColor: Colors.surfaceHighlight,
        color: Colors.accent,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        fontFamily: 'monospace',
    },
    code_block: {
        backgroundColor: Colors.surface,
        padding: 12,
        borderRadius: 8,
        marginVertical: 12,
    },
    fence: {
        backgroundColor: Colors.surface,
        padding: 12,
        borderRadius: 8,
        marginVertical: 12,
    },
    // Links
    link: {
        color: Colors.accent,
        textDecorationLine: 'underline',
    },
};
