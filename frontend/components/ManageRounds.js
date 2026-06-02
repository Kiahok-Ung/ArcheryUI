import React, { useState, useEffect } from 'react';
import {
  Text, View, FlatList, TextInput, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import styles from './StakeholderStyles';
import confirmAction from './confirm';

// Use case 9: Manage shooting round definitions.
export default function ManageRounds({ apiBaseUrl }) {
  const [rounds, setRounds] = useState([]);
  const [loading, setLoading] = useState(true);

  const emptyForm = { RoundName: '', TotalArrow: '', MaxScore: '' };
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await fetch(`${apiBaseUrl}/api/rounds`).then((x) => x.json());
      setRounds(Array.isArray(data) ? data : []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(emptyForm); setEditingId(null); setShowForm(true); };
  const openEdit = (item) => {
    setForm({
      RoundName: item.RoundName || '',
      TotalArrow: item.TotalArrow != null ? String(item.TotalArrow) : '',
      MaxScore: item.MaxScore != null ? String(item.MaxScore) : '',
    });
    setEditingId(item.RoundID);
    setShowForm(true);
  };

  const save = async () => {
    if (!form.RoundName.trim()) return;
    try {
      const url = editingId ? `${apiBaseUrl}/api/rounds/${editingId}` : `${apiBaseUrl}/api/rounds`;
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          RoundName: form.RoundName,
          TotalArrow: form.TotalArrow === '' ? null : Number(form.TotalArrow),
          MaxScore: form.MaxScore === '' ? null : Number(form.MaxScore),
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      setShowForm(false);
      load();
    } catch (e) { console.error(e); }
  };

  const remove = (item) => {
    confirmAction('Delete round', `Remove "${item.RoundName}"?`, async () => {
      try {
        await fetch(`${apiBaseUrl}/api/rounds/${item.RoundID}`, { method: 'DELETE' });
        load();
      } catch (e) { console.error(e); }
    });
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{item.RoundName}</Text>
      <Text style={styles.cardDetail}>
        Arrows: {item.TotalArrow ?? 'N/A'} | Max score: {item.MaxScore ?? 'N/A'}
      </Text>
      <View style={styles.cardActions}>
        <TouchableOpacity style={[styles.smallBtn, styles.editBtn]} onPress={() => openEdit(item)}>
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.smallBtn, styles.deleteBtn]} onPress={() => remove(item)}>
          <Text style={styles.deleteBtnText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) return <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />;

  if (showForm) {
    return (
      <>
        <Text style={styles.subHeader}>{editingId ? 'Edit Round' : 'Add Round'}</Text>
        <View style={styles.formCard}>
          <Text style={styles.label}>Round Name *</Text>
          <TextInput
            style={styles.input}
            value={form.RoundName}
            onChangeText={(t) => setForm({ ...form, RoundName: t })}
            placeholder="e.g. WA70/1440, Sydney"
          />
          <Text style={styles.label}>Total Arrows</Text>
          <TextInput
            style={styles.input}
            value={form.TotalArrow}
            onChangeText={(t) => setForm({ ...form, TotalArrow: t.replace(/[^0-9]/g, '') })}
            keyboardType="numeric"
            placeholder="e.g. 144"
          />
          <Text style={styles.label}>Max Score</Text>
          <TextInput
            style={styles.input}
            value={form.MaxScore}
            onChangeText={(t) => setForm({ ...form, MaxScore: t.replace(/[^0-9]/g, '') })}
            keyboardType="numeric"
            placeholder="e.g. 1440"
          />
          <View style={styles.formRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowForm(false)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.smallBtn, styles.approveBtn]} onPress={save}>
              <Text style={styles.approveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <TouchableOpacity style={styles.primaryBtn} onPress={openAdd}>
        <Text style={styles.primaryBtnText}>+ Add Round</Text>
      </TouchableOpacity>
      <FlatList
        data={rounds}
        keyExtractor={(item) => item.RoundID.toString()}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.emptyText}>No rounds defined yet.</Text>}
      />
    </>
  );
}
