import json,base64,re
r=json.load(open('/tmp/rec/rec.json'))
W=dict(
grieg=('체코 국립 교향악단','Czech National Symphony Orchestra, Musopen Collection','https://archive.org/details/MusopenCollectionAsFlac','퍼블릭 도메인 표시(Musopen 공개)'),
vivaldi=('모데나 실내 오케스트라','The Modena Chamber Orchestra, Musopen','https://commons.wikimedia.org/wiki/File:The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Spring,_RV_269_-_I._Allegro.ogg','퍼블릭 도메인 표시(Musopen 공개)'),
cancan=('오케스트라','Musopen','https://commons.wikimedia.org/wiki/File:Offenbach_-_Orpheus_in_the_Underworld_-_Overture,_Can_Can_section.ogg','퍼블릭 도메인 헌정(Musopen)'),
jingle=('미국 해병대 군악대','"The President\'s Own" United States Marine Band','https://archive.org/details/JingleBells_903','미국 연방 정부 저작물(퍼블릭 도메인)'),
auldlang=('미국 해군 군악대','United States Navy Band','https://archive.org/details/AuldLangSyne_151','미국 연방 정부 저작물(퍼블릭 도메인)'),
wish=('미국 해병대 군악대','"The President\'s Own" United States Marine Band','https://archive.org/details/WeWishYouAMerryChristmas_257','미국 연방 정부 저작물(퍼블릭 도메인)'),
yankee=('미국 육군 피리와 북 악대','The Old Guard Fife and Drum Corps, U.S. Army','https://archive.org/details/YankeeDoodle_775','미국 연방 정부 저작물(퍼블릭 도메인)'),
arirang=('미국 육군 현악 합주단과 테너','The United States Army Strings, tenor solo','https://commons.wikimedia.org/wiki/File:Arirang_(USAS).ogg','미국 연방 정부 저작물(퍼블릭 도메인)'),
toreador=('오케스트라','Musopen, Prelude to Act 1','https://commons.wikimedia.org/wiki/File:Carmen_-_Prelude_to_Act_1.ogg','퍼블릭 도메인(Musopen 공개)'),
elise=('V Gao의 피아노','V Gao (Gaodifan)','https://commons.wikimedia.org/wiki/File:FurElise.ogg','CC0'),
saints=('미국 공군 서부 군악대 금관 합주단','Gateway Brass, United States Air Force Band of the West','https://commons.wikimedia.org/wiki/File:When_the_Saints_Go_Marching_In_-_Gateway_Brass_-_United_States_Air_Force_Band_of_the_West.mp3','미국 연방 정부 저작물(퍼블릭 도메인)'),
rag=('위키백과 이용자 IE의 전자 건반','User:IE, English Wikipedia','https://commons.wikimedia.org/wiki/File:The_Entertainer_-_Scott_Joplin.ogg','퍼블릭 도메인(연주자가 공개)'),
tell=('미국 해병대 군악대','United States Marine Band, Grand Scenes (2000)','https://commons.wikimedia.org/wiki/File:Gioachino_Rossini,_William_Tell_Overture_(military_band_version,_2000).ogg','미국 연방 정부 저작물(퍼블릭 도메인)'))
E={
'vivaldi':['밝은 첫 가락이 크게 한 번, 작게 한 번 나와요.','뒤이어 나오는 가락이에요. 이것도 크게, 작게 두 번 나와요.','첫 가락이 돌아왔어요. 알아챘나요?','뒤이은 가락도 다시 나와요. 크게, 작게 바뀌는 곳을 찾아봐요.','첫 가락과 뒤이은 가락을 이어서 한 번 더 들어요.'],
'elise':['이웃한 두 음이 시소처럼 오가며 시작해요.','잠깐 밝아졌다가 처음 가락으로 돌아와요.','같은 흐름이 한 번 더 나와요. 밝아지는 곳을 찾아봐요.','곡의 끝부분이에요. 처음 가락, 밝은 가락, 처음 가락이 차례로 나와요.'],
'rag':['박자 사이사이로 어긋나게 나오는 리듬을 찾아봐요.','같은 가락이 한 번 더 나와요. 따라 흥얼거려 봐요.','새 가락이에요. 통통 튀는 왼손 반주도 들어 봐요.','앞의 가락이 한 번 더 나와요. 발로 박자를 맞춰 봐요.'],
'cancan':['빠르게 내달리는 가락이 두 번 나와요.','가락 전체가 다른 높이로 옮겨 갔어요.','처음 높이로 돌아왔어요.','다시 다른 높이로 옮겨 갔어요. 이번에는 바로 알아챘나요?'],
'saints':['세 음이 차례로 올라간 다음 긴 음이 나와요. 금관 악기 소리를 들어 봐요.','같은 가락이 다시 나와요. 달라진 곳을 찾아봐요.','한 번 더 나와요. 어떤 악기가 가락을 연주하나요?','가락 전체가 조금 더 높아졌어요.','마지막이에요. 여러 악기가 함께 어울려요.'],
'yankee':['가로로 부는 작은 피리와 북소리에 맞춰 발을 굴러 봐요.','같은 연주를 한 번 더 들어요. 이번에는 북소리에 귀 기울여 봐요.','마지막으로 한 번 더 들어요. 가락을 따라 흥얼거려 봐요.'],
'arirang':['하나, 둘, 셋을 세며 천천히 흐르는 가락을 들어 봐요.','같은 가락이 다시 나와요. 앞부분과 소리가 어떻게 달라졌나요?'],
'toreador':['처음에는 여리게 연주해요. 씩씩한 가락을 따라가 봐요.','같은 가락이 훨씬 크고 힘차게 나와요.','다시 여려졌어요. 작은 소리에 귀 기울여 봐요.','또 커졌어요. 어떤 악기 소리가 잘 들리나요?','힘찬 가락을 한 번 더 들어요.'],
'jingle':['낮은 음에서 뛰어오르는 곳을 들어 봐요. 뒤에는 후렴이 이어져요.','처음 가락과 후렴이 한 번 더 나와요. 처음과 달라진 곳이 있나요?','후렴이 더 높아졌어요. 같은 음이 세 번씩 나와요.'],
'wish':['비슷한 가락이 한 계단씩 높아져요.','같은 연주를 한 번 더 들어요. 이번에는 낮은 소리에 귀 기울여 봐요.','세 번째예요. 가락을 따라 흥얼거려 봐요.','마지막이에요. 하나, 둘, 셋을 세며 들어 봐요.'],
'grieg':['살금살금 걷는 듯한 가락이에요. 조금씩 빨라져요.','더 빨라지고 소리도 커져요. 새로 들어오는 악기를 찾아봐요.','거의 뛰는 빠르기예요. 쫓기는 느낌이 드나요?'],
'auldlang':['낮은 음에서 시작해 점점 올라갔다가 다시 내려와요.','높은 음으로 시작하는 후렴이에요.','후렴을 한 번 더 들어요. 천천히 따라 흥얼거려 봐요.'],
'tell':['말이 달리는 듯한 리듬을 찾아봐요.','같은 가락이 다시 나와요. 숨이 차도록 빨라요.','같은 가락이에요. 서곡이 끝나 갈 무렵에 또 나와요.','처음에 나온 부분을 다시 들어요.','또 달려요. 이번에는 낮은 소리에도 귀 기울여 봐요.','마지막으로 한 번 더 힘차게 달려요.']}
o={}
out=[]
# ELISE: 앞은 소리가 없는 쉼이라 첫 음표를 빼고, 첫 소리가 나는 때를 바로잡는다
r['elise']['n'][0]=[x for x in r['elise']['n'][0] if x[0]>=4];r['elise']['t'][0][4]=.985
for k,v in r.items():
    assert len(E[k])==len(v['t']),k
    b=base64.b64encode(open(f'/tmp/rec/o_{k}.mp3','rb').read()).decode()
    d=dict(len=v['len'],t=v['t'],end=v['end'],b=[''.join(map(str,x)) for x in v['b']],n=v['n'],ear=E[k],who=W[k][0])
    out.append(f"/* {W[k][1]} | {W[k][2]} | {W[k][3]} */\n{k}:{{...{json.dumps(d,ensure_ascii=False,separators=(',',':'))},au:'{b}'}}")
open('/tmp/osj/rec.js','w').write("/* ───────── 사람이 연주한 실제 녹음 13곡 ─────────\n   모두 누구나 쓸 수 있게 공개된 녹음(출처와 조건은 곡마다 적음)에서 필요한 부분만 잘라 넣었다.\n   t 부분마다 칸(8분음표 등)이 실제로 울리는 때(초), b 마디 안의 자리, n [칸, 길이, 음 높이], end 끝, au 소리(mp3) */\nconst REC={\n"+',\n'.join(out)+"\n};\n")
