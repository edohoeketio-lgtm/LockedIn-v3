import { Colors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Switch, View, ViewStyle } from 'react-native';
import { ScalePressable } from './ScalePressable';
import { ThemedText } from './ThemedText';

// ----------------------------------------------------------------------
// 1. SettingsSection & Footer
// ----------------------------------------------------------------------
interface SettingsSectionProps {
    title?: string; // Optional now, seemingly
}
export const SettingsSection = ({ title }: SettingsSectionProps) => {
    if (!title) return <View style={{ height: 20 }} />; // Just spacing if no title
    return (
        <View style={styles.sectionHeader}>
            <ThemedText variant="caption1" color="#8E8E93" style={styles.sectionHeaderText}>
                {title.toUpperCase()}
            </ThemedText>
        </View>
    );
};

export const SettingsFooter = ({ text }: { text: string }) => (
    <ThemedText variant="caption2" color="#636366" style={styles.sectionFooter}>
        {text}
    </ThemedText>
);

// ----------------------------------------------------------------------
// 2. SettingsGroup (The Card)
// ----------------------------------------------------------------------
interface SettingsGroupProps {
    children: React.ReactNode;
}
export const SettingsGroup = ({ children }: SettingsGroupProps) => {
    const arrayChildren = React.Children.toArray(children);

    return (
        <View style={styles.group}>
            {arrayChildren.map((child, index) => {
                const isLast = index === arrayChildren.length - 1;
                return (
                    <React.Fragment key={index}>
                        {child}
                        {!isLast && <View style={styles.divider} />}
                    </React.Fragment>
                );
            })}
        </View>
    );
};

// ----------------------------------------------------------------------
// 3. SettingsRow & SettingsToggleRow
// ----------------------------------------------------------------------

interface BaseSettingsRowProps {
    icon?: keyof typeof Ionicons.glyphMap; // Icon optional now for flexibility
    iconColor?: string;
    label: string;
    subtitle?: string;
    isDestructive?: boolean;
    style?: ViewStyle;
}

interface SettingsRowActionProps extends BaseSettingsRowProps {
    onPress: () => void;
    value?: string;
    showChevron?: boolean;
    rightElement?: React.ReactNode;
    leftElement?: React.ReactNode;
}

interface SettingsRowToggleProps extends BaseSettingsRowProps {
    value: boolean;
    onValueChange: (val: boolean) => void;
}

const RowIcon = ({ icon }: { icon: keyof typeof Ionicons.glyphMap }) => (
    <View style={styles.iconContainer}>
        <Ionicons name={icon} size={22} color="#FFFFFF" />
    </View>
);

export const SettingsRow = ({
    icon,
    // iconColor,
    label,
    subtitle,
    isDestructive,
    onPress,
    value,
    showChevron = true,
    rightElement,
    leftElement
}: SettingsRowActionProps) => {
    return (
        <ScalePressable onPress={onPress}>
            <View style={styles.row}>
                {/* Left Content */}
                {leftElement}
                {!leftElement && icon && <RowIcon icon={icon} />}

                {/* Middle Text */}
                <View style={[styles.textContainer, (!icon && !leftElement) && { marginLeft: 0 }]}>
                    <ThemedText
                        variant="body"
                        color={isDestructive ? Colors.danger : "#FFFFFF"}
                        numberOfLines={1}
                    >
                        {label}
                    </ThemedText>
                    {subtitle && (
                        <ThemedText variant="caption2" color="#8E8E93" numberOfLines={1}>
                            {subtitle}
                        </ThemedText>
                    )}
                </View>

                {/* Right Value / Chevron */}
                <View style={styles.rightContainer}>
                    {rightElement}

                    {value && (
                        <ThemedText variant="body" color="#8E8E93" style={styles.valueText}>
                            {value}
                        </ThemedText>
                    )}

                    {showChevron && !rightElement && (
                        <Ionicons name="chevron-forward" size={16} color="#5C5C5E" style={{ marginLeft: 6 }} />
                    )}
                </View>
            </View>
        </ScalePressable>
    );
};

export const SettingsToggleRow = ({
    icon,
    // iconColor,
    label,
    subtitle,
    value,
    onValueChange
}: SettingsRowToggleProps) => {
    return (
        <View style={styles.row}>
            {icon && <RowIcon icon={icon} />}

            <View style={styles.textContainer}>
                <ThemedText variant="body" color="#FFFFFF">
                    {label}
                </ThemedText>
                {subtitle && (
                    <ThemedText variant="caption2" color="#8E8E93">
                        {subtitle}
                    </ThemedText>
                )}
            </View>

            {/* Right Toggle */}
            <View style={styles.rightContainer}>
                <Switch
                    value={value}
                    onValueChange={onValueChange}
                    trackColor={{ true: Colors.accent, false: '#3A3A3C' }}
                />
            </View>
        </View>
    );
};

// ----------------------------------------------------------------------
// 5. AccountHeroCard (New)
// ----------------------------------------------------------------------
interface AccountHeroCardProps {
    title: string;
    subtitle: string;
    chipText: string;
    onPressCTA?: () => void;
    ctaLabel?: string;
}

export const AccountHeroCard = ({ title, subtitle, chipText, onPressCTA, ctaLabel }: AccountHeroCardProps) => {
    return (
        <View style={styles.heroCard}>
            <View style={styles.heroContent}>
                <View style={styles.heroHeader}>
                    <ThemedText variant="headline" weight="bold" style={{ fontSize: 22 }}>
                        {title}
                    </ThemedText>
                    <View style={styles.heroChip}>
                        <ThemedText variant="caption2" weight="bold" color="#000000">
                            {chipText}
                        </ThemedText>
                    </View>
                </View>
                <ThemedText variant="body" color="#8E8E93" style={{ marginTop: 4, marginBottom: onPressCTA ? 20 : 0 }}>
                    {subtitle}
                </ThemedText>

                {onPressCTA && ctaLabel && (
                    <ScalePressable onPress={onPressCTA}>
                        <View style={styles.heroButton}>
                            <ThemedText variant="body" weight="semibold" color="#000000">
                                {ctaLabel}
                            </ThemedText>
                            <Ionicons name="arrow-forward" size={16} color="#000000" style={{ marginLeft: 6 }} />
                        </View>
                    </ScalePressable>
                )}
            </View>
        </View>
    );
};

// ----------------------------------------------------------------------
// 4. StatusPill (New)
// ----------------------------------------------------------------------
export const StatusPill = ({ status }: { status: 'healthy' | 'issue' | 'offline' | 'degraded' | 'misconfigured' }) => {
    let color = Colors.text.tertiary;
    if (status === 'healthy') color = Colors.success;
    else if (status === 'issue' || status === 'degraded') color = Colors.warning;
    else if (status === 'offline' || status === 'misconfigured') color = Colors.danger;

    return (
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: `${color}20`, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color, marginRight: 6 }} />
            <ThemedText variant="caption2" color={color} weight="semibold">
                {status.toUpperCase()}
            </ThemedText>
        </View>
    );
};

// ----------------------------------------------------------------------
// Styles
// ----------------------------------------------------------------------
const styles = StyleSheet.create({
    // Section
    sectionHeader: {
        paddingHorizontal: 16,
        paddingBottom: 8,
        paddingTop: 24, // Consistent spacing
    },
    sectionHeaderText: {
        marginLeft: 4,
        fontWeight: '600',
        fontSize: 13,
        letterSpacing: 0.5,
    },
    sectionFooter: {
        marginHorizontal: 16,
        marginTop: 8,
        marginLeft: 20, // Align with text visually
    },

    // Group / Card
    group: {
        backgroundColor: '#141418', // Reference Card Color
        borderRadius: 20,           // Larger Radius
        marginHorizontal: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#232332',     // Subtle border
        marginBottom: 20,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: '#2C2C2E',
        marginLeft: 58,
    },

    // Account Hero Card
    heroCard: {
        backgroundColor: '#141418',
        borderRadius: 20,
        marginHorizontal: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#232332',
        overflow: 'hidden',
    },
    heroContent: {
        padding: 20,
    },
    heroHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    heroChip: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    heroButton: {
        backgroundColor: '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
    },

    // Row
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        height: 56,
        backgroundColor: 'transparent',
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textContainer: {
        flex: 1,
        marginLeft: 12,
        justifyContent: 'center',
    },
    rightContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    valueText: {
        fontSize: 16,
        marginRight: 4,
        color: '#8E8E93',
    }
});
