import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView,
  TextInput, Dimensions, KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useProfile } from '../context/ProfileContext';
import { useMetrics } from '../context/MetricsContext';
import { usePoints } from '../context/PointsContext';
import { useMath } from '../context/MathContext';
import { useCounting } from '../context/CountingContext';
import { loadSessions, loadAllLetterProgress } from '../utils/metrics';
import { loadParentPin, saveParentPin } from '../utils/storage';
import { Session, LetterProgress, MathFactProgress, CountingProgress } from '../types/metrics';
import { LANGUAGES, Language } from '../data/languages';
import { RootStackParamList } from '../types/navigation';
import { fmtTime, fmtDate, isoWeekKey } from '../utils/format';
import { useSwipe } from '../utils/useSwipe';

const LANG_ORDER: Language[] = ['en', 'es', 'fr'];
const { width: SW } = Dimensions.get('window');

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ParentDashboard'>;
};

// ---------- PIN Gate ----------

function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [storedPin, setStoredPin] = useState<string | null | undefined>(undefined);
  const [input, setInput]   = useState('');
  const [confirm, setConfirm] = useState('');
  const [step, setStep]     = useState<'check' | 'create' | 'verify'>('check');
  const [error, setError]   = useState('');

  useEffect(() => {
    loadParentPin().then(pin => {
      setStoredPin(pin);
      setStep(pin ? 'verify' : 'create');
    });
  }, []);

  if (storedPin === undefined) return null;

  const handleCreate = async () => {
    if (input.length !== 4) { setError('Enter exactly 4 digits.'); return; }
    if (input !== confirm)  { setError('PINs do not match.'); return; }
    await saveParentPin(input);
    onUnlock();
  };

  const handleVerify = () => {
    if (input === storedPin) { onUnlock(); }
    else { setError('Incorrect PIN.'); setInput(''); }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={pin.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={pin.title}>{step === 'create' ? 'Create Parent PIN' : 'Parent Area'}</Text>
        <Text style={pin.subtitle}>
          {step === 'create'
            ? 'Set a 4-digit PIN so only adults can access this area.'
            : 'Enter your 4-digit PIN to continue.'}
        </Text>

        {step === 'create' ? (
          <>
            <TextInput
              style={pin.input}
              value={input}
              onChangeText={t => { setInput(t.replace(/\D/g, '').slice(0, 4)); setError(''); }}
              placeholder="New PIN"
              placeholderTextColor="#3A3A70"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
            />
            <TextInput
              style={pin.input}
              value={confirm}
              onChangeText={t => { setConfirm(t.replace(/\D/g, '').slice(0, 4)); setError(''); }}
              placeholder="Confirm PIN"
              placeholderTextColor="#3A3A70"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
            />
            {!!error && <Text style={pin.error}>{error}</Text>}
            <TouchableOpacity style={pin.btn} onPress={handleCreate}>
              <Text style={pin.btnText}>Set PIN</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TextInput
              style={pin.input}
              value={input}
              onChangeText={t => { setInput(t.replace(/\D/g, '').slice(0, 4)); setError(''); }}
              placeholder="Enter PIN"
              placeholderTextColor="#3A3A70"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              autoFocus
            />
            {!!error && <Text style={pin.error}>{error}</Text>}
            <TouchableOpacity style={pin.btn} onPress={handleVerify}>
              <Text style={pin.btnText}>Unlock</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------- Helpers ----------

// ---------- Sub-screens ----------

function OverviewTab({
  sessions, progress, lang,
}: { sessions: Session[]; progress: LetterProgress[]; lang: Language }) {
  const { points } = usePoints();
  const langConfig = LANGUAGES[lang];
  const total = langConfig.letterOrder.length;

  const now = Date.now();
  const ms7  = 7 * 86400000;
  const ms30 = 30 * 86400000;
  const time7  = sessions.filter(s => now - new Date(s.sessionDate).getTime() < ms7)
    .reduce((a, s) => a + s.sessionDuration, 0);
  const time30 = sessions.reduce((a, s) => a + s.sessionDuration, 0);
  const attempted = progress.filter(p => p.traceCount > 0 || p.recognitionAttempts > 0).length;
  const mastered  = progress.filter(p => p.confidenceScore >= 0.8).length;
  const lastDate  = sessions.length
    ? sessions.reduce((a, s) => a > s.sessionDate ? a : s.sessionDate, '')
    : null;

  return (
    <ScrollView contentContainerStyle={tab.scroll}>
      <StatCard label="Letters Attempted" value={`${attempted} / ${total}`} color="#4ECDC4" />
      <StatCard label="Letters Mastered"  value={`${mastered} / ${total}`}  color="#51CF66" />
      <StatCard label="Points"            value={String(points)}             color="#FFD700" />
      <StatCard label="Time (last 7 days)"  value={fmtTime(time7)}  color="#74C0FC" />
      <StatCard label="Time (last 30 days)" value={fmtTime(time30)} color="#9B59B6" />
      {lastDate && <StatCard label="Last Session" value={fmtDate(lastDate)} color="#FF8E53" />}
    </ScrollView>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[tab.card, { borderLeftColor: color }]}>
      <Text style={tab.cardLabel}>{label}</Text>
      <Text style={[tab.cardValue, { color }]}>{value}</Text>
    </View>
  );
}

function MasteryTab({
  progress, lang, onLangChange,
}: { progress: LetterProgress[]; lang: Language; onLangChange: (l: Language) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const langConfig = LANGUAGES[lang];
  const progressMap = Object.fromEntries(progress.map(p => [p.letter, p]));

  const colorFor = (letter: string): string => {
    const p = progressMap[letter];
    if (!p || (p.traceCount === 0 && p.recognitionAttempts === 0)) return '#2A2A4A';
    if (p.recognitionAttempts === 0) return '#1A3A5A';
    if (p.confidenceScore >= 0.8) return '#2A7A4A';
    if (p.confidenceScore >= 0.6) return '#7A6A20';
    return '#6A3A20';
  };

  const labelFor = (letter: string): string => {
    const p = progressMap[letter];
    if (!p || (p.traceCount === 0 && p.recognitionAttempts === 0)) return 'Not attempted';
    if (p.recognitionAttempts === 0) return 'Traced — not quiz tested yet';
    if (p.confidenceScore >= 0.8) return 'Mastered';
    if (p.confidenceScore >= 0.6) return 'Getting there';
    return 'Needs practice';
  };

  const sel = selected ? progressMap[selected] : null;

  return (
    <View style={{ flex: 1 }}>
      {/* Language selector */}
      <View style={tab.langRow}>
        {LANG_ORDER.map(code => (
          <TouchableOpacity
            key={code}
            style={[tab.langBtn, lang === code && tab.langBtnActive]}
            onPress={() => { onLangChange(code); setSelected(null); }}
          >
            <Text style={tab.langFlag}>{LANGUAGES[code].flag}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={tab.masteryGrid}>
        {langConfig.letterOrder.map(letter => (
          <TouchableOpacity
            key={letter}
            style={[tab.cell, { backgroundColor: colorFor(letter) }]}
            onPress={() => setSelected(selected === letter ? null : letter)}
          >
            <Text style={tab.cellLetter}>{letter}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Detail panel */}
      {selected && (
        <View style={tab.detail}>
          <Text style={tab.detailTitle}>{selected} — {labelFor(selected)}</Text>
          {sel ? (
            <Text style={tab.detailBody}>
              Traced: {sel.traceCount}×   Recognition: {sel.recognitionCorrect}/{sel.recognitionAttempts}   Confidence: {Math.round((sel.confidenceScore ?? 0) * 100)}%
            </Text>
          ) : (
            <Text style={tab.detailBody}>Not attempted yet.</Text>
          )}
        </View>
      )}

      {/* Legend */}
      <View style={tab.legend}>
        {[
          { color: '#2A7A4A', label: 'Mastered (≥80%)' },
          { color: '#7A6A20', label: 'Getting there (≥60%)' },
          { color: '#6A3A20', label: 'Needs practice' },
          { color: '#1A3A5A', label: 'Traced — not quiz tested' },
          { color: '#2A2A4A', label: 'Not attempted' },
        ].map(({ color, label }) => (
          <View key={label} style={tab.legendRow}>
            <View style={[tab.dot, { backgroundColor: color }]} />
            <Text style={tab.legendLabel}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ProgressTab({ sessions }: { sessions: Session[] }) {
  // Sessions per week (last 4 weeks)
  const weekMap: Record<string, number> = {};
  sessions.forEach(s => {
    const wk = isoWeekKey(s.sessionDate);
    weekMap[wk] = (weekMap[wk] ?? 0) + 1;
  });
  const weeks = Object.entries(weekMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-4);
  const maxSessions = Math.max(1, ...weeks.map(([, v]) => v));

  // Days active in last 30 days
  const uniqueDays = new Set(sessions.map(s => s.sessionDate)).size;

  // Language breakdown
  const langMap: Record<string, number> = {};
  sessions.forEach(s => { langMap[s.languageUsed] = (langMap[s.languageUsed] ?? 0) + s.sessionDuration; });
  const totalLangTime = Object.values(langMap).reduce((a, b) => a + b, 0) || 1;

  return (
    <ScrollView contentContainerStyle={tab.scroll}>
      <Text style={tab.sectionTitle}>Sessions per Week</Text>
      <View style={tab.barChart}>
        {weeks.length === 0 ? (
          <Text style={tab.emptyText}>No session data yet.</Text>
        ) : (
          weeks.map(([wk, count]) => (
            <View key={wk} style={tab.barCol}>
              <View style={tab.barTrack}>
                <View style={[tab.bar, { height: `${Math.round((count / maxSessions) * 100)}%` }]} />
              </View>
              <Text style={tab.barLabel}>{count}</Text>
              <Text style={tab.barWeek}>{wk.split('-W')[1]}</Text>
            </View>
          ))
        )}
      </View>

      <Text style={tab.sectionTitle}>Activity (last 30 days)</Text>
      <View style={tab.card}>
        <Text style={[tab.cardValue, { color: '#51CF66' }]}>{uniqueDays}</Text>
        <Text style={tab.cardLabel}>days active out of 30</Text>
      </View>

      <Text style={tab.sectionTitle}>Language Time</Text>
      {Object.entries(langMap).map(([code, secs]) => (
        <View key={code} style={tab.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={tab.langFlag}>{LANGUAGES[code as Language]?.flag ?? code}</Text>
            <Text style={tab.cardLabel}>{LANGUAGES[code as Language]?.name ?? code}</Text>
            <Text style={[tab.cardValue, { color: '#74C0FC', marginLeft: 'auto' }]}>
              {fmtTime(secs)}
            </Text>
          </View>
          <View style={tab.langBar}>
            <View style={[tab.langBarFill, { width: `${Math.round((secs / totalLangTime) * 100)}%` }]} />
          </View>
        </View>
      ))}
      {Object.keys(langMap).length === 0 && (
        <Text style={tab.emptyText}>No session data yet.</Text>
      )}
    </ScrollView>
  );
}

function GapsTab({
  progress, profileName, lang,
}: { progress: LetterProgress[]; profileName: string; lang: Language }) {
  const attempted = progress.filter(p => p.recognitionAttempts > 0);
  const sorted    = [...attempted].sort((a, b) => b.confidenceScore - a.confidenceScore);
  const top5    = sorted.slice(0, 5);
  const bottom5 = [...sorted].reverse().slice(0, 5);
  const mastered = progress.filter(p => p.confidenceScore >= 0.8);
  const total    = LANGUAGES[lang].letterOrder.length;

  const struggles = bottom5
    .filter(p => p.confidenceScore < 0.6)
    .map(p => p.letter)
    .join(', ');
  const summary = mastered.length > 0
    ? `${profileName} has practiced ${mastered.length} of ${total} ${LANGUAGES[lang].name} letters.` +
      (struggles ? ` Struggles most with ${struggles}.` : ' Strong across the board!')
    : `${profileName} hasn't tried recognition games yet. Start playing to see strengths and gaps!`;

  return (
    <ScrollView contentContainerStyle={tab.scroll}>
      <View style={[tab.summaryBox]}>
        <Text style={tab.summaryText}>{summary}</Text>
      </View>

      {top5.length > 0 && (
        <>
          <Text style={tab.sectionTitle}>Strengths (top 5)</Text>
          {top5.map(p => <LetterBar key={p.letter} p={p} color="#51CF66" />)}
        </>
      )}

      {bottom5.length > 0 && (
        <>
          <Text style={tab.sectionTitle}>Needs Work (bottom 5)</Text>
          {bottom5.map(p => <LetterBar key={p.letter} p={p} color="#FF8E53" />)}
        </>
      )}

      {attempted.length === 0 && (
        <Text style={tab.emptyText}>Play some recognition rounds to see gap analysis.</Text>
      )}
    </ScrollView>
  );
}

function LetterBar({ p, color }: { p: LetterProgress; color: string }) {
  const pct = Math.round(p.confidenceScore * 100);
  return (
    <View style={tab.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <Text style={[tab.bigLetter, { color }]}>{p.letter}</Text>
        <View style={{ flex: 1 }}>
          <Text style={tab.cardLabel}>{pct}% confidence</Text>
          <Text style={tab.cardSub}>{p.recognitionCorrect}/{p.recognitionAttempts} recognition correct</Text>
        </View>
      </View>
      <View style={tab.confTrack}>
        <View style={[tab.confFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

// ---------- Math Tab ----------

function MathTab({
  facts, counting,
}: { facts: Record<string, MathFactProgress>; counting: Record<number, CountingProgress> }) {
  const countingEntries = Object.values(counting).sort((a, b) => a.number - b.number);
  const countingAttempts = countingEntries.reduce((s, c) => s + c.attempts, 0);
  const countingCorrect  = countingEntries.reduce((s, c) => s + c.correct, 0);
  const countingAcc      = countingAttempts > 0 ? Math.round((countingCorrect / countingAttempts) * 100) : null;
  const hardNumbers      = countingEntries
    .filter(c => c.attempts >= 2)
    .sort((a, b) => a.confidenceScore - b.confidenceScore)
    .slice(0, 5);

  const allFacts = Object.values(facts);
  const totalAttempts = allFacts.reduce((s, f) => s + f.attempts, 0);
  const totalCorrect  = allFacts.reduce((s, f) => s + f.correct, 0);
  const overallAcc    = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

  const tableStats = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1;
    let att = 0, cor = 0;
    for (let b = 1; b <= 12; b++) {
      const f = facts[`${n}x${b}`];
      if (f) { att += f.attempts; cor += f.correct; }
    }
    return { n, attempts: att, correct: cor, acc: att > 0 ? Math.round((cor / att) * 100) : null };
  });

  const attempted = allFacts.filter(f => f.attempts > 0);
  const weakest   = [...attempted]
    .sort((a, b) => a.confidenceScore - b.confidenceScore)
    .slice(0, 5);

  return (
    <ScrollView contentContainerStyle={tab.scroll}>

      {/* ── Counting section ── */}
      <Text style={tab.sectionTitle}>COUNTING NUMBERS</Text>
      {countingAcc !== null ? (
        <StatCard label="Counting Accuracy" value={`${countingAcc}%`} color="#51CF66" />
      ) : (
        <View style={tab.summaryBox}>
          <Text style={tab.summaryText}>No counting rounds yet. Tap Count It! on the home screen!</Text>
        </View>
      )}
      {hardNumbers.length > 0 && (
        <>
          <Text style={tab.sectionTitle}>TRICKY NUMBERS</Text>
          {hardNumbers.map(c => {
            const pct = Math.round(c.confidenceScore * 100);
            return (
              <View key={c.number} style={[tab.card, { borderLeftColor: '#FF8E53' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                  <Text style={[tab.bigLetter, { color: '#FF8E53', fontSize: 28 }]}>{c.number}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={tab.cardLabel}>{pct}% confidence</Text>
                    <Text style={tab.cardSub}>{c.correct}/{c.attempts} correct</Text>
                  </View>
                </View>
                <View style={tab.confTrack}>
                  <View style={[tab.confFill, { width: `${pct}%`, backgroundColor: '#FF8E53' }]} />
                </View>
              </View>
            );
          })}
        </>
      )}

      {/* ── Multiplication section ── */}
      <Text style={[tab.sectionTitle, { marginTop: 8 }]}>MULTIPLICATION</Text>
      {overallAcc !== null ? (
        <StatCard label="Overall Accuracy" value={`${overallAcc}%`} color="#4ECDC4" />
      ) : (
        <View style={tab.summaryBox}>
          <Text style={tab.summaryText}>No multiplication rounds played yet. Tap Times Tables on the home screen to get started!</Text>
        </View>
      )}

      {totalAttempts > 0 && (
        <>
          <Text style={tab.sectionTitle}>ACCURACY BY TABLE</Text>
          {tableStats.map(({ n, attempts, correct, acc }) => (
            <View key={n} style={tab.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                <Text style={[tab.bigLetter, { color: '#A0A0FF', fontSize: 26 }]}>{n}×</Text>
                <View style={{ flex: 1 }}>
                  <Text style={tab.cardLabel}>
                    {acc !== null ? `${acc}% correct` : 'Not practiced'}
                  </Text>
                  {attempts > 0 && (
                    <Text style={tab.cardSub}>{correct}/{attempts} answered correctly</Text>
                  )}
                </View>
                {acc !== null && (
                  <Text style={[tab.cardValue, { fontSize: 20, color: acc >= 80 ? '#51CF66' : acc >= 60 ? '#FFD700' : '#FF8E53' }]}>
                    {acc}%
                  </Text>
                )}
              </View>
              {acc !== null && (
                <View style={tab.confTrack}>
                  <View style={[tab.confFill, {
                    width: `${acc}%`,
                    backgroundColor: acc >= 80 ? '#51CF66' : acc >= 60 ? '#FFD700' : '#FF8E53',
                  }]} />
                </View>
              )}
            </View>
          ))}

          {weakest.length > 0 && (
            <>
              <Text style={tab.sectionTitle}>HARDEST FACTS</Text>
              {weakest.map(f => (
                <View key={`${f.a}x${f.b}`} style={[tab.card, { borderLeftColor: '#FF8E53' }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Text style={[tab.bigLetter, { color: '#FF8E53', fontSize: 26 }]}>
                      {f.a}×{f.b}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={tab.cardLabel}>{Math.round(f.confidenceScore * 100)}% confidence</Text>
                      <Text style={tab.cardSub}>{f.correct}/{f.attempts} correct  (answer: {f.a * f.b})</Text>
                    </View>
                  </View>
                </View>
              ))}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

// ---------- Main Screen ----------

export function ParentDashboardScreen({ navigation }: Props) {
  const [unlocked, setUnlocked]     = useState(false);
  const [activeTab, setActiveTab]   = useState(0);
  const [activeLang, setActiveLang] = useState<Language>('en');
  const [sessions, setSessions]     = useState<Session[]>([]);
  const [progress, setProgress]     = useState<LetterProgress[]>([]);

  const { activeProfile }            = useProfile();
  const { letterProgress, loadProgressForLanguage } = useMetrics();
  const { factProgress: mathFacts }       = useMath();
  const { countingProgress }              = useCounting();

  const loadData = useCallback(async () => {
    if (!activeProfile) return;
    const [sess, allProg] = await Promise.all([
      loadSessions(activeProfile.id, 30),
      loadAllLetterProgress(activeProfile.id, activeLang),
    ]);
    setSessions(sess);
    setProgress(allProg);
    await loadProgressForLanguage(activeLang);
  }, [activeProfile, activeLang, loadProgressForLanguage]);

  useEffect(() => { if (unlocked) loadData(); }, [unlocked, loadData]);

  const handleLangChange = async (lang: Language) => {
    setActiveLang(lang);
    if (!activeProfile) return;
    const prog = await loadAllLetterProgress(activeProfile.id, lang);
    setProgress(prog);
  };

  const TABS = ['Overview', 'Mastery', 'Progress', 'Gaps', 'Math'];

  const tabSwipe = useSwipe({
    onSwipeLeft:  () => setActiveTab(t => Math.min(t + 1, TABS.length - 1)),
    onSwipeRight: () => setActiveTab(t => Math.max(t - 1, 0)),
  });

  if (!unlocked) {
    return (
      <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.gateHeader}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>
          </View>
          <PinGate onUnlock={() => setUnlocked(true)} />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
      <SafeAreaView style={styles.safe} {...tabSwipe}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            {activeProfile && (
              <Text style={styles.profileLine}>
                {activeProfile.avatar} {activeProfile.name}
              </Text>
            )}
            <Text style={styles.title}>Parent Dashboard</Text>
          </View>
          <View style={{ width: 56 }} />
        </View>

        {/* Tab bar */}
        <View style={styles.tabBar}>
          {TABS.map((t, i) => (
            <TouchableOpacity
              key={t}
              style={[styles.tab, activeTab === i && styles.tabActive]}
              onPress={() => setActiveTab(i)}
            >
              <Text style={[styles.tabText, activeTab === i && styles.tabTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.tabContent}>
          {activeTab === 0 && <OverviewTab sessions={sessions} progress={progress} lang={activeLang} />}
          {activeTab === 1 && (
            <MasteryTab
              progress={progress}
              lang={activeLang}
              onLangChange={handleLangChange}
            />
          )}
          {activeTab === 2 && <ProgressTab sessions={sessions} />}
          {activeTab === 3 && (
            <GapsTab
              progress={progress}
              profileName={activeProfile?.name ?? 'Child'}
              lang={activeLang}
            />
          )}
          {activeTab === 4 && <MathTab facts={mathFacts} counting={countingProgress} />}
        </View>

      </SafeAreaView>
    </LinearGradient>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  fill:    { flex: 1 },
  safe:    { flex: 1 },
  gateHeader: { paddingHorizontal: 20, paddingTop: 12 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  backBtn:     { padding: 8, width: 56 },
  backText:    { fontSize: 17, color: '#5050A0' },
  profileLine: { fontSize: 13, color: '#6060B0', fontWeight: '600' },
  title:       { fontSize: 20, fontFamily: 'FredokaOne', color: '#F0F0FF' },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#12122A',
    borderRadius: 14,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 11,
    alignItems: 'center',
  },
  tabActive:    { backgroundColor: '#2A2A5A' },
  tabText:      { fontSize: 11, color: '#505090', fontWeight: '600' },
  tabTextActive: { color: '#C0C0FF' },
  tabContent:   { flex: 1 },
});

const tab = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  card: {
    backgroundColor: '#16163A',
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#2A2A5A',
  },
  cardLabel: { fontSize: 12, color: '#5050A0', letterSpacing: 1, fontWeight: '600' },
  cardValue: { fontSize: 26, fontFamily: 'FredokaOne', marginTop: 2 },
  cardSub:   { fontSize: 12, color: '#404080', marginTop: 2 },
  sectionTitle: { fontSize: 12, color: '#5050A0', letterSpacing: 2, fontWeight: 'bold', marginTop: 8 },
  emptyText:    { fontSize: 15, color: '#3A3A70', textAlign: 'center', marginVertical: 20 },
  summaryBox: {
    backgroundColor: '#1A1A42',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2A2A6A',
  },
  summaryText: { fontSize: 16, color: '#B0B0E0', lineHeight: 24 },
  // Bar chart
  barChart: {
    flexDirection: 'row',
    gap: 12,
    height: 120,
    alignItems: 'flex-end',
    backgroundColor: '#12122A',
    borderRadius: 16,
    padding: 16,
  },
  barCol:   { flex: 1, alignItems: 'center', height: '100%' },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar:      { width: '100%', backgroundColor: '#5050FF', borderRadius: 4, minHeight: 4 },
  barLabel: { fontSize: 13, fontFamily: 'FredokaOne', color: '#A0A0FF', marginTop: 4 },
  barWeek:  { fontSize: 11, color: '#404070' },
  // Mastery grid
  langRow:  { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 10 },
  langBtn:  { padding: 10, borderRadius: 12, backgroundColor: '#16163A' },
  langBtnActive: { backgroundColor: '#2A2A5A' },
  langFlag: { fontSize: 22 },
  masteryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 8,
    paddingBottom: 8,
  },
  cell: {
    width: 48, height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellLetter: { fontSize: 20, fontFamily: 'FredokaOne', color: '#E0E0FF' },
  detail: {
    marginHorizontal: 16,
    backgroundColor: '#1A1A42',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  detailTitle: { fontSize: 15, fontFamily: 'FredokaOne', color: '#C0C0FF', marginBottom: 4 },
  detailBody:  { fontSize: 13, color: '#7070B0' },
  legend: { paddingHorizontal: 16, gap: 6, paddingBottom: 16, marginTop: 4 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  legendLabel: { fontSize: 12, color: '#5050A0' },
  // Language bar
  langBar:     { height: 4, backgroundColor: '#1A1A3A', borderRadius: 2, overflow: 'hidden', marginTop: 8 },
  langBarFill: { height: '100%', backgroundColor: '#74C0FC', borderRadius: 2 },
  // Confidence bar
  confTrack: { height: 8, backgroundColor: '#1A1A3A', borderRadius: 4, overflow: 'hidden' },
  confFill:  { height: '100%', borderRadius: 4 },
  bigLetter: { fontSize: 36, fontFamily: 'FredokaOne', width: 44 },
});

const pin = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  title:    { fontSize: 30, fontFamily: 'FredokaOne', color: '#F0F0FF' },
  subtitle: { fontSize: 15, color: '#6060A0', textAlign: 'center', lineHeight: 22 },
  input: {
    width: '100%',
    backgroundColor: '#16163A',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#2A2A5A',
    color: '#F0F0FF',
    fontSize: 22,
    fontFamily: 'FredokaOne',
    paddingHorizontal: 20,
    paddingVertical: 14,
    textAlign: 'center',
    letterSpacing: 12,
  },
  error: { fontSize: 14, color: '#FF6060' },
  btn: {
    width: '100%',
    backgroundColor: '#5050FF',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#5050FF',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  btnText: { fontSize: 18, fontFamily: 'FredokaOne', color: 'white' },
});
