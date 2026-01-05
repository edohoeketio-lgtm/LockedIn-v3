import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { BlockCategory } from '@/types';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from './ThemedText';

interface PillProps {
    category: BlockCategory;
}

const CATEGORY_COLORS: Record<BlockCategory, string> = {
    Admin: Colors.text.tertiary,
    Delivery: Colors.accent,
    Money: Colors.success,
    Relocation: '#A78BFA', // Purple
    Health: Colors.danger,
    Learning: Colors.warning,
    Break: Colors.border,
    Bio: Colors.border,
};

export function Pill({ category }: PillProps) {
    const color = CATEGORY_COLORS[category] || Colors.text.secondary;

    return (
        <View style={[styles.container, { borderColor: color }]}>
            <ThemedText
                variant="caption2"
                weight="medium"
                style={{ color: color }}
            >
                {category.toUpperCase()}
            </ThemedText>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: Layout.radius.sm,
        borderWidth: 1,
        alignSelf: 'flex-start',
    },
});
