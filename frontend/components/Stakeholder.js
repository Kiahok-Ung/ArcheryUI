import React, { useState } from 'react';
import { Text, View, FlatList, TouchableOpacity } from 'react-native';
import styles from './StakeholderStyles';
import ManageRoster from './ManageRoster';
import ManageRounds from './ManageRounds';
import ManageTournaments from './ManageTournaments';
import EnterScores from './EnterScores';
import ApproveScores from './ApproveScores';
import EquivalentRounds from './EquivalentRounds';

// Recorder / Stakeholder area. Shows a menu of management use cases and
// routes to the matching screen. `screen === null` = the menu.
const MENU = [
  { key: 'roster', title: 'Manage Archer Roster', desc: 'Add, edit or remove archers' },
  { key: 'rounds', title: 'Manage Round Definitions', desc: 'Define shooting rounds' },
  { key: 'tournaments', title: 'Manage Tournaments', desc: 'Create and edit competitions' },
  { key: 'enter', title: 'Enter Scores', desc: 'Record detailed, finalised scores' },
  { key: 'approve', title: 'Approve Scores', desc: 'Review the provisional staging area' },
  { key: 'equivalent', title: 'Equivalent Round History', desc: 'Manage equivalent round entries' },
];

export default function Stakeholder({ apiBaseUrl }) {
  const [screen, setScreen] = useState(null);

  const renderScreen = () => {
    switch (screen) {
      case 'roster': return <ManageRoster apiBaseUrl={apiBaseUrl} />;
      case 'rounds': return <ManageRounds apiBaseUrl={apiBaseUrl} />;
      case 'tournaments': return <ManageTournaments apiBaseUrl={apiBaseUrl} />;
      case 'enter': return <EnterScores apiBaseUrl={apiBaseUrl} />;
      case 'approve': return <ApproveScores apiBaseUrl={apiBaseUrl} />;
      case 'equivalent': return <EquivalentRounds apiBaseUrl={apiBaseUrl} />;
      default: return null;
    }
  };

  if (screen) {
    const current = MENU.find((m) => m.key === screen);
    return (
      <>
        <TouchableOpacity style={styles.backButton} onPress={() => setScreen(null)}>
          <Text style={styles.backButtonText}>← Back to Menu</Text>
        </TouchableOpacity>
        <Text style={styles.header}>{current?.title}</Text>
        {renderScreen()}
      </>
    );
  }

  return (
    <>
      <Text style={styles.header}>Recorder Tools</Text>
      <FlatList
        data={MENU}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.menuCard} onPress={() => setScreen(item.key)}>
            <Text style={styles.menuTitle}>{item.title}</Text>
            <Text style={styles.menuDesc}>{item.desc}</Text>
          </TouchableOpacity>
        )}
      />
    </>
  );
}
