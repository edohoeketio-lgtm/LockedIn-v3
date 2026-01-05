import { Colors } from '@/constants/Colors';
import { StyleSheet, Text, type TextProps } from 'react-native';

export type ThemedTextProps = TextProps & {
    variant?: 'largeTitle' | 'title1' | 'title2' | 'title3' | 'headline' | 'body' | 'callout' | 'caption1' | 'caption2';
    color?: string;
    weight?: 'normal' | 'medium' | 'semibold' | 'bold';
};

export function ThemedText({
    style,
    variant = 'body',
    color = Colors.text.primary,
    weight = 'normal',
    ...rest
}: ThemedTextProps) {
    return (
        <Text
            style={[
                { color },
                styles[variant],
                styles[weight],
                style,
            ]}
            {...rest}
        />
    );
}

const styles = StyleSheet.create({
    largeTitle: { fontSize: 34, lineHeight: 41 },
    title1: { fontSize: 28, lineHeight: 34 },
    title2: { fontSize: 22, lineHeight: 28 },
    title3: { fontSize: 20, lineHeight: 25 },
    headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
    body: { fontSize: 17, lineHeight: 22 },
    callout: { fontSize: 16, lineHeight: 21 },
    caption1: { fontSize: 12, lineHeight: 16 },
    caption2: { fontSize: 11, lineHeight: 13 },

    normal: { fontWeight: '400' },
    medium: { fontWeight: '500' },
    semibold: { fontWeight: '600' },
    bold: { fontWeight: '700' },
});
