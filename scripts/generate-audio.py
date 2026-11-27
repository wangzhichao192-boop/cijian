"""Generate cached ElevenLabs recordings. Secrets stay in the local ignored env file."""
import argparse,base64,concurrent.futures,json,ssl,urllib.request,urllib.error,threading
from pathlib import Path
root=Path(__file__).resolve().parents[1]
plan=json.loads((root/'work/audio-plan.json').read_text())
parser=argparse.ArgumentParser();parser.add_argument('--max-new-characters',type=int,default=29000);args=parser.parse_args()
existing_recordings=json.loads((root/'public/audio-index.json').read_text()).get('recordings',{})
def recorded(t):
 r=existing_recordings.get(t['text']);return r and (root/'public'/r['src']).exists()
pending=[t for t in plan if not recorded(t) and not ((root/'work/audio-results'/(t['id']+'.json')).exists() and (root/'public/audio'/(t['id']+'.mp3')).exists())]
if sum(len(t['text']) for t in pending)>args.max_new_characters:raise SystemExit('Text budget exceeded; inspect delta plan first.')
key=next(x.split('=',1)[1].strip().strip('\"\x27') for x in (root/'.env.elevenlabs.local').read_text().splitlines() if x.startswith('ELEVENLABS_API_KEY='))
ctx=ssl.create_default_context(cafile='/etc/ssl/cert.pem')
folder=root/'public/audio';folder.mkdir(exist_ok=True)
cache=root/'work/audio-results';cache.mkdir(exist_ok=True)
lock=threading.Lock();completed=0;stop=threading.Event()
voice_config=json.loads((root/'scripts/learning-voices.json').read_text());rotation=voice_config['rotation']
voice_choices={t['id']:rotation[i%len(rotation)] for i,t in enumerate(t for t in pending if t['voice']=='male')}
voices={'female':'21m00Tcm4TlvDq8ikWAM'}
def run(t):
 global completed
 if recorded(t):return
 meta=cache/(t['id']+'.json');file=folder/(t['id']+'.mp3')
 if meta.exists() and file.exists():return
 if stop.is_set():return
 voice_choice=voice_choices.get(t['id']) if t['voice']=='male' else None
 voice_id=voice_choice['id'] if voice_choice else voices['female']
 body={'text':t['text'],'model_id':'eleven_multilingual_v2','voice_settings':voice_config['settings'] if voice_choice else {'stability':0.65,'similarity_boost':0.75,'style':0.15,'use_speaker_boost':True,'speed':0.90}}
 suffix='/with-timestamps' if t['kind'] in ('words','article') else ''
 req=urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/'+voice_id+suffix+'?output_format=mp3_44100_128',data=json.dumps(body).encode(),headers={'xi-api-key':key,'Content-Type':'application/json'},method='POST')
 try:
  with urllib.request.urlopen(req,context=ctx,timeout=120) as r:
   raw=r.read();cost=r.headers.get('character-cost');ctype=r.headers.get('Content-Type','')
  result={'id':t['id'],'characters':len(t['text']),'cost':cost,'kind':t['kind'],'voiceId':voice_id,'voiceName':voice_choice['name'] if voice_choice else 'Rachel'}
  if t['kind'] in ('words','article'):
   data=json.loads(raw);raw=base64.b64decode(data['audio_base64']);result['alignment']=data['alignment']
  elif not ctype.startswith('audio/'):raise ValueError('Unexpected content type')
  if len(raw)<1000:raise ValueError('Audio too short')
  file.write_bytes(raw);meta.write_text(json.dumps(result))
  with lock:
   completed+=1
   if completed%5==0:print('本轮已生成',completed,'段',flush=True)
 except urllib.error.HTTPError as e:
  stop.set()
  try:detail=json.loads(e.read()).get('detail',{});print('API error',e.code,detail.get('status') or detail.get('code'),flush=True)
  except:print('API error',e.code,flush=True)
 except Exception as e:stop.set();print('Generation stopped:',type(e).__name__,flush=True)
quota_request=urllib.request.Request('https://api.elevenlabs.io/v1/user/subscription',headers={'xi-api-key':key})
with urllib.request.urlopen(quota_request,context=ctx,timeout=30) as response:quota=json.load(response)
if quota.get('can_extend_character_limit') or quota.get('allowed_to_extend_character_limit'):raise SystemExit('Inspect overage settings before generation')
if sum(len(t['text']) for t in pending)>quota['character_limit']-quota['character_count']:raise SystemExit('Insufficient existing credits; no generation sent')
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(run,plan))
manifest=json.loads((root/'public/audio-index.json').read_text()).get('recordings',{});missing=[]
for t in plan:
 if recorded(t):continue
 meta=cache/(t['id']+'.json')
 if not meta.exists():missing.append(t['id']);continue
 r=json.loads(meta.read_text());src='audio/'+t['id']+'.mp3'
 if t['kind']=='words':
  a=r['alignment'];chars=''.join(a['characters'])
  if chars!=t['text']:raise SystemExit('Word alignment mismatch; keep cache and inspect before regenerating.')
  offset=0
  for word in t['items']:
   first=offset;last=offset+len(word)-1
   start=max(0,a['character_start_times_seconds'][first]-.04)
   end=a['character_end_times_seconds'][last]+.08
   manifest.setdefault(word,{'src':src,'start':round(start,3),'end':round(end,3)})
   offset+=len(word)+3
 else:
  manifest[t['text']]={'src':src,'voice':t['voice'],**{k:r[k] for k in ['voiceId','voiceName'] if k in r}}
  if t['kind']=='article' and r.get('alignment'):
   a=r['alignment'];assert ''.join(a['characters'])==t['text']
   starts=[];offset=0
   for paragraph in t['text'].split('\n\n'):
    starts.append(max(0,a['character_start_times_seconds'][offset]-.08));offset+=len(paragraph)+2
   manifest[t['text']]['paragraphStarts']=starts
# Split only overlapping silence padding; keep the spoken word intact.
groups={}
for r in manifest.values():
 if 'start' in r:groups.setdefault(r['src'],[]).append(r)
for segments in groups.values():
 segments.sort(key=lambda r:r['start'])
 for left,right in zip(segments,segments[1:]):
  if left['end']>right['start']:
   boundary=round((left['end']+right['start'])/2,3);left['end']=boundary;right['start']=boundary
(root/'public/audio-index.json').write_text(json.dumps({'provider':'ElevenLabs','model':'eleven_multilingual_v2','recordings':manifest},ensure_ascii=False,separators=(',',':')))
results=[json.loads(p.read_text()) for p in cache.glob('*.json')]
print(json.dumps({'finished':not missing,'missing':len(missing),'playableTexts':len(manifest),'charactersGenerated':sum(x['characters'] for x in results),'reportedCost':sum(int(x['cost'] or 0) for x in results)},ensure_ascii=False),flush=True)
