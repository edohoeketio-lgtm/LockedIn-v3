import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { StyleSheet, View, ViewProps } from 'react-native';

export function Card({ style, children, ...rest }: ViewProps) {
    return (
        <View style={[styles.card, style]} {...rest}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.surface,
        borderRadius: Layout.radius.lg,
        borderWidth: 1,
        borderColor: Colors.border,
        padding: Layout.spacing.md,
    },
});
