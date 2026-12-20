import React, { useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

type CandidateStatus = '待核对' | '已加入今天';

type Candidate = {
  id: string;
  name: string;
  source: string;
  note: string;
  status: CandidateStatus;
};

export type ImportScreenProps = {
  onBack?: () => void;
  onAddCandidate?: (candidate: Candidate) => void;
};

const samples: Candidate[] = [
  { id: 'candidate-kiyomizu', name: '清水寺', source: '飞书攻略 · 京都东山', note: '门票预约待确认，拥挤时先逛二年坂。', status: '待核对' },
  { id: 'candidate-gion', name: '祇园午餐候选', source: '聊天记录 · 12 月 19 日', note: '两家候选店，现场看排队情况决定。', status: '待核对' },
  { id: 'candidate-nishiki', name: '锦市场', source: '小红书收藏 · 雨天备选', note: '如果户外安排受天气影响，可以切换到室内。', status: '待核对' },
];

export default function ImportScreen({ onBack, onAddCandidate }: ImportScreenProps) {
  const [sourceText, setSourceText] = useState('');
  const [candidates, setCandidates] = useState(samples);
  const [parsed, setParsed] = useState(false);
  const readyCount = useMemo(() => candidates.filter((candidate) => candidate.status === '待核对').length, [candidates]);

  const parseText = () => {
    setParsed(true);
    if (sourceText.trim() && candidates.length === samples.length) {
      setCandidates((current) => [{ id: 'candidate-pasted', name: '新导入地点', source: '刚刚粘贴的攻略', note: sourceText.trim().slice(0, 80), status: '待核对' }, ...current]);
    }
  };

  const addCandidate = (candidate: Candidate) => {
    setCandidates((current) => current.map((item) => item.id === candidate.id ? { ...item, status: '已加入今天' } : item));
    onAddCandidate?.({ ...candidate, status: '已加入今天' });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="返回旅行总览" style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable>
          <View><Text style={styles.eyebrow}>COLLECT · VERIFY · PLAN</Text><Text style={styles.title}>整理攻略</Text></View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroKicker}>把散落的信息变成候选地点</Text>
          <Text style={styles.heroTitle}>先收进来，再一起决定怎么走</Text>
          <Text style={styles.heroBody}>支持粘贴飞书、小红书、聊天记录或你自己的笔记。第一步只做整理，不会自动替你改变路线。</Text>
        </View>

        <View style={styles.inputCard}>
          <View style={styles.inputHeader}><Text style={styles.sectionTitle}>粘贴一段攻略</Text><Text style={styles.inputHint}>来源会一起保存</Text></View>
          <TextInput
            value={sourceText}
            onChangeText={setSourceText}
            placeholder="例如：清水寺预约待确认，下午可以去祇园吃饭……"
            placeholderTextColor="#A4A7A5"
            multiline
            textAlignVertical="top"
            style={styles.textInput}
          />
          <Pressable onPress={parseText} accessibilityRole="button" accessibilityLabel="解析这段攻略" style={styles.parseButton}><Text style={styles.parseButtonText}>{parsed ? '已更新候选地点' : '解析成候选地点'} →</Text></Pressable>
        </View>

        <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>待核对地点</Text><Text style={styles.sectionMeta}>{readyCount} 个还没加入计划</Text></View>
        {candidates.map((candidate) => {
          const added = candidate.status === '已加入今天';
          return (
            <View key={candidate.id} style={styles.candidateCard}>
              <View style={styles.candidateTop}><Text style={styles.candidateStatus}>{candidate.status}</Text><Text style={styles.candidateSource}>{candidate.source}</Text></View>
              <Text style={styles.candidateName}>{candidate.name}</Text>
              <Text style={styles.candidateNote}>{candidate.note}</Text>
              <View style={styles.candidateFooter}><Text style={styles.candidateActionHint}>{added ? '已经出现在今天的候选路线里' : '确认地点后再加入路线'}</Text><Pressable onPress={() => addCandidate(candidate)} disabled={added} accessibilityRole="button" accessibilityLabel={added ? `${candidate.name}已加入今天` : `把${candidate.name}加入今天`} style={[styles.addButton, added && styles.addButtonDone]}><Text style={[styles.addButtonText, added && styles.addButtonTextDone]}>{added ? '已加入今天' : '加入今天 +'}</Text></Pressable></View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F7F2' },
  content: { padding: 20, paddingBottom: 40, maxWidth: 760, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 22 },
  backButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  backText: { color: '#19202A', fontSize: 32, lineHeight: 32 },
  eyebrow: { color: '#C94132', fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  title: { color: '#19202A', fontSize: 30, fontWeight: '800', marginTop: 3 },
  hero: { backgroundColor: '#19202A', borderRadius: 20, padding: 18, marginBottom: 14 },
  heroKicker: { color: '#D7A19A', fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  heroTitle: { color: '#FFFFFF', fontSize: 22, lineHeight: 29, fontWeight: '800', marginTop: 6 },
  heroBody: { color: '#D7DDE2', fontSize: 14, lineHeight: 21, marginTop: 8 },
  inputCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#E7E5DE', marginBottom: 22 },
  inputHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  sectionTitle: { color: '#19202A', fontSize: 18, fontWeight: '800' },
  inputHint: { color: '#8A8D8A', fontSize: 12 },
  textInput: { minHeight: 110, backgroundColor: '#F8F7F2', borderRadius: 12, padding: 12, color: '#19202A', fontSize: 14, lineHeight: 21 },
  parseButton: { backgroundColor: '#C94132', borderRadius: 18, paddingVertical: 11, alignItems: 'center', marginTop: 12 },
  parseButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 },
  sectionMeta: { color: '#8A8D8A', fontSize: 12 },
  candidateCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#E7E5DE', marginBottom: 12 },
  candidateTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  candidateStatus: { color: '#AF7414', fontSize: 11, fontWeight: '800' },
  candidateSource: { color: '#8A8D8A', fontSize: 11, flex: 1, textAlign: 'right' },
  candidateName: { color: '#19202A', fontSize: 19, fontWeight: '800', marginTop: 7 },
  candidateNote: { color: '#5C636B', fontSize: 14, lineHeight: 21, marginTop: 8 },
  candidateFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 15 },
  candidateActionHint: { color: '#8A8D8A', fontSize: 12, flex: 1 },
  addButton: { backgroundColor: '#19202A', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 },
  addButtonDone: { backgroundColor: '#E5F0E6' },
  addButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  addButtonTextDone: { color: '#2F7E3F' },
});
