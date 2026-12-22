# 게임 파일의 낱말·해설을 그대로 뽑아 단계별 핵심 낱말표(words_1~3.json)를 만든다: python3 -I pick_words.py <game.html> <release 폴더>
import sys,json,os
s=open(sys.argv[1],encoding='utf8').read();i=s.index('BANK_TXT');t=s[i:s.index('`;',i)].split('`',1)[1]
L=[]
for l in t.split('\n'):
    l=l.strip()
    if not l: continue
    if l[0]=='#': L.append([])
    else: L[-1].append(l.split('|'))
SHOW={'잊었':'잊었어요','잃어':'잃어버렸어요','어이':'어이없다','희한':'희한하다','봬':'봬요'}  # 토막으로 끝나는 낱말은 온전한 꼴로 보여 준다
P=[('쉬운 다리','1~2학년 눈높이',[('받침','부[엌],무[릎],[깎]아요,[앉]아요,[읽]어요,[없]어요,[넓]어요'),('모음','찌[개],가[게],[베]개,[얘]기,무[늬],열[쇠]'),('소리와 다른 글자','해[돋]이,[같]이,달[걀]'),('높임말, 세는 말','[진지],[연세],[댁],한 [켤레]')]),
('보통 다리','3~4학년 눈높이',[('되 / 돼, 왠 / 웬','안 [돼]요,[되]고,[왠]지,[웬]일'),('-이 / -히','깨끗[이],틈틈[이],꼼꼼[히],솔직[히]'),('뜻이 다른 말','[잊]었,[잃]어,가르[쳐],가[리]켜,[달라]요,[틀렸]어요'),('자주 틀리는 말','[며칠],[어떡해],설[거]지,떡[볶]이,눈[곱],오[랜]만')]),
('어려운 다리','5~6학년 눈높이',[('사이시옷','등[굣]길,[횟]수,[개]수,머[리]말'),('두음 법칙, 율 / 률','[노]인,비[율],확[률]'),('뜻이 다른 말','[반드시],[반듯이],[이따가],[있다가],반장으로[서],대화로[써],달걀 [껍데기],사과 [껍질]'),('자주 틀리는 말','[어이],희[한],역[할],[봬]')])]
for k,(n,g,th) in enumerate(P):
    c=0;G=[]
    for name,ws in th:
        it=[]
        for w in ws.split(','):
            m=[a for a in L[k] if a[1]==w]; assert m,(n,w)
            c+=1; it.append({'no':c,'q':m[0][4],'a':SHOW.get(w.replace('[','').replace(']',''),w.replace('[','').replace(']',''))})
        G.append({'name':name,'items':it})
    json.dump({'badge':'낱말 블록 다리 · '+g,'title':n,'accent':['#8fdc9f','#8fc4ff','#ffb0a4'][k],'groups':G,'footer':'게임에는 이 단계 낱말이 모두 %d개 나와요'%len(L[k])},open(os.path.join(sys.argv[2],'words_%d.json'%(k+1)),'w'),ensure_ascii=False,indent=1)
    for x in G:
        for y in x['items']: print(n,y['no'],y['a'],'|',y['q'])
