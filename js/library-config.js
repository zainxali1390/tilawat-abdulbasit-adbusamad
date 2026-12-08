/* Library configuration: full-Quran sets, riwayat, archive.org collection links, colour themes */
/* ==========================================================
   RECITATIONS: full-Quran sets (one audio file per surah).
   To add a set, push an object like this:
   {
     id: 'egypt-radio-mujawwad',
     title: 'Egyptian Radio · Mujawwad',
     style: 'Mujawwad', year: '1956', location: 'Cairo, Egypt', source: 'Radio',
     surahs: { 1: 'https://…/001.mp3', 2: 'https://…/002.mp3' }   // surah number → audio URL
   }
   Khatam sets can add: khatam: 'full' | 'rub' | 'nisf' | 'thalatha' | 'thumn' | 'other'
   ========================================================== */
const surahSet=base=>Object.fromEntries(Array.from({length:114},(_,i)=>[i+1,base+String(i+1).padStart(3,"0")+".mp3"]));
const RECITATIONS = [
 {id:"murattal",riwaya:"hafs",kind:"murattal",title:"Hafs · Murattal",titleAr:"حفص · مرتّل",style:"Murattal · Hafs ʿan ʿĀṣim",styleAr:"مرتّل · حفص عن عاصم",source:"mp3quran.net",surahs:surahSet("https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/")},
 {id:"mujawwad",riwaya:"hafs",kind:"mujawwad",title:"Hafs · Mujawwad",titleAr:"حفص · مجوّد",style:"Mujawwad · Hafs ʿan ʿĀṣim",styleAr:"مجوّد · حفص عن عاصم",source:"mp3quran.net",surahs:surahSet("https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/")},
 {id:"warsh",riwaya:"warsh",kind:"murattal",title:"Warsh · Murattal",titleAr:"ورش · مرتّل",style:"Murattal · Warsh ʿan Nāfiʿ",styleAr:"مرتّل · ورش عن نافع",source:"mp3quran.net",surahs:surahSet("https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/")}];
const RIWAYAT=[["hafs","Hafs ʿan ʿĀṣim","حفص عن عاصم"],["warsh","Warsh ʿan Nāfiʿ","ورش عن نافع"]];
/* Collections by area → sections → recordings: [base, file, surahs (ar), surahs (en), year, place (ar), place (en)] */
const EG_BASE={L:"audio/",LV:"https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-live/",RD:"https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/",A:"https://archive.org/download/Tilawat-nadira_Adblbasset-abdssamad_quran/",B:"https://archive.org/download/ComprehensiveLibraryHeritageSheikhAbdulBasitAbdulSamadRecitationsSporadicRadio/",C:"https://archive.org/download/Abdel_Baset_Abd-Samad_uP_bY_mUSLEm/",K:"https://archive.org/download/1115125/",X1:"https://archive.org/download/x1-abdelbasset-orginal-baqaraa-to-hood/",X6:"https://archive.org/download/x6-saff-to-qesar/",X2:"https://archive.org/download/x2-abdelbasset-orginal-yossof-to-kahf_202308/",X3:"https://archive.org/download/x3-mariam-to-forkan/",X4:"https://archive.org/download/x4-shoraa-to-fath/",X5:"https://archive.org/download/x5-hograt-to-hashr_202308/",R:"https://archive.org/download/abdelbassetradiom3raj/",N1:"https://archive.org/download/NawaderGroup-1/",N2:"https://archive.org/download/NawaderGroup-2/",E:"https://archive.org/download/enregistrement_abdelbasset/",I1:"https://archive.org/download/AlmsjedAlaqsa23/",I2:"https://archive.org/download/20231009_20231009_1507/",I3:"https://archive.org/download/28-1-4-5-27-1972/",I4:"https://archive.org/download/wwwwwwwwwwwwwwwwwwwww831_20190831_1217/",I5:"https://archive.org/download/16-4-1960/",I6:"https://archive.org/download/abdulbasit-tilawat-mp3/",I7:"https://archive.org/download/syech-abdul-basit-abdus-samad-surat-ar-rahman-rare-mujawwad-quran/",I8:"https://archive.org/download/ABDELBASET-Live-KANDARY/",I9:"https://archive.org/download/Tilawat-kharijiya_Abdelbassat-abdssamad/",I10:"https://archive.org/download/15611974/",I11:"https://archive.org/download/Various-radio-recitations-by-Sheikh-Abdul-Basit-Abdul-Samad-Part2/",I12:"https://archive.org/download/amrabdelnaser239_gmail_002/",I13:"https://archive.org/download/nordarby_20150910/",I14:"https://archive.org/download/20221230_20221230_2154/",I15:"https://archive.org/download/49-1-11-13-18-1-35-14.05.1980/",I16:"https://archive.org/download/112121211976/",I17:"https://archive.org/download/1964_20250603/",I18:"https://archive.org/download/1960hd.2/",I19:"https://archive.org/download/05-2-1-20-35-31-40-1957/",I20:"https://archive.org/download/09-2-1-18-29-58/",I21:"https://archive.org/download/11811956_201704/",I22:"https://archive.org/download/00200111956/",I23:"https://archive.org/download/1951195/",I24:"https://archive.org/download/5323411962/",I25:"https://archive.org/download/001001126472647/",I26:"https://archive.org/download/nasreddinhoca_live/",I27:"https://archive.org/download/11-4-1-36-49-1964/",I28:"https://archive.org/download/1-17-9-4-1954/",I29:"https://archive.org/download/12-28-2-1-1963/",I30:"https://archive.org/download/amrabdelnaser239_gmail_1978/",I31:"https://archive.org/download/1972_20250602/",I32:"https://archive.org/download/abd-elbaset-abd-alsamed/",I33:"https://archive.org/download/13126472647/",I35:"https://archive.org/download/20221201_20221201_1647/",I36:"https://archive.org/download/02-5-2-183-196/",I37:"https://archive.org/download/1-32-1960/",I38:"https://archive.org/download/1968_20230926/",I39:"https://archive.org/download/253261-15-12-1962-hq/",I40:"https://archive.org/download/42-73-1959-hq/",I41:"https://archive.org/download/20220720_20220720_2357/",I42:"https://archive.org/download/08-5-3-1-21/",I43:"https://archive.org/download/1-33-121-11-959/",I44:"https://archive.org/download/47-14/",I45:"https://archive.org/download/16-01-87/",I46:"https://archive.org/download/2-26-1960/",I47:"https://archive.org/download/47-15-1961/",I48:"https://archive.org/download/06-5-3-72-90/",I49:"https://archive.org/download/20230513_20230513_1207/",I50:"https://archive.org/download/8-10-1964/",I51:"https://archive.org/download/yt-1s.com-hd_202208/",I52:"https://archive.org/download/abdulbasit-south-africa-1966/",I53:"https://archive.org/download/30-01-1987/",I54:"https://archive.org/download/explanation-bukhari-muslim-dr.-abdul-basit-faheem_202212/",I55:"https://archive.org/download/141-155-1955/",I56:"https://archive.org/download/20250601_20250601_1850/",I34:"https://archive.org/download/amrabdelnaser239_gmail_112/"};
const rt=r=>r?(S.lang==="ar"&&r.titleAr?r.titleAr:r.title):"";
const rs=r=>r?(S.lang==="ar"&&r.styleAr?r.styleAr:r.style):"";

/* background colours: [id, dark bg, bg2, card, card2, light bg, bg2, card, card2]; vibrant tones; gold accents stay the same */
const BGS = [
 ["green","#092014","#0d281b","#133021","#193728","#c8efdb","#b1e7cc","#edfaf4","#d9f4e7"],
 ["teal","#092020","#0d2828","#133030","#193737","#c8efef","#b1e7e7","#edfafa","#d9f4f4"],
 ["ocean","#091720","#0d1e28","#132530","#192c37","#c8e1ef","#b1d3e7","#edf5fa","#d9eaf4"],
 ["blue","#071421","#0b1a2a","#102032","#162639","#c7daf0","#b0cae8","#ecf3fb","#d9e6f5"],
 ["navy","#050b24","#09102d","#0d1535","#131b3c","#c6cef1","#afbae9","#eceffb","#d8def5"],
 ["indigo","#0b0920","#100d28","#151330","#1b1937","#cbc8ef","#b6b1e7","#eeedfa","#dcd9f4"],
 ["purple","#150920","#1c0d28","#221330","#291937","#ddc8ef","#ceb1e7","#f4edfa","#e8d9f4"],
 ["plum","#200920","#280d28","#301330","#371937","#efc8ef","#e7b1e7","#faedfa","#f4d9f4"],
 ["rose","#200914","#280d1b","#301321","#371928","#efc8db","#e7b1cc","#faedf4","#f4d9e7"],
 ["burgundy","#20090d","#280d12","#301317","#37191e","#efc8ce","#e7b1ba","#faedef","#f4d9de"],
 ["terracotta","#200e09","#28140d","#301913","#372019","#efd1c8","#e7beb1","#faf0ed","#f4e0d9"],
 ["brown","#201409","#281b0d","#302113","#372819","#efdbc8","#e7ccb1","#faf4ed","#f4e7d9"],
 ["olive","#1d2009","#25280d","#2c3013","#333719","#eaefc8","#dfe7b1","#f9faed","#f1f4d9"],
 ["black","#141414","#1b1b1b","#212121","#282828","#dbdbdb","#cccccc","#f4f4f4","#e7e7e7"]];
