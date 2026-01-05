import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from './ui/ThemedText';

interface Props {
    children: React.ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: any | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error: Error) {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: any) {
        console.error("Uncaught Error:", error, errorInfo);
        this.setState({ errorInfo });
    }

    handleReload = () => {
        // In strict Expo, we might just clear state or force update. 
        // Ideally, reload the bundle, but clearing state works for "Try Again"
        this.setState({ hasError: false, error: null, errorInfo: null });
    };

    render() {
        if (this.state.hasError) {
            return (
                <SafeAreaView style={styles.container}>
                    <ScrollView contentContainerStyle={styles.scroll}>
                        <ThemedText type="title" style={styles.title}>Something went wrong.</ThemedText>
                        <ThemedText style={styles.message}>
                            {this.state.error?.toString()}
                        </ThemedText>

                        <View style={styles.card}>
                            <ThemedText type="defaultSemiBold">Stack Trace (Dev Only):</ThemedText>
                            <Text style={styles.stack}>
                                {this.state.errorInfo?.componentStack || "No stack trace available."}
                            </Text>
                        </View>

                        <TouchableOpacity style={styles.button} onPress={this.handleReload}>
                            <Text style={styles.buttonText}>Try Again</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </SafeAreaView>
            );
        }

        return this.props.children;
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        padding: 20,
    },
    scroll: {
        alignItems: 'center',
        paddingBottom: 40,
    },
    title: {
        color: '#FF453A',
        marginBottom: 10,
        marginTop: 40,
    },
    message: {
        textAlign: 'center',
        marginBottom: 20,
        opacity: 0.8,
    },
    card: {
        backgroundColor: '#1C1C1E',
        padding: 15,
        borderRadius: 12,
        width: '100%',
        marginBottom: 20,
    },
    stack: {
        fontFamily: 'Courier',
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 5,
    },
    button: {
        backgroundColor: '#0A84FF',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 8,
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
});
