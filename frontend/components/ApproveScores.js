import React, { useState, useEffect } from 'react';
import {
  Text, View, FlatList, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import styles from './StakeholderStyles';
import confirmAction from './confirm';

// Use case 12: Approve scores from the staging area.
// Pending 6-arrow ends (IsApproved = 0) are listed. Approving runs the
// ApproveStagingEndScore stored procedure; rejecting deletes the row.

const arrowPoints = (v) => {
  if (v === 'X' || v === 'x') return 10;
  if (v === 'M' || v === 'm') return 0;
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
};

export default function ApproveScores({ apiBaseUrl }) {
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const data = await fetch(`${apiBaseUrl}/api/staging-scores`).then((x) => x.json());
      setScores(Array.isArray(data) ? data : []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const arrowsOf = (item) =>
    [item.Arrow1, item.Arrow2, item.Arrow3, item.Arrow4, item.Arrow5, item.Arrow6];

  const endTotal = (item) => arrowsOf(item).reduce((sum, a) => sum + arrowPoints(a), 0);

  const approve = (item) => {
    confirmAction('Approve end', `Approve ${item.ArcherName}'s end (total ${endTotal(item)})?`, async () => {
      try {
        const res = await fetch(`${apiBaseUrl}/api/staging-scores/${item.StagingID}/approve`, { method: 'POST' });
        if (!res.ok) throw new Error('Approve failed');
        load();
      } catch (e) { console.error(e); }
    });
  };

  const reject = (item) => {
    confirmAction('Reject end', `Reject and delete ${item.ArcherName}'s pending end?`, async () => {
      try {
        await fetch(`${apiBaseUrl}/api/staging-scores/${item.StagingID}`, { method: 'DELETE' });
        load();
      } catch (e) { console.error(e); }
    });
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{item.ArcherName || `Archer #${item.ArcherID}`}</Text>
      <Text style={styles.cardDetail}>
        {item.RoundName || 'No round'} | {item.Equipment} | {item.Date ? new Date(item.Date).toLocaleDateString() : 'N/A'}
      </Text>
      <Text style={styles.cardDetail}>
        Arrows: {arrowsOf(item).join('  ')}  →  End total: {endTotal(item)}
      </Text>
      <View style={styles.cardActions}>
        <TouchableOpacity style={[styles.smallBtn, styles.approveBtn]} onPress={() => approve(item)}>
          <Text style={styles.approveBtnText}>Approve</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.smallBtn, styles.deleteBtn]} onPress={() => reject(item)}>
          <Text style={styles.deleteBtnText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) return <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />;

  return (
    <>
      <Text style={styles.cardDetail}>
        Provisional 6-arrow ends awaiting approval. Approving expands the end into the official match records.
      </Text>
      <View style={{ height: 12 }} />
      <FlatList
        data={scores}
        keyExtractor={(item) => item.StagingID.toString()}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.emptyText}>No pending ends to approve.</Text>}
      />
    </>
  );
}
