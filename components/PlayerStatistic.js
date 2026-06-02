import React from 'react';
import { 
  Text, 
  View, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator
} from 'react-native';
import styles from './PlayerStatisticStyles';

export default function PlayerStatistic({ 
  selectedArcher, 
  onBack, 
  matches, 
  loadingMatches 
}) {
  const renderMatchItem = ({ item }) => (
    <View style={styles.matchCard}>
      <Text style={styles.matchTitle}>{item.CompetitionName || 'Unknown Competition'}</Text>
      <Text style={styles.matchDetail}>Date: {item.Date ? new Date(item.Date).toLocaleDateString() : 'N/A'}</Text>
      <Text style={styles.matchDetail}>Score: {item.TotalScore} | Equip: {item.Equipment}</Text>
    </View>
  );

  return (
    <>
      <TouchableOpacity style={styles.backButton} onPress={onBack}>
        <Text style={styles.backButtonText}>? Back to Roster</Text>
      </TouchableOpacity>
      
      <View style={styles.profileHeader}>
        <Text style={styles.header}>{selectedArcher.ArcherName}</Text>
        <Text style={styles.cardSubtitle}>
          Club: {selectedArcher.Club || 'None'} | Class: {selectedArcher.ClassName || 'Unknown'}
        </Text>
      </View>

      <Text style={styles.subHeader}>Match History</Text>
      
      {loadingMatches ? (
        <ActivityIndicator size="large" color="#0000ff" style={styles.loader} />
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(item) => item.MatchID.toString()}
          renderItem={renderMatchItem}
          ListEmptyComponent={<Text style={styles.emptyText}>No match history found.</Text>}
        />
      )}
    </>
  );
}
