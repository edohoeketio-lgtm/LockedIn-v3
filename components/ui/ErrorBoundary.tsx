import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Props {
    children: React.ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error: Error) {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
        this.setState({ errorInfo });
    }

    handleReload = () => {
        // In strict Expo Go, complete reload isn't always programmatic without Updates API
        // but resetting state often helps if it was transient.
        this.setState({ hasError: false, error: null, errorInfo: null });
    };

    render() {
        if (this.state.hasError) {
            return (
                <SafeAreaView style={styles.container}>
                    <View style={styles.content}>
                        <Text style={styles.title}>Something went wrong.</Text>
                        <Text style={styles.subtitle}>
                            We've captured the error. Please try reloading.
                        </Text>

                        <ScrollView style={styles.errorBox}>
                            <Text style={styles.errorText}>
                                {this.state.error?.toString()}
                            </Text>
                            {this.state.errorInfo && (
                                <Text style={styles.stackTrace}>
                                    {this.state.errorInfo.componentStack}
                                </Text>
                            )}
                        </ScrollView>

                        <TouchableOpacity style={styles.button} onPress={this.handleReload}>
                            <Text style={styles.buttonText}>Reload Application</Text>
                        </TouchableOpacity>
                    </View>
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
        justifyContent: 'center',
        padding: 20,
    },
    content: {
        alignItems: 'center',
        flex: 1,
        paddingTop: 60
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#8E8E93',
        marginBottom: 24,
        textAlign: 'center'
    },
    errorBox: {
        width: '100%',
        maxHeight: 300,
        backgroundColor: '#1C1C1E',
        borderRadius: 8,
        padding: 12,
        marginBottom: 24,
    },
    errorText: {
        color: '#FF453A',
        fontFamily: 'Courier',
        marginBottom: 12,
    },
    stackTrace: {
        color: '#8E8E93',
        fontFamily: 'Courier',
        fontSize: 12,
    },
    button: {
        backgroundColor: '#0A84FF',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    buttonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
});
