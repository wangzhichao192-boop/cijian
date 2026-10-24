import importlib.util,json,tempfile,unittest
from pathlib import Path
base=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('importer',base/'scripts/import-reviews.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class ImportTests(unittest.TestCase):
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
if __name__=='__main__':unittest.main()
