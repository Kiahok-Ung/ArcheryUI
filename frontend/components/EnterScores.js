import React, { useState, useEffect } from 'react';
import {
  Text, View, TextInput, TouchableOpacity, ActivityIndicator, ScrollView,
} from 'react-native';
import styles from './StakeholderStyles';
import Selector from './Selector';
import { EQUIPMENT_OPTIONS } from './constants';

// Use case 11: Enter detailed and accurate scores.
// Recorder records a finalised total straight into matchrecord.
// Equipment is required by the schema CHECK constraint.
export default function EnterScores({ apiBaseUrl }) {
  const [archers, setArchers] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const emptyForm = {
    ArcherID: null, RoundID: null, CompetitionID: null,
    Date: '', Equipment: 'Recurve', TotalScore: '',
  };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    (async () => {
      try {
        const [a, r, c] = await Promise.all([
          fetch(`${apiBaseUrl}/api/archers`).then((x) => x.json()),
          fetch(`${apiBaseUrl}/api/rounds`).then((x) => x.json()),
          fetch(`${apiBaseUrl}/api/competitions`).then((x) => x.json()),
        ]);
        setArchers(Array.isArray(a) ? a : []);
        setRounds(Array.isArray(r) ? r : []);
        setCompetitions(Array.isArray(c) ? c : []);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  const save = async () => {
    setMessage(null);
    if (!form.ArcherID) { setMessage('Please select an archer.'); return; }
    if (!form.Equipment) { setMessage('Please select equipment.'); return; }
    try {
      setSaving(true);
      const res = await fetch(`${apiBaseUrl}/api/matches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          TotalScore: form.TotalScore === '' ? 0 : Number(form.TotalScore),
          Date: form.Date || null,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      setMessage('Score recorded successfully.');
      setForm(emptyForm);
    } catch (e) {
      console.error(e);
      setMessage('Failed to record score.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />;

  return (
    <ScrollView>
      <Text style={styles.subHeader}>Enter Score</Text>
      <View style={styles.formCard}>
        <Selector
          label="Archer *"
          options={archers.map((a) => ({ value: a.ArcherID, label: a.ArcherName }))}
          selectedValue={form.ArcherID}
          onChange={(v) => setForm({ ...form, ArcherID: v })}
        />
        <Selector
          label="Round"
          options={rounds.map((r) => ({ value: r.RoundID, label: r.RoundName }))}
          selectedValue={form.RoundID}
          onChange={(v) => setForm({ ...form, RoundID: v })}
        />
        <Selector
          label="Tournament"
          options={competitions.map((c) => ({ value: c.CompetitionID, label: c.CompetitionName }))}
          selectedValue={form.CompetitionID}
          onChange={(v) => setForm({ ...form, CompetitionID: v })}
        />
        <Selector
          label="Equipment *"
          options={EQUIPMENT_OPTIONS.map((e) => ({ value: e, label: e }))}
          selectedValue={form.Equipment}
          onChange={(v) => setForm({ ...form, Equipment: v })}
        />
        <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
        <TextInput
          style={styles.input}
          value={form.Date}
          onChangeText={(t) => setForm({ ...form, Date: t })}
          placeholder="2026-06-02"
        />
        <Text style={styles.label}>Total Score</Text>
        <TextInput
          style={styles.input}
          value={String(form.TotalScore)}
          onChangeText={(t) => setForm({ ...form, TotalScore: t.replace(/[^0-9]/g, '') })}
          keyboardType="numeric"
          placeholder="0"
        />
        {message ? <Text style={[styles.cardDetail, { marginBottom: 10 }]}>{message}</Text> : null}
        <TouchableOpacity
          style={[styles.primaryBtn, saving && { opacity: 0.6 }]}
          onPress={save}
          disabled={saving}
        >
          <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Record Score'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
