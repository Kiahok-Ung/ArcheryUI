import React, { useState, useEffect } from 'react';
import {
  Text, View, FlatList, TextInput, TouchableOpacity, ActivityIndicator, ScrollView,
} from 'react-native';
import styles from './StakeholderStyles';
import Selector from './Selector';
import confirmAction from './confirm';
import { EQUIPMENT_OPTIONS, GENDER_OPTIONS } from './constants';

// Use case 8: Manage archer roster (create / edit / delete archers).
export default function ManageRoster({ apiBaseUrl }) {
  const [archers, setArchers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [loading, setLoading] = useState(true);

  const emptyForm = {
    ArcherName: '', DOB: '', Gender: null, Club: '', RGB: '',
    DefaultEquipment: 'Recurve', ClassID: null, RoundID: null,
  };
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState(null);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [a, c, r] = await Promise.all([
        fetch(`${apiBaseUrl}/api/archers`).then((x) => x.json()),
        fetch(`${apiBaseUrl}/api/classes`).then((x) => x.json()),
        fetch(`${apiBaseUrl}/api/rounds`).then((x) => x.json()),
      ]);
      setArchers(Array.isArray(a) ? a : []);
      setClasses(Array.isArray(c) ? c : []);
      setRounds(Array.isArray(r) ? r : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const toDateInput = (d) => (d ? String(d).slice(0, 10) : '');

  const openAdd = () => { setForm(emptyForm); setEditingId(null); setError(null); setShowForm(true); };
  const openEdit = (item) => {
    setForm({
      ArcherName: item.ArcherName || '',
      DOB: toDateInput(item.DOB),
      Gender: item.Gender ?? null,
      Club: item.Club || '',
      RGB: item.RGB || '',
      DefaultEquipment: item.DefaultEquipment || 'Recurve',
      ClassID: item.ClassID ?? null,
      RoundID: item.RoundID ?? null,
    });
    setEditingId(item.ArcherID);
    setError(null);
    setShowForm(true);
  };

  const save = async () => {
    if (!form.ArcherName.trim()) { setError('Name is required.'); return; }
    if (!form.ClassID) { setError('Class is required.'); return; }
    try {
      const url = editingId ? `${apiBaseUrl}/api/archers/${editingId}` : `${apiBaseUrl}/api/archers`;
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, DOB: form.DOB || null }),
      });
      if (!res.ok) throw new Error('Save failed');
      setShowForm(false);
      loadAll();
    } catch (e) {
      console.error(e);
      setError('Save failed. Check the values and try again.');
    }
  };

  const remove = (item) => {
    confirmAction('Delete archer', `Remove ${item.ArcherName}?`, async () => {
      try {
        await fetch(`${apiBaseUrl}/api/archers/${item.ArcherID}`, { method: 'DELETE' });
        loadAll();
      } catch (e) { console.error(e); }
    });
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{item.ArcherName}</Text>
      <Text style={styles.cardDetail}>
        Club: {item.Club || 'None'} | Class: {item.ClassName || 'Unknown'} | {item.Gender || '?'}
      </Text>
      <Text style={styles.cardDetail}>
        Equipment: {item.DefaultEquipment} | Default round: {item.RoundName || 'None'}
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
      <ScrollView>
        <Text style={styles.subHeader}>{editingId ? 'Edit Archer' : 'Add Archer'}</Text>
        <View style={styles.formCard}>
          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={styles.input}
            value={form.ArcherName}
            onChangeText={(t) => setForm({ ...form, ArcherName: t })}
            placeholder="Archer name"
          />
          <Text style={styles.label}>Date of Birth (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={form.DOB}
            onChangeText={(t) => setForm({ ...form, DOB: t })}
            placeholder="2005-09-22"
          />
          <Selector
            label="Gender"
            options={GENDER_OPTIONS.map((g) => ({ value: g, label: g === 'M' ? 'Male' : 'Female' }))}
            selectedValue={form.Gender}
            onChange={(v) => setForm({ ...form, Gender: v })}
          />
          <Text style={styles.label}>Club</Text>
          <TextInput
            style={styles.input}
            value={form.Club}
            onChangeText={(t) => setForm({ ...form, Club: t })}
            placeholder="Club"
          />
          <Text style={styles.label}>RGB / Grade</Text>
          <TextInput
            style={styles.input}
            value={form.RGB}
            onChangeText={(t) => setForm({ ...form, RGB: t })}
            placeholder="e.g. Red, Green, Blue"
          />
          <Selector
            label="Default Equipment *"
            options={EQUIPMENT_OPTIONS.map((e) => ({ value: e, label: e }))}
            selectedValue={form.DefaultEquipment}
            onChange={(v) => setForm({ ...form, DefaultEquipment: v })}
          />
          <Selector
            label="Class *"
            options={classes.map((c) => ({ value: c.ClassID, label: c.ClassName }))}
            selectedValue={form.ClassID}
            onChange={(v) => setForm({ ...form, ClassID: v })}
          />
          <Selector
            label="Default Round"
            options={rounds.map((r) => ({ value: r.RoundID, label: r.RoundName }))}
            selectedValue={form.RoundID}
            onChange={(v) => setForm({ ...form, RoundID: v })}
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
        <Text style={styles.primaryBtnText}>+ Add Archer</Text>
      </TouchableOpacity>
      <FlatList
        data={archers}
        keyExtractor={(item) => item.ArcherID.toString()}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.emptyText}>No archers yet.</Text>}
      />
    </>
  );
}
