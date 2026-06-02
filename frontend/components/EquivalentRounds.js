import React, { useState, useEffect } from 'react';
import {
  Text, View, FlatList, TextInput, TouchableOpacity, ActivityIndicator, ScrollView,
} from 'react-native';
import styles from './StakeholderStyles';
import Selector from './Selector';
import confirmAction from './confirm';
import { EQUIPMENT_OPTIONS } from './constants';

// Use case 13: Manage Equivalent Round history.
// round_equivalence maps a base round to an equivalent target round for a
// given class + division, valid from StartDate (optionally until EndDate).
export default function EquivalentRounds({ apiBaseUrl }) {
  const [entries, setEntries] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState(null);

  const emptyForm = {
    BaseRoundID: null, TargetRoundID: null, ClassID: null,
    Division: 'Recurve', StartDate: '', EndDate: '',
  };
  const [form, setForm] = useState(emptyForm);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [e, r, c] = await Promise.all([
        fetch(`${apiBaseUrl}/api/equivalent-rounds`).then((x) => x.json()),
        fetch(`${apiBaseUrl}/api/rounds`).then((x) => x.json()),
        fetch(`${apiBaseUrl}/api/classes`).then((x) => x.json()),
      ]);
      setEntries(Array.isArray(e) ? e : []);
      setRounds(Array.isArray(r) ? r : []);
      setClasses(Array.isArray(c) ? c : []);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };
  useEffect(() => { loadAll(); }, []);

  const openAdd = () => { setForm(emptyForm); setError(null); setShowForm(true); };

  const save = async () => {
    if (!form.BaseRoundID || !form.TargetRoundID || !form.ClassID || !form.StartDate.trim()) {
      setError('Base round, target round, class and start date are required.');
      return;
    }
    try {
      const res = await fetch(`${apiBaseUrl}/api/equivalent-rounds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, EndDate: form.EndDate || null }),
      });
      if (!res.ok) throw new Error('Save failed');
      setShowForm(false);
      loadAll();
    } catch (e) {
      console.error(e);
      setError('Save failed. Check the date format (YYYY-MM-DD).');
    }
  };

  const remove = (item) => {
    confirmAction('Delete entry', 'Remove this equivalent round mapping?', async () => {
      try {
        await fetch(`${apiBaseUrl}/api/equivalent-rounds/${item.EquivalenceID}`, { method: 'DELETE' });
        loadAll();
      } catch (e) { console.error(e); }
    });
  };

  const roundOptions = rounds.map((r) => ({ value: r.RoundID, label: r.RoundName }));

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {item.BaseRoundName || `Round #${item.BaseRoundID}`} → {item.TargetRoundName || `Round #${item.TargetRoundID}`}
      </Text>
      <Text style={styles.cardDetail}>
        Class: {item.ClassName || item.ClassID} | Division: {item.Division}
      </Text>
      <Text style={styles.cardDetail}>
        From: {item.StartDate ? new Date(item.StartDate).toLocaleDateString() : 'N/A'}
        {item.EndDate ? ` → ${new Date(item.EndDate).toLocaleDateString()}` : ' → ongoing'}
      </Text>
      <View style={styles.cardActions}>
        <TouchableOpacity style={[styles.smallBtn, styles.deleteBtn]} onPress={() => remove(item)}>
          <Text style={styles.deleteBtnText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) return <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />;

  if (showForm) {
    return (
      <ScrollView>
        <Text style={styles.subHeader}>Add Equivalent Round</Text>
        <View style={styles.formCard}>
          <Selector
            label="Base Round *"
            options={roundOptions}
            selectedValue={form.BaseRoundID}
            onChange={(v) => setForm({ ...form, BaseRoundID: v })}
          />
          <Selector
            label="Target (Equivalent) Round *"
            options={roundOptions}
            selectedValue={form.TargetRoundID}
            onChange={(v) => setForm({ ...form, TargetRoundID: v })}
          />
          <Selector
            label="Class *"
            options={classes.map((c) => ({ value: c.ClassID, label: c.ClassName }))}
            selectedValue={form.ClassID}
            onChange={(v) => setForm({ ...form, ClassID: v })}
          />
          <Selector
            label="Division *"
            options={EQUIPMENT_OPTIONS.map((e) => ({ value: e, label: e }))}
            selectedValue={form.Division}
            onChange={(v) => setForm({ ...form, Division: v })}
          />
          <Text style={styles.label}>Start Date (YYYY-MM-DD) *</Text>
          <TextInput
            style={styles.input}
            value={form.StartDate}
            onChangeText={(t) => setForm({ ...form, StartDate: t })}
            placeholder="2026-01-01"
          />
          <Text style={styles.label}>End Date (YYYY-MM-DD, optional)</Text>
          <TextInput
            style={styles.input}
            value={form.EndDate}
            onChangeText={(t) => setForm({ ...form, EndDate: t })}
            placeholder="leave blank for ongoing"
          />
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
      </ScrollView>
    );
  }

  return (
    <>
      <TouchableOpacity style={styles.primaryBtn} onPress={openAdd}>
        <Text style={styles.primaryBtnText}>+ Add Equivalent Round</Text>
      </TouchableOpacity>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.EquivalenceID.toString()}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.emptyText}>No equivalent round mappings yet.</Text>}
      />
    </>
  );
}
