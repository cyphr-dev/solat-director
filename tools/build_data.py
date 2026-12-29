"""Builds the recitation data. No Arabic recitation is typed here: every text is cut out of a
published source between a first and a last word, and the build stops if the source doesn't match.
Usage: python3 build_data.py <quran-json chapters/en dir> <dir of hadith and quran editions> <project dir>
Editions come from github.com/fawazahmed0/hadith-api and quran-api, and from the npm package quran-json."""
import json,re,sys
from meanings import KEYS,M,EDITIONS,FATIHAH,H as HADITH,AFTER,AFTER_KEYS
QJ,H,ROOT=sys.argv[1:4]; OUT=ROOT+'/public'
MARK='[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d0-\u08ff\u0640\u200e\u200f]'
def bare(s): return re.sub('[إأآٱ]','ا',re.sub(MARK,'',s)).replace('ی','ي').replace('ى','ي')
books={}
def src(book,num,first,last,nth=0):
    if book not in books: books[book]={h['hadithnumber']:h['text'] for h in json.load(open(f'{H}/ara-{book}.json'))['hadiths']}
    w=re.sub('[\u200e\u200f.،"]',' ',books[book][num]).split(); b=[bare(x) for x in w]
    f,l=bare(first).split(),bare(last).split()
    st=[i for i in range(len(b)) if b[i:i+len(f)]==f]
    assert len(st)>nth,(book,num,first,'not found')
    i=st[nth]; j=next(j for j in range(i+len(f)-len(l) if len(l)<=len(f) else i,len(b)) if j>=i and b[j:j+len(l)]==l)
    return ' '.join(w[i:j+len(l)])
R={}
def add(k,parts,tr,en,ms,cite): R[k]=dict(ar=[src(*p) for p in parts],tr=tr,mean=dict(en=en,ms=ms),src=cite)
add('takbir',[('muslim',1358,'الله اكبر','اكبر')],['Allāhu akbar'],['Allah is the Greatest.'],['Allah Maha Besar.'],'Sahih Muslim 601')
add('iftitah',[('muslim',1358,'الله اكبر كبيرا','واصيلا'),('muslim',1812,'وجهت وجهي','المشركين'),('muslim',1812,'ان صلاتي','المسلمين')],
 ['Allāhu akbaru kabīrā, wal-ḥamdu lillāhi kathīrā, wa subḥānallāhi bukratan wa aṣīlā.','Wajjahtu wajhiya lilladhī faṭaras-samāwāti wal-arḍa ḥanīfan wa mā ana minal-mushrikīn.','Inna ṣalātī wa nusukī wa maḥyāya wa mamātī lillāhi rabbil-‘ālamīn, lā sharīka lahū wa bidhālika umirtu wa ana minal-muslimīn.'],
 ['Allah is the Greatest, truly great; praise be to Allah in abundance; glory be to Allah morning and evening.','I turn my face to the One who created the heavens and the earth, in pure faith, and I am not of those who associate partners with Him.','My prayer, my worship, my life and my death are for Allah, Lord of the worlds. He has no partner. So I am commanded, and I am of the Muslims.'],
 ['Allah Maha Besar sebesar-besarnya, segala puji bagi Allah sebanyak-banyaknya, Maha Suci Allah pagi dan petang.','Aku hadapkan wajahku kepada Tuhan yang menciptakan langit dan bumi, dengan lurus, dan aku bukan daripada golongan musyrik.','Sesungguhnya solatku, ibadahku, hidupku dan matiku adalah untuk Allah, Tuhan sekalian alam. Tiada sekutu bagi-Nya. Demikianlah aku diperintahkan, dan aku daripada golongan Muslim.'],'Sahih Muslim 601 and 771')
add('ruku',[('abudawud',870,'سبحان ربي العظيم','وبحمده')],['Subḥāna rabbiyal-‘aẓīmi wa biḥamdih'],['Glory be to my Lord, the Magnificent, and praise be to Him.'],['Maha Suci Tuhanku Yang Maha Agung, dan dengan memuji-Nya.'],'Sunan Abi Dawud 870')
add('itidal',[('abudawud',846,'سمع الله','حمده'),('abudawud',846,'ربنا لك الحمد','بعد')],
 ['Sami‘allāhu liman ḥamidah','Rabbanā lakal-ḥamdu mil’as-samāwāti wa mil’al-arḍi wa mil’a mā shi’ta min shay’in ba‘d'],
 ['Allah hears the one who praises Him.','Our Lord, all praise is Yours, filling the heavens, filling the earth, and filling whatever You will beyond them.'],
 ['Allah mendengar orang yang memuji-Nya.','Wahai Tuhan kami, bagi-Mu segala puji, sepenuh langit, sepenuh bumi, dan sepenuh apa yang Engkau kehendaki selepas itu.'],'Sunan Abi Dawud 846')
add('sujud',[('abudawud',870,'سبحان ربي الاعلى','وبحمده')],['Subḥāna rabbiyal-a‘lā wa biḥamdih'],['Glory be to my Lord, the Most High, and praise be to Him.'],['Maha Suci Tuhanku Yang Maha Tinggi, dan dengan memuji-Nya.'],'Sunan Abi Dawud 870')
add('duduk',[('ibnmajah',898,'رب اغفر لي','وارفعني'),('tirmidhi',284,'واهدني','واهدني'),('abudawud',850,'وعافني','وعافني')],
 ['Rabbighfir lī, warḥamnī, wajburnī, warzuqnī, warfa‘nī,','wahdinī,','wa ‘āfinī'],
 ['My Lord, forgive me, have mercy on me, mend me, provide for me, raise me,','guide me,','and grant me well-being.'],
 ['Wahai Tuhanku, ampunilah aku, rahmatilah aku, cukupkanlah kekuranganku, berilah aku rezeki, angkatlah darjatku,','berilah aku petunjuk,','dan sihatkanlah aku.'],'Ibn Majah 898, Tirmidhi 284, Abi Dawud 850')
add('tahiyat',[('muslim',902,'التحيات المباركات','الطيبات لله'),('muslim',902,'السلام عليك','وبركاته'),('muslim',902,'السلام علينا','الصالحين'),('muslim',902,'اشهد ان لا','رسول الله')],
 ['At-taḥiyyātul-mubārakātuṣ-ṣalawātuṭ-ṭayyibātu lillāh.','As-salāmu ‘alayka ayyuhan-nabiyyu wa raḥmatullāhi wa barakātuh.','As-salāmu ‘alaynā wa ‘alā ‘ibādillāhiṣ-ṣāliḥīn.','Ash-hadu an lā ilāha illallāh, wa ash-hadu anna Muḥammadar-rasūlullāh.'],
 ['All blessed greetings, prayers and good things are for Allah.','Peace be upon you, O Prophet, and the mercy of Allah and His blessings.','Peace be upon us and upon the righteous servants of Allah.','I bear witness that there is no god but Allah, and I bear witness that Muhammad is the Messenger of Allah.'],
 ['Segala penghormatan yang berkat, segala selawat dan segala yang baik adalah bagi Allah.','Salam sejahtera ke atasmu wahai Nabi, serta rahmat Allah dan keberkatan-Nya.','Salam sejahtera ke atas kami dan ke atas hamba-hamba Allah yang soleh.','Aku bersaksi bahawa tiada Tuhan melainkan Allah, dan aku bersaksi bahawa Muhammad itu pesuruh Allah.'],'Sahih Muslim 403')
add('selawatAwal',[('bukhari',3370,'اللهم صل على','محمد')],['Allāhumma ṣalli ‘alā Muḥammad'],['O Allah, send blessings upon Muhammad.'],['Ya Allah, limpahkanlah selawat ke atas Muhammad.'],'Sahih al-Bukhari 3370')
add('selawat',[('bukhari',3370,'اللهم صل على','مجيد'),('bukhari',3370,'اللهم بارك على','مجيد')],
 ['Allāhumma ṣalli ‘alā Muḥammad, wa ‘alā āli Muḥammad, kamā ṣallayta ‘alā Ibrāhīm, wa ‘alā āli Ibrāhīm, innaka ḥamīdum majīd.','Allāhumma bārik ‘alā Muḥammad, wa ‘alā āli Muḥammad, kamā bārakta ‘alā Ibrāhīm, wa ‘alā āli Ibrāhīm, innaka ḥamīdum majīd.'],
 ['O Allah, send blessings upon Muhammad and the family of Muhammad, as You sent blessings upon Ibrahim and the family of Ibrahim. You are Praiseworthy, Glorious.','O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim. You are Praiseworthy, Glorious.'],
 ['Ya Allah, limpahkanlah selawat ke atas Muhammad dan keluarga Muhammad, sebagaimana Engkau limpahkan selawat ke atas Ibrahim dan keluarga Ibrahim. Sesungguhnya Engkau Maha Terpuji lagi Maha Mulia.','Ya Allah, berkatilah Muhammad dan keluarga Muhammad, sebagaimana Engkau berkati Ibrahim dan keluarga Ibrahim. Sesungguhnya Engkau Maha Terpuji lagi Maha Mulia.'],'Sahih al-Bukhari 3370')
add('doa',[('muslim',1324,'اللهم اني اعوذ','الدجال')],['Allāhumma innī a‘ūdhu bika min ‘adhābi jahannam, wa min ‘adhābil-qabr, wa min fitnatil-maḥyā wal-mamāt, wa min sharri fitnatil-masīḥid-dajjāl'],
 ['O Allah, I seek refuge in You from the punishment of Hell, from the punishment of the grave, from the trials of life and death, and from the evil of the trial of the False Messiah.'],
 ['Ya Allah, aku berlindung dengan-Mu daripada azab neraka, azab kubur, fitnah kehidupan dan kematian, dan kejahatan fitnah al-Masih Dajjal.'],'Sahih Muslim 588')
add('qunut',[('abudawud',1425,'اللهم اهدني','توليت'),('abudawud',1425,'وبارك لي','قضيت'),('abudawud',1425,'انك تقضي','عاديت'),('abudawud',1425,'تباركت','وتعاليت'),('nasai',1746,'وصلى الله','محمد')],
 ['Allāhummahdinī fīman hadayt, wa ‘āfinī fīman ‘āfayt, wa tawallanī fīman tawallayt,','wa bārik lī fīmā a‘ṭayt, wa qinī sharra mā qaḍayt.','Innaka taqḍī wa lā yuqḍā ‘alayk, wa innahū lā yadhillu man wālayt, wa lā ya‘izzu man ‘ādayt.','Tabārakta rabbanā wa ta‘ālayt.','Wa ṣallallāhu ‘alan-nabiyyi Muḥammad.'],
 ['O Allah, guide me among those You have guided, grant me well-being among those You have granted it, take me into Your care among those in Your care,','bless me in what You have given, and protect me from the evil of what You have decreed.','You decree and none decrees over You. None You befriend is humiliated, and none You oppose is honoured.','Blessed are You, our Lord, and Exalted.','And may Allah send blessings upon the Prophet Muhammad.'],
 ['Ya Allah, berilah aku petunjuk bersama orang yang Engkau beri petunjuk, sejahterakanlah aku bersama orang yang Engkau sejahterakan, peliharalah aku bersama orang yang Engkau pelihara,','berkatilah bagiku apa yang Engkau kurniakan, dan lindungilah aku daripada kejahatan apa yang Engkau tetapkan.','Sesungguhnya Engkau yang menetapkan dan tiada yang menetapkan ke atas-Mu. Tidak hina orang yang Engkau pimpin dan tidak mulia orang yang Engkau musuhi.','Maha Berkat Engkau wahai Tuhan kami dan Maha Tinggi.','Semoga Allah melimpahkan selawat ke atas Nabi Muhammad.'],'Sunan Abi Dawud 1425, Nasa’i 1746')
add('salam',[('abudawud',996,'السلام عليكم','ورحمة الله')],['As-salāmu ‘alaykum wa raḥmatullāh'],['Peace be upon you, and the mercy of Allah.'],['Salam sejahtera ke atas kamu, dan rahmat Allah.'],'Sunan Abi Dawud 996')
# ta'awwudh: find it in the hadith editions
b=json.load(open(f'{H}/ara-bukhari.json'))['hadiths']
n=next(h['hadithnumber'] for h in b if 'اعوذ بالله من الشيطان الرجيم' in bare(re.sub('[\u200e\u200f.،"]','',h['text'])))
add('taawwudh',[('bukhari',n,'اعوذ بالله من','الرجيم')],['A‘ūdhu billāhi minash-shayṭānir-rajīm'],['I seek refuge in Allah from Satan, the outcast.'],['Aku berlindung dengan Allah daripada syaitan yang direjam.'],f'Sahih al-Bukhari {n}')
for k,v in R.items():
    assert len(v['ar'])==len(v['tr'])==len(v['mean']['en'])==len(v['mean']['ms']),k
    print(k,'|',v['src']); [print('   ',a) for a in v['ar']]
add('amin',[('bukhari',780,'امين','امين')],['Āmīn'],['Amen.'],['Perkenankanlah.'],'Sahih al-Bukhari 780')
# Readings after salam
def rest(book,num,first,last): return src(book,num,first,last).removeprefix('وَ') # joined to the words before it by "and"
for (k,_),ar,tr,cite in zip(AFTER_KEYS,[
  src('muslim',1334,'استغفر الله','الله'),src('muslim',1334,'اللهم انت السلام','والاكرام'),
  src('bukhari',843,'سبحان الله','الله'),rest('bukhari',843,'والحمد لله','لله'),rest('bukhari',843,'والله اكبر','اكبر'),
  src('muslim',1352,'لا اله الا','قدير'),src('abudawud',1522,'اللهم اعني','عبادتك')],[
  'Astaghfirullāh','Allāhumma antas-salāmu wa minkas-salām, tabārakta dhal-jalāli wal-ikrām','Subḥānallāh','Al-ḥamdu lillāh','Allāhu akbar',
  'Lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamd, wa huwa ‘alā kulli shay’in qadīr','Allāhumma a‘innī ‘alā dhikrika wa shukrika wa ḥusni ‘ibādatik'],
  ['Sahih Muslim 591']*2+['Sahih al-Bukhari 843']*3+['Sahih Muslim 597','Sunan Abi Dawud 1522']):
    i=[x for x,_ in AFTER_KEYS].index(k); R[k]=dict(ar=[ar],tr=[tr],mean={l:[v[i]] for l,v in AFTER.items()},src=cite); print(k,ar)
# Hadith for the home page: Arabic and English cut from the published books
HAD=[('muslim',1083,'اقرب ما يكون','الدعاء','The nearest a servant','supplication','Sahih Muslim 482'),
 ('bukhari',528,'ارايتم لو','الخطايا','"If there was a river','evil deeds','Sahih al-Bukhari 528'),
 ('bukhari',527,'سالت النبي','وقتها','I asked the Prophet','fixed times."','Sahih al-Bukhari 527'),
 ('bukhari',631,'وصلوا كما','اصلي','Pray as you','me praying','Sahih al-Bukhari 631'),
 ('muslim',534,'والصلاة نور','نور','prayer is a light','light','Sahih Muslim 223')]
hadith=[]
for i,(b,n,f,l,ef,el,cite) in enumerate(HAD):
    e=next(h['text'] for h in json.load(open(f'{H}/eng-{b}.json'))['hadiths'] if h['hadithnumber']==n)
    x=e.index(ef); y=e.index(el,x)+len(el); en=e[x:y]; en=en[0].upper()+en[1:]
    if en[-1] not in '."': en+='.'
    if en.count('"')%2: en+='"'
    ar=src(b,n,f,l); ar=ar[2:] if ar.startswith('وَ') else ar
    hadith.append(dict(ar=ar.strip('ـ '),src=cite,mean=dict(en=en,**{k:v[i] for k,v in HADITH.items()}))); print(cite,ar,en,sep='\n   ')
# Quran text: Khaled Hosny's edition (made for the Amiri Quran font), checked against quran-json
def norm(s):
    s=re.sub('[^\u0621-\u063a\u0641-\u064a\u0671]','',re.sub(MARK,'',s.replace('ی','ي').replace('ى','ي')))
    return re.sub('[ءآأإاٱؤئوي]','',s)
VMAP={'\u0657':'\u08f0','\u0656':'\u08f2','\u065e':'\u08f1','\u0652':'\u06df'}
vow=lambda s:re.sub('[^\u064b-\u0651\u06e1\u08f0-\u08f2]','',''.join(VMAP.get(c,c) for c in s.replace('أٓ','أَ')))
load=lambda f:{(v['chapter'],v['verse']):v['text'] for v in json.load(open(f'{H}/{f}.json'))['quran']}
text=load('ara-qurankhaledhosn')
# 33:1 is missing a fatha in this edition; both other editions have it
assert text[(33,1)].count('\u0647\u06da')==1; text[(33,1)]=text[(33,1)].replace('\u0647\u06da','\u0647\u064e\u06da')
bas=text[(1,1)]; idx,bad,vb,tot,same=[],[],[],0,0
for c in range(1,115):
    d=json.load(open(f'{QJ}/{c}.json')); rows=[]
    for v in d['verses']:
        k=(c,v['id']); tot+=1; t=text[k]
        if v['id']==1 and c not in (1,9):
            w=t.split(' '); assert bare(' '.join(w[:4]))==bare(bas),k
            t=' '.join(w[4:])
        t=t.strip()
        if norm(v['text'])!=norm(t): bad.append((k,v['text'],t))
        if vow(v['text'])!=vow(t): vb.append((k,v['text'],t))
        same+=len(re.sub('[\u06d6-\u06dc\u06de\u06e9]','',t).split())==len(v['transliteration'].split())
        rows.append(dict(n=v['id'],ar=t,tr=FATIHAH[v['id']-1] if c==1 else v['transliteration'].replace('AA','‘')))
    open(f'{OUT}/q/{c}.json','w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]\n')
    idx.append([c,d['name'],d['transliteration'],d['total_verses'],sum(len([w for w in r['ar'].split(' ') if w]) for r in rows)])
print('verses',tot,'letter mismatches',len(bad),'vowel mismatches',len(vb),'transliteration word counts equal',same)
[print(*x) for x in (bad+vb)[:12]]
assert not bad and len(vb)==1  # 2:72 only: the check edition leaves out one sukun
for l,v in M.items():
    v=iter(v)
    for k,n in KEYS: R[k]['mean'][l]=[next(v) for _ in range(n)]
# Published translations, one file a language, one ayah a line, in mushaf order
order=[(c,a) for c,_,_,n,_ in idx for a in range(1,n+1)]; E={v['link'].split('/')[-1][:-5]:v['author'] for v in json.load(open(f'{H}/qeds.json')).values()}; langs=[]
SRC={v['link'].split('/')[-1][:-5]:v['source'] for v in json.load(open(f'{H}/qeds.json')).values()}
# Where the edition was published: its own page when there is one
def home(s):
    u=re.findall(r'https?://[^\s,]+|www\.[^\s,]+',s); u=[x for x in u if '/browse/' in x] or u
    return ('https://'+re.sub(r'^https?://','',u[0]).rstrip('/')) if u else ''
def clean(t): return re.sub(r'\s+',' ',re.sub(r'\[\d+\]|<[^>]*>','',re.sub(r'^\s*\d+\s*[.)]\s*','',t))).strip()
for ed,code,name in EDITIONS:
    q=load(ed); rows=[clean(q[k]) for k in order]; assert len(rows)==6236
    # the texts themselves are fetched by tools/get-translations.mjs
    langs.append(dict(code=code,name=name,by='Saheeh International (Umm Muhammad)' if code=='en' else E[ed].replace('Www.islamhouse.com','IslamHouse'),url=home(SRC[ed])))
    rep=sum(a==b for a,b in zip(rows,rows[1:])); emp=sum(not r for r in rows)
    if rep>60 or emp: print('  ',name,'repeated',rep,'empty',emp)
dump=lambda f,o:open(f'{ROOT}/src/data/{f}.json','w').write(json.dumps(o,ensure_ascii=False,indent=1))
dump('readings',R); dump('hadith',hadith); dump('surahs',[dict(n=a,ar=b,name=c,count=d,words=e) for a,b,c,d,e in idx]); dump('languages',langs)
