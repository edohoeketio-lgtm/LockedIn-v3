import React, { useState, useMemo } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/ui/ThemedText';
import { Card } from '@/components/ui/Card';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useStorage } from '@/context/StorageContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Client } from '@/types';

export default function IncomeScreen() {
    const router = useRouter();
    const { clients, addClient, updateClient, deleteClient } = useStorage();
    const [showAddForm, setShowAddForm] = useState(false);
    const [newName, setNewName] = useState('');
    const [newAmount, setNewAmount] = useState('');
    const [newType, setNewType] = useState<'retainer' | 'one-time'>('one-time');
    const [newProject, setNewProject] = useState('');
    
    const totalReceived = useMemo(() => 
        clients.reduce((sum, c) => sum + (Number(c.paidAmount) || 0), 0)
    , [clients]);
    
    const totalExpected = useMemo(() => 
        clients.reduce((sum, c) => sum + c.amount, 0)
    , [clients]);
    
    const goal = 5000;
    const progress = Math.min(100, Math.max(0, (totalReceived / goal) * 100));
    
    const handleAddClient = () => {
        if (!newName.trim() || !newAmount.trim()) {
            Alert.alert('Error', 'Enter client name and contract amount');
            return;
        }
        const amount = parseFloat(newAmount);
        if (isNaN(amount) || amount <= 0) {
            Alert.alert('Error', 'Enter a valid amount');
            return;
        }
        
        addClient({
            name: newName.trim(),
            project: newProject.trim() || undefined,
            amount,
            paidAmount: 0,
            type: newType,
            status: 'pending'
        });
        
        setNewName('');
        setNewProject('');
        setNewAmount('');
        setShowAddForm(false);
    };
    
    const handleLogPayment = (client: Client) => {
        Alert.prompt(
            `Update Payment - ${client.name}`,
            `Contract: $${client.amount}\nReceived so far: $${client.paidAmount || 0}\n\nEnter amount to add (use - to subtract):`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Update',
                    onPress: (text) => {
                        const payment = parseFloat(text || '0');
                        if (isNaN(payment) || payment === 0) return;
                        
                        const newPaid = Math.max(0, (client.paidAmount || 0) + payment); // Prevent negative total
                        const newStatus = newPaid >= client.amount ? 'paid' : 'partial';
                        
                        updateClient(client.id, {
                            paidAmount: newPaid,
                            status: newStatus,
                            paidAt: newStatus === 'paid' ? Date.now() : client.paidAt
                        });
                    }
                }
            ],
            'plain-text',
            ''
        );
    };
    
    const handleDelete = (client: Client) => {
        Alert.alert(
            'Delete Client',
            `Remove ${client.name}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteClient(client.id) }
            ]
        );
    };
    
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'paid': return Colors.success;
            case 'partial': return Colors.accent;
            default: return Colors.warning;
        }
    };
    
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={28} color={Colors.text.primary} />
                </TouchableOpacity>
                <ThemedText variant="title1" weight="bold">Income Tracker</ThemedText>
                <View style={{ width: 28 }} />
            </View>
            
            <ScrollView contentContainerStyle={styles.content}>
                {/* Summary Card */}
                <Card style={styles.summaryCard}>
                    <ThemedText variant="caption1" color={Colors.accent}>MONTHLY GOAL</ThemedText>
                    <View style={styles.amountRow}>
                        <ThemedText variant="largeTitle" weight="bold">${totalReceived.toLocaleString()}</ThemedText>
                        <ThemedText variant="body" color={Colors.text.tertiary}> / $5,000</ThemedText>
                    </View>
                    
                    <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${progress}%` }]} />
                    </View>
                    
                    <View style={styles.statsRow}>
                        <View style={styles.stat}>
                            <ThemedText variant="caption2" color={Colors.text.tertiary}>RECEIVED</ThemedText>
                            <ThemedText variant="headline" weight="semibold" color={Colors.success}>
                                ${totalReceived.toLocaleString()}
                            </ThemedText>
                        </View>
                        <View style={styles.stat}>
                            <ThemedText variant="caption2" color={Colors.text.tertiary}>EXPECTED</ThemedText>
                            <ThemedText variant="headline" weight="semibold" color={Colors.text.secondary}>
                                ${totalExpected.toLocaleString()}
                            </ThemedText>
                        </View>
                    </View>
                </Card>
                
                {/* Client List */}
                <View style={styles.sectionHeader}>
                    <ThemedText variant="headline" weight="semibold">Clients</ThemedText>
                    <TouchableOpacity 
                        style={styles.addButton}
                        onPress={() => setShowAddForm(!showAddForm)}
                    >
                        <Ionicons name={showAddForm ? "close" : "add"} size={20} color={Colors.accent} />
                    </TouchableOpacity>
                </View>
                
                {/* Add Form */}
                {showAddForm && (
                    <Card style={styles.addForm}>
                        <TextInput
                            style={styles.input}
                            placeholder="Client name"
                            placeholderTextColor={Colors.text.tertiary}
                            value={newName}
                            onChangeText={setNewName}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Project name (optional)"
                            placeholderTextColor={Colors.text.tertiary}
                            value={newProject}
                            onChangeText={setNewProject}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Contract amount ($)"
                            placeholderTextColor={Colors.text.tertiary}
                            value={newAmount}
                            onChangeText={setNewAmount}
                            keyboardType="numeric"
                        />
                        <View style={styles.typeRow}>
                            <TouchableOpacity 
                                style={[styles.typeButton, newType === 'retainer' && styles.typeButtonActive]}
                                onPress={() => setNewType('retainer')}
                            >
                                <ThemedText variant="caption1" color={newType === 'retainer' ? Colors.accent : Colors.text.tertiary}>
                                    🔄 Retainer
                                </ThemedText>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={[styles.typeButton, newType === 'one-time' && styles.typeButtonActive]}
                                onPress={() => setNewType('one-time')}
                            >
                                <ThemedText variant="caption1" color={newType === 'one-time' ? Colors.accent : Colors.text.tertiary}>
                                    📦 One-time
                                </ThemedText>
                            </TouchableOpacity>
                        </View>
                        <TouchableOpacity style={styles.saveButton} onPress={handleAddClient}>
                            <ThemedText variant="body" weight="semibold" color="#fff">Add Client</ThemedText>
                        </TouchableOpacity>
                    </Card>
                )}
                
                {/* Client Cards */}
                {clients.length === 0 ? (
                    <Card style={styles.emptyCard}>
                        <ThemedText variant="body" color={Colors.text.tertiary} style={{ textAlign: 'center' }}>
                            No clients yet. Tap + to add your first client.
                        </ThemedText>
                    </Card>
                ) : (
                    clients.map(client => {
                        const paymentProgress = client.amount > 0 ? ((client.paidAmount || 0) / client.amount) * 100 : 0;
                        
                        return (
                            <Card key={client.id} style={styles.clientCard}>
                                <TouchableOpacity 
                                    style={styles.clientRow}
                                    onPress={() => handleLogPayment(client)}
                                    onLongPress={() => handleDelete(client)}
                                >
                                    <View style={styles.clientInfo}>
                                        <ThemedText variant="body" weight="semibold">{client.name}</ThemedText>
                                        <ThemedText variant="caption2" color={Colors.text.tertiary}>
                                            {client.project ? `${client.project} • ` : ''}{client.type === 'retainer' ? '🔄' : '📦'} ${client.amount.toLocaleString()}
                                        </ThemedText>
                                        
                                        {/* Payment progress bar */}
                                        <View style={styles.clientProgress}>
                                            <View style={[styles.clientProgressFill, { width: `${Math.min(100, paymentProgress)}%` }]} />
                                        </View>
                                    </View>
                                    <View style={styles.clientAmount}>
                                        <ThemedText variant="headline" weight="bold" color={getStatusColor(client.status)}>
                                            ${(client.paidAmount || 0).toLocaleString()}
                                        </ThemedText>
                                        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(client.status) + '20' }]}>
                                            <ThemedText variant="caption2" weight="bold" color={getStatusColor(client.status)}>
                                                {client.status.toUpperCase()}
                                            </ThemedText>
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            </Card>
                        );
                    })
                )}
                
                <ThemedText variant="caption2" color={Colors.text.tertiary} style={styles.hint}>
                    Tap to log payment • Long press to delete
                </ThemedText>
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
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Layout.spacing.md,
        paddingVertical: Layout.spacing.sm,
    },
    content: {
        padding: Layout.spacing.md,
    },
    summaryCard: {
        marginBottom: Layout.spacing.lg,
    },
    amountRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginTop: 4,
    },
    progressBar: {
        height: 8,
        backgroundColor: Colors.surfaceHighlight,
        borderRadius: 4,
        marginTop: Layout.spacing.md,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: Colors.accent,
        borderRadius: 4,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: Layout.spacing.md,
        paddingTop: Layout.spacing.md,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: Colors.border,
    },
    stat: {
        alignItems: 'center',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Layout.spacing.sm,
    },
    addButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: Colors.surfaceHighlight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addForm: {
        marginBottom: Layout.spacing.md,
    },
    input: {
        backgroundColor: Colors.surfaceHighlight,
        borderRadius: 8,
        padding: 12,
        marginBottom: 8,
        color: Colors.text.primary,
        fontSize: 16,
    },
    typeRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    typeButton: {
        flex: 1,
        padding: 10,
        borderRadius: 8,
        backgroundColor: Colors.surfaceHighlight,
        alignItems: 'center',
    },
    typeButtonActive: {
        borderWidth: 1,
        borderColor: Colors.accent,
    },
    saveButton: {
        backgroundColor: Colors.accent,
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
    emptyCard: {
        padding: Layout.spacing.lg,
    },
    clientCard: {
        marginBottom: Layout.spacing.sm,
    },
    clientRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    clientInfo: {
        flex: 1,
        marginRight: 12,
    },
    clientProgress: {
        height: 4,
        backgroundColor: Colors.surfaceHighlight,
        borderRadius: 2,
        marginTop: 6,
        overflow: 'hidden',
    },
    clientProgressFill: {
        height: '100%',
        backgroundColor: Colors.success,
        borderRadius: 2,
    },
    clientAmount: {
        alignItems: 'flex-end',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        marginTop: 4,
    },
    hint: {
        textAlign: 'center',
        marginTop: Layout.spacing.md,
    },
});
