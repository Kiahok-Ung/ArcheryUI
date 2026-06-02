import React, { useState, useEffect } from 'react';
import {
  Text, View, FlatList, TextInput, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import styles from './StakeholderStyles';
import confirmAction from './confirm';

// Use case 10: Manage tournaments (competitions).
export default function ManageTournaments({ apiBaseUrl }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const emptyForm = { CompetitionName: '', Date: '', IsChampionship: false };
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await fetch(`${apiBaseUrl}/api/competitions`).then((x) => x.json());
      setItems(Array.isArray(data) ? data : []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const toDateInput = (d) => (d ? String(d).slice(0, 10) : '');

  const openAdd = () => { setForm(emptyForm); setEditingId(null); setError(null); setShowForm(true); };
  const openEdit = (item) => {
    setForm({
      CompetitionName: item.CompetitionName || '',
      Date: toDateInput(item.Date),
      IsChampionship: !!item.IsChampionship,
    });
    setEditingId(item.CompetitionID);
    setError(null);
    setShowForm(true);
  };

  const save = async () => {
    if (!form.CompetitionName.trim()) { setError('Name is required.'); return; }
    if (!form.Date.trim()) { setError('Date is required.'); return; }
    try {
      const url = editingId ? `${apiBaseUrl}/api/competitions/${editingId}` : `${apiBaseUrl}/api/competitions`;
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Save failed');
      setShowForm(false);
      load();
    } catch (e) {
      console.error(e);
      setError('Save failed. Check the date format (YYYY-MM-DD).');
    }
  };

  const remove = (item) => {
    confirmAction('Delete tournament', `Remove "${item.CompetitionName}"?`, async () => {
      try {
        await fetch(`${apiBaseUrl}/api/competitions/${item.CompetitionID}`, { method: 'DELETE' });
        load();
      } catch (e) { console.error(e); }
    });
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {item.CompetitionName}{item.IsChampionship ? '  🏆' : ''}
      </Text>
      <Text style={styles.cardDetail}>
        Date: {item.Date ? new Date(item.Date).toLocaleDateString() : 'N/A'}
        {item.IsChampionship ? ' | Championship' : ''}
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
        <Text style={styles.subHeader}>{editingId ? 'Edit Tournament' : 'Add Tournament'}</Text>
        <View style={styles.formCard}>
          <Text style={styles.label}>Tournament Name *</Text>
          <TextInput
            style={styles.input}
            value={form.CompetitionName}
            onChangeText={(t) => setForm({ ...form, CompetitionName: t })}
            placeholder="e.g. State Championship 2026"
          />
          <Text style={styles.label}>Date (YYYY-MM-DD) *</Text>
          <TextInput
            style={styles.input}
            value={form.Date}
            onChangeText={(t) => setForm({ ...form, Date: t })}
            placeholder="2026-07-15"
          />
          <TouchableOpacity
            style={[styles.chip, form.IsChampionship && styles.chipSelected, { alignSelf: 'flex-start', marginBottom: 12 }]}
            onPress={() => setForm({ ...form, IsChampionship: !form.IsChampionship })}
          >
            <Text style={[styles.chipText, form.IsChampionship && styles.chipTextSelected]}>
              {form.IsChampionship ? '✓ Championship' : 'Mark as Championship'}
            </Text>
          </TouchableOpacity>
          {error ? <Text style={[styles.deleteBtnText, { marginBottom: 10 }]}>{error}</Text> : null}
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
        <Text style={styles.primaryBtnText}>+ Add Tournament</Text>
      </TouchableOpacity>
      <FlatList
        data={items}
        keyExtractor={(item) => item.CompetitionID.toString()}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.emptyText}>No tournaments yet.</Text>}
      />
    </>
  );
}
