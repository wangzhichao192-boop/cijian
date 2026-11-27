import importlib.util,json,tempfile,unittest
from pathlib import Path
base=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('importer',base/'scripts/import-reviews.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class ImportTests(unittest.TestCase):
 def test_current_summary_keeps_quiz_and_mastery_visible_without_changing_history(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);(root/'网站').mkdir()
   pref=root/'网站/网站复习偏好.json';op={'wordId':'V0011','saved':True,'changedAt':'2026-11-05T05:28:41.766Z'};pref.write_text(json.dumps({'masteredOps':[op]}))
   text='### un achat · V0011\n\n- 复习：第0次（可核实）；阅读0轮；回忆0轮。上次复习 未记录。\n'
   e={'id':'quiz','wordId':'V0011','at':'2026-11-05T05:28:40.562Z','type':'contextual-meaning-choice','correct':True}
   result=module.refresh_summary(root,text,[e]);self.assertIn('2026-11-05 13:28:40',result);self.assertIn('网站复习：1次真实作答',result);self.assertIn('已学会：是',result);self.assertIn('历史阅读／对话复习（不含网站选择题）：第0次',result)
   self.assertEqual(module.refresh_summary(root,result,[e]),result)
   pref.write_text(json.dumps({'masteredOps':[{**op,'saved':False}]}));changed=module.refresh_summary(root,result,[e]);self.assertNotIn('已学会：是',changed);self.assertIn('已学会：未标记',changed);self.assertIn('网站复习：1次真实作答',changed)
 def test_empty_import_refreshes_complete_mastery_snapshot_including_removal(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);vp=root/'单词库.md';vp.write_text('### achat · V0011\n- 复习：第0次。\n');(root/'学习记录.md').write_text('# 学习\n')
   op={'wordId':'V0011','saved':True,'changedAt':'2026-11-05T05:28:41Z'}
   self.assertEqual(module.run(root,{'version':1,'events':[],'masteredOps':[op]},[])['added'],0);self.assertIn('已学会：是',vp.read_text())
   module.run(root,{'version':1,'events':[],'masteredOps':[{**op,'saved':False}]},[]);self.assertNotIn('已学会：是',vp.read_text());self.assertIn('已学会：未标记',vp.read_text());self.assertFalse((root/'网站/网站作答导入索引.json').exists())
 def test_reference_is_promoted_only_after_valid_actual_feedback(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);vp=root/'单词库.md';vp.write_text('### ancien · V0001\n- 原有记录。\n');(root/'学习记录.md').write_text('# 学习\n\n| 编号 | 日期 |\n|---|---|\n| H001 | 未知 |\n\n历史。\n')
   dest=root/'网站/french-revision/scripts';dest.mkdir(parents=True)
   refs=json.loads((base/'scripts/book-reference-source.json').read_text());(dest/'book-reference-source.json').write_text(json.dumps(refs))
   ref=refs[0];c={'id':ref['id']+'-reference-01','wordId':ref['id'],'answer':ref['card']['answer'],'example':ref['example'],'distractors':ref['card']['distractors']}
   before=vp.read_text();self.assertEqual(module.run(root,{'version':1,'events':[]},[c])['added'],0);self.assertEqual(vp.read_text(),before)
   e={'id':'ref:0','sessionId':'ref','wordId':ref['id'],'senseId':c['id'],'articleId':'b01-c01','at':'2026-11-05T01:00:00Z','type':'reading-plan','action':'assign','context':'Un chat.','meaning':'猫'}
   with self.assertRaises(ValueError):module.run(root,{'version':1,'events':[e]},[c])
   self.assertEqual(vp.read_text(),before)
   e={k:v for k,v in e.items() if k not in ['action','articleId']};e['type']='self-reported-forgot'
   self.assertEqual(module.run(root,{'version':1,'events':[e]},[c])['added'],1)
   text=vp.read_text();self.assertIn('### un chat · '+ref['id'],text);self.assertNotIn(refs[1]['id'],text);self.assertIn('下次复习：2026-11-06',text);self.assertNotIn('网站词义识别：1次',text)
   self.assertEqual(module.run(root,{'version':1,'events':[e]},[c])['added'],0);self.assertEqual(vp.read_text(),text)
 def test_report_does_not_increment_quiz_or_reading_counts(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);(root/'单词库.md').write_text('### mot · V0001\n\n- 阅读0轮；主动回忆0轮。\n');(root/'学习记录.md').write_text('# 学习\n\n| 编号 | 日期 |\n|---|---|\n| H001 | 未知 |\n\n历史。\n')
   event={'id':'report:0','sessionId':'feedback:0','wordId':'V0001','at':'2026-10-16T02:00:00Z','type':'self-reported-forgot','context':'Un mot.','meaning':'词语'}
   self.assertEqual(module.run(root,{'version':1,'events':[event]},[])['added'],1)
   text=(root/'单词库.md').read_text();self.assertIn('阅读0轮；主动回忆0轮',text);self.assertIn('网站本人报告没记住',text);self.assertNotIn('网站词义识别：1次',text)
   self.assertIn('0 次真实作答；1 次本人报告没记住',(root/'学习记录.md').read_text())
   self.assertEqual(module.run(root,{'version':1,'events':[event]},[])['added'],0)
 def test_standalone_type_is_kept_and_not_promoted_to_sentence_or_recall(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);(root/'单词库.md').write_text('### mot · V0001\n\n- 原有记录不变。\n');(root/'学习记录.md').write_text('# 学习\n\n| 编号 | 日期 |\n|---|---|\n| H001 | 未知 |\n\n历史。\n')
   c={'id':'V0001-meaning-01','wordId':'V0001','kind':'word','answer':'词语','example':'mot','distractors':['道路','气候','数量']}
   event={'id':'word:0','sessionId':'word','cardId':c['id'],'wordId':c['wordId'],'choice':'词语','correct':True,'at':'2026-10-16T02:00:00Z','type':'word-meaning-choice'}
   self.assertEqual(module.run(root,{'version':1,'events':[event]},[c])['added'],1)
   ledger=json.loads((root/'网站/网站作答导入索引.json').read_text());self.assertEqual(ledger['events'][0]['type'],'word-meaning-choice')
   self.assertIn('词义选择',(root/'学习记录.md').read_text())
   with self.assertRaises(ValueError):module.run(root,{'version':1,'events':[{**event,'id':'wrong:0','type':'contextual-meaning-choice'}]},[c])
 def test_reading_and_plan_are_not_quiz_scores_and_preserve_original_session(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);(root/'单词库.md').write_text('### mot · V0001\n\n- 阅读0轮；主动回忆0轮。\n');(root/'学习记录.md').write_text('# 学习\n\n| 编号 | 日期 |\n|---|---|\n| H001 | 未知 |\n\n历史。\n')
   c={'id':'V0001-01','wordId':'V0001','answer':'词语','example':'Un mot.','distractors':['a','b','c']}
   base={'sessionId':'reading:original','wordId':'V0001','senseId':c['id'],'articleId':'r01','at':'2026-10-16T02:00:00Z','context':'Un mot.','meaning':'词语'}
   events=[{**base,'id':'plan:0','type':'reading-plan','action':'assign'},{**base,'id':'reading:0','type':'reading-review','outcome':'forgot'}]
   self.assertEqual(module.run(root,{'version':1,'events':events},[c])['added'],2)
   learning=(root/'学习记录.md').read_text();self.assertIn('0 次真实作答',learning);self.assertIn('1 条阅读义项反馈',learning);self.assertIn('只计安排，不计学习',learning)
   self.assertIn('阅读0轮；主动回忆0轮',(root/'单词库.md').read_text())
   source=json.loads((root/'网站/french-revision/scripts/review-source.json').read_text());self.assertEqual(len(source['events']),1);self.assertEqual(source['events'][0]['sessionId'],'reading:original')
   self.assertEqual(module.run(root,{'version':1,'events':events},[c])['added'],0)
 def test_idempotence_and_scoped_evidence(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);(root/'单词库.md').write_text('### mot · V0001\n\n- 原有记录不变。\n\n### autre · V0002\n\n- 另一个词。\n');(root/'学习记录.md').write_text('# 学习\n\n| 编号 | 日期 |\n|---|---|\n| H001 | 未知 |\n\n历史。\n')
   c={'id':'V0001-01','wordId':'V0001','answer':'意思','example':'Un mot.','distractors':['错1','错2','错3']}
   event={'id':'one:0','sessionId':'one','cardId':c['id'],'wordId':c['wordId'],'choice':'错1','correct':False,'at':'2026-10-16T02:00:00Z'}
   payload={'version':1,'events':[event]}
   self.assertEqual(module.run(root,payload,[c])['added'],1)
   before=(root/'单词库.md').read_text();self.assertIn('识别需巩固',before);self.assertIn('- 原有记录不变。',before);self.assertNotIn('cijian-evidence',before.split('### autre')[1])
   self.assertEqual(module.run(root,payload,[c])['added'],0);self.assertEqual((root/'单词库.md').read_text(),before)
   with self.assertRaises(ValueError):module.run(root,{'version':1,'events':[{**event,'choice':'意思','correct':True}]},[c])
   self.assertEqual((root/'单词库.md').read_text(),before)
 def test_glossary_feedback_retains_lemma_without_creating_a_personal_word(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td)
   vocabulary='### mot · V0001\n- 原有记录。\n'
   (root/'单词库.md').write_text(vocabulary)
   (root/'学习记录.md').write_text('# 学习\n\n| 编号 | 日期 |\n|---|---|\n| H001 | 未知 |\n\n历史。\n')
   event={'id':'report:gloss','sessionId':'feedback:gloss','wordId':'gloss:évier','lemma':'évier','at':'2026-11-05T01:00:00Z','type':'self-reported-forgot','context':'Je lave les légumes dans l’évier.','meaning':'水槽'}
   payload={'version':1,'events':[event]}
   self.assertEqual(module.run(root,payload,[])['added'],1)
   self.assertEqual(module.run(root,payload,[])['added'],0)
   self.assertEqual((root/'单词库.md').read_text(),vocabulary)
   learning=(root/'学习记录.md').read_text()
   self.assertIn('| évier | 水槽',learning)
   self.assertIn('0 次真实作答；1 次本人报告没记住',learning)
 def test_review_ahead_flag_is_preserved_on_import(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td)
   (root/'单词库.md').write_text('### mot · V0001\n\n- 原有记录不变。\n')
   (root/'学习记录.md').write_text('# 学习\n\n| 编号 | 日期 |\n|---|---|\n| H001 | 未知 |\n\n历史。\n')
   c={'id':'V0001-01','wordId':'V0001','answer':'意思','example':'Un mot.','distractors':['错1','错2','错3']}
   event={'id':'ahead:0','sessionId':'ahead','cardId':c['id'],'wordId':c['wordId'],'choice':'意思','correct':True,'reviewAhead':True,'at':'2026-11-16T02:00:00Z'}
   self.assertEqual(module.run(root,{'version':1,'events':[event]},[c])['added'],1)
   ledger=json.loads((root/'网站/网站作答导入索引.json').read_text())
   self.assertIs(ledger['events'][0].get('reviewAhead'),True)
   with self.assertRaises(ValueError):
    module.run(root,{'version':1,'events':[{**event,'id':'ahead:bad','reviewAhead':'yes'}]},[c])
 def test_review_action_events_import_without_counting_as_quiz(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td)
   (root/'单词库.md').write_text('### mot · V0001\n\n- 原有记录不变。\n')
   (root/'学习记录.md').write_text('# 学习\n\n| 编号 | 日期 |\n|---|---|\n| H001 | 未知 |\n\n历史。\n')
   c={'id':'V0001-01','wordId':'V0001','answer':'意思','example':'Un mot.','distractors':['错1','错2','错3']}
   events=[
    {'id':'snz:1','sessionId':'snz','wordId':'V0001','senseId':'V0001-01','type':'review-snooze','days':7,'at':'2026-11-27T02:00:00Z'},
    {'id':'bst:1','sessionId':'bst','wordId':'V0001','senseId':'V0001-01','type':'review-boost','at':'2026-11-27T02:01:00Z'},
    {'id':'kf:1','sessionId':'kf','wordId':'V0001','senseId':'V0001-01','type':'review-keep-final','at':'2026-11-27T02:02:00Z'},
   ]
   self.assertEqual(module.run(root,{'version':1,'events':events},[c])['added'],3)
   self.assertEqual(module.run(root,{'version':1,'events':events},[c])['added'],0)
   learning=(root/'学习记录.md').read_text()
   self.assertIn('0 次真实作答',learning)
   self.assertIn('复习节奏调节记录',learning)
   self.assertIn('暂放延后 7 天',learning)
if __name__=='__main__':unittest.main()
