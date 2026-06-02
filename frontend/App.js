import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { 
  StyleSheet, 
  Text, 
  View, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  SafeAreaView,
  Platform
} from 'react-native';
import PlayerStatistic from './components/PlayerStatistic';
import Stakeholder from './components/Stakeholder';

// Use 10.0.2.2 for Android emulator to access PC localhost, otherwise localhost
const API_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

export default function App() {
  const [role, setRole] = useState('archer'); // 'archer' | 'stakeholder'
  const [archers, setArchers] = useState([]);
  const [selectedArcher, setSelectedArcher] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMatches, setLoadingMatches] = useState(false);

  useEffect(() => {
    fetchArchers();
  }, []);

  const fetchArchers = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/archers`);
      if (!response.ok) throw new Error('Failed to fetch archers');
      const data = await response.json();
      setArchers(data);
    } catch (error) {
      console.error(error);
      // Fallback or error handling can be done here
    } finally {
      setLoading(false);
    }
  };

  const fetchMatches = async (archerId) => {
    try {
      setLoadingMatches(true);
      const response = await fetch(`${API_BASE_URL}/api/archers/${archerId}/matches`);
      if (!response.ok) throw new Error('Failed to fetch matches');
      const data = await response.json();
      setMatches(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleArcherPress = (archer) => {
    setSelectedArcher(archer);
    fetchMatches(archer.ArcherID);
  };

  const renderArcherItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => handleArcherPress(item)}
    >
      <Text style={styles.cardTitle}>{item.ArcherName}</Text>
      <Text style={styles.cardSubtitle}>
        Club: {item.Club || 'None'} | Class: {item.ClassName || 'Unknown'}
      </Text>
      <Text style={styles.cardDetail}>Equipment: {item.DefaultEquipment}</Text>
    </TouchableOpacity>
  );

  const renderArcherView = () => (
    !selectedArcher ? (
      <>
        <Text style={styles.header}>Archery Roster</Text>
        {loading ? (
          <ActivityIndicator size="large" color="#0000ff" style={styles.loader} />
        ) : (
          <FlatList
            data={archers}
            keyExtractor={(item) => item.ArcherID.toString()}
            renderItem={renderArcherItem}
            ListEmptyComponent={<Text style={styles.emptyText}>No archers found. Make sure your database is imported!</Text>}
          />
        )}
      </>
    ) : (
      <PlayerStatistic
        selectedArcher={selectedArcher}
        onBack={() => setSelectedArcher(null)}
        matches={matches}
        loadingMatches={loadingMatches}
      />
    )
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Role toggle: switch between the Archer and Recorder experiences */}
        <View style={styles.roleToggle}>
          <TouchableOpacity
            style={[styles.roleButton, role === 'archer' && styles.roleButtonActive]}
            onPress={() => { setRole('archer'); setSelectedArcher(null); }}
          >
            <Text style={[styles.roleButtonText, role === 'archer' && styles.roleButtonTextActive]}>
              Archer
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.roleButton, role === 'stakeholder' && styles.roleButtonActive]}
            onPress={() => setRole('stakeholder')}
          >
            <Text style={[styles.roleButtonText, role === 'stakeholder' && styles.roleButtonTextActive]}>
              Recorder
            </Text>
          </TouchableOpacity>
        </View>

        {role === 'archer' ? renderArcherView() : <Stakeholder apiBaseUrl={API_BASE_URL} />}
        <StatusBar style="auto" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingTop: Platform.OS === 'android' ? 40 : 0,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  roleToggle: {
    flexDirection: 'row',
    backgroundColor: '#e9e9ee',
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  roleButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  roleButtonActive: {
    backgroundColor: '#007AFF',
  },
  roleButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#555',
  },
  roleButtonTextActive: {
    color: '#fff',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333',
  },
  loader: {
    marginTop: 40,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#222',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  cardDetail: {
    fontSize: 14,
    color: '#888',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
    color: '#666',
  }
});