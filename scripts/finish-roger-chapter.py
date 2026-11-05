"""Finish chapter one while reusing its approved Roger preview, without repeating TTS."""
from pathlib import Path
import base64,hashlib,json,ssl,subprocess,urllib.request,urllib.error,wave
root=Path(__file__).resolve().parents[1];work=root/'work/roger-chapter';work.mkdir(exist_ok=True)
b=json.loads((root/'scripts/books-source.json').read_text())[0];c=b['chapters'][0];ps=[' '.join(s['fr'] for s in p) for p in c['paragraphs']];text='\n\n'.join(ps)
sample=json.loads((root/'work/voice-samples/Roger.json').read_text());prefix=sample['text'];assert text.startswith(prefix+' ');remainder=text[len(prefix)+1:]
key=next(l.split('=',1)[1].strip().strip('\"\x27') for l in (root/'.env.elevenlabs.local').read_text().splitlines() if l.startswith('ELEVENLABS_API_KEY='));ctx=ssl.create_default_context(cafile='/etc/ssl/cert.pem')
def quota():
 req=urllib.request.Request('https://api.elevenlabs.io/v1/user/subscription',headers={'xi-api-key':key})
 with urllib.request.urlopen(req,context=ctx,timeout=20) as r:return json.load(r)
cache=work/'remainder.json';media=work/'remainder.mp3'
if not cache.exists():
 q=quota()
 if q.get('can_extend_character_limit') or q['character_limit']-q['character_count']<len(remainder)*.4+2:raise SystemExit('Verified existing credits are insufficient; no generation sent')
 body={'text':remainder,'model_id':'eleven_multilingual_v2','language_code':'fr','voice_settings':{'stability':.65,'similarity_boost':.75,'style':0,'use_speaker_boost':True,'speed':1}}
 req=urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/'+sample['voiceId']+'/with-timestamps?output_format=mp3_44100_128',data=json.dumps(body).encode(),headers={'xi-api-key':key,'Content-Type':'application/json'},method='POST')
 try:
  with urllib.request.urlopen(req,context=ctx,timeout=120) as r:d=json.load(r);cost=r.headers.get('character-cost')
 except urllib.error.HTTPError as e:raise SystemExit('Stopped '+str(e.code)+' '+e.read().decode()[:200])
 media.write_bytes(base64.b64decode(d.pop('audio_base64')));cache.write_text(json.dumps({'text':remainder,'cost':cost,**d}));print('Generated only remaining',len(remainder),'characters; cost',cost,flush=True)
rest=json.loads(cache.read_text());assert ''.join(rest['alignment']['characters'])==remainder
for inp,out in [(root/'work/voice-samples/Roger.mp3',work/'prefix.wav'),(media,work/'rest.wav')]:
 if not out.exists():subprocess.run(['/usr/bin/afconvert','-f','WAVE','-d','LEI16',str(inp),str(out)],check=True)
with wave.open(str(work/'prefix.wav'),'rb') as f:
 params=f.getparams();rate=f.getframerate();cut=min(f.getnframes(),round((sample['alignment']['character_end_times_seconds'][-1]+.12)*rate));left=f.readframes(cut)
with wave.open(str(work/'rest.wav'),'rb') as f:
 assert f.getframerate()==rate and f.getnchannels()==params.nchannels and f.getsampwidth()==params.sampwidth;right=f.readframes(f.getnframes())
joined=work/'joined.wav'
with wave.open(str(joined),'wb') as f:f.setparams(params);f.writeframes(left+right)
shift=cut/rate;sa=sample['alignment'];ra=rest['alignment'];alignment={'characters':sa['characters']+[' ']+ra['characters'],'character_start_times_seconds':sa['character_start_times_seconds']+[sa['character_end_times_seconds'][-1]]+[x+shift for x in ra['character_start_times_seconds']],'character_end_times_seconds':sa['character_end_times_seconds']+[shift]+[x+shift for x in ra['character_end_times_seconds']]};assert ''.join(alignment['characters'])==text
name=hashlib.sha256((sample['voiceId']+'|'+text).encode()).hexdigest()[:20];dst=root/'public/audio'/(name+'.m4a')
if not dst.exists():subprocess.run(['/usr/bin/afconvert','-f','m4af','-d','aac','-b','128000',str(joined),str(dst)],check=True)
with wave.open(str(joined),'rb') as f:duration=f.getnframes()/rate
src='audio/'+dst.name;index=json.loads((root/'public/audio-index.json').read_text());rs=index['recordings'];starts=[];offset=0
for paragraph in ps:starts.append(0 if not offset else max(0,alignment['character_start_times_seconds'][offset]-.04));offset+=len(paragraph)+2
rs[text]={'src':src,'voice':'male','voiceId':sample['voiceId'],'voiceName':'Roger','paragraphStarts':starts,'assembledFromCachedPreview':True}
offset=0
for p in c['paragraphs']:
 for row in p:
  fr=row['fr'];end=offset+len(fr)-1;rs[fr]={'src':src,'start':round(max(0,alignment['character_start_times_seconds'][offset]-.025),3),'end':round(min(duration,alignment['character_end_times_seconds'][end]+.025),3),'clipKind':'book-sentence','articleId':c['id'],'voice':'male','voiceName':'Roger'};offset+=len(fr)+1
 offset+=1
(root/'public/audio-index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')))
p=root/'scripts/reading-audio-timings.json';ts=json.loads(p.read_text());ts[c['id']]={'paragraphs':ps,'src':src,'paragraphStarts':starts,'duration':duration,'method':'Exact ElevenLabs timestamps; cached preview joined at a measured PCM boundary','voiceId':sample['voiceId']};p.write_text(json.dumps(ts,ensure_ascii=False,indent=2))
(work/'joined-alignment.json').write_text(json.dumps({'text':text,'alignment':alignment,'duration':duration}))
q=quota();(work/'quota-after.json').write_text(json.dumps(q));print(json.dumps({'chapter':c['id'],'remaining':q['character_limit']-q['character_count'],'duration':duration}),flush=True)
