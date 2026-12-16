/* Quran reference data: surah names and verse counts, Al-Fatihah text, first page of each surah and juz */
const SURAHS = [
["الفاتحة","Al-Fātiḥah",7],["البقرة","Al-Baqarah",286],["آل عمران","Āl ʿImrān",200],["النساء","An-Nisāʾ",176],["المائدة","Al-Māʾidah",120],["الأنعام","Al-Anʿām",165],["الأعراف","Al-Aʿrāf",206],["الأنفال","Al-Anfāl",75],["التوبة","At-Tawbah",129],["يونس","Yūnus",109],
["هود","Hūd",123],["يوسف","Yūsuf",111],["الرعد","Ar-Raʿd",43],["إبراهيم","Ibrāhīm",52],["الحجر","Al-Ḥijr",99],["النحل","An-Naḥl",128],["الإسراء","Al-Isrāʾ",111],["الكهف","Al-Kahf",110],["مريم","Maryam",98],["طه","Ṭā Hā",135],
["الأنبياء","Al-Anbiyāʾ",112],["الحج","Al-Ḥajj",78],["المؤمنون","Al-Muʾminūn",118],["النور","An-Nūr",64],["الفرقان","Al-Furqān",77],["الشعراء","Ash-Shuʿarāʾ",227],["النمل","An-Naml",93],["القصص","Al-Qaṣaṣ",88],["العنكبوت","Al-ʿAnkabūt",69],["الروم","Ar-Rūm",60],
["لقمان","Luqmān",34],["السجدة","As-Sajdah",30],["الأحزاب","Al-Aḥzāb",73],["سبأ","Sabaʾ",54],["فاطر","Fāṭir",45],["يس","Yā Sīn",83],["الصافات","Aṣ-Ṣāffāt",182],["ص","Ṣād",88],["الزمر","Az-Zumar",75],["غافر","Ghāfir",85],
["فصلت","Fuṣṣilat",54],["الشورى","Ash-Shūrā",53],["الزخرف","Az-Zukhruf",89],["الدخان","Ad-Dukhān",59],["الجاثية","Al-Jāthiyah",37],["الأحقاف","Al-Aḥqāf",35],["محمد","Muḥammad",38],["الفتح","Al-Fatḥ",29],["الحجرات","Al-Ḥujurāt",18],["ق","Qāf",45],
["الذاريات","Adh-Dhāriyāt",60],["الطور","Aṭ-Ṭūr",49],["النجم","An-Najm",62],["القمر","Al-Qamar",55],["الرحمن","Ar-Raḥmān",78],["الواقعة","Al-Wāqiʿah",96],["الحديد","Al-Ḥadīd",29],["المجادلة","Al-Mujādilah",22],["الحشر","Al-Ḥashr",24],["الممتحنة","Al-Mumtaḥanah",13],
["الصف","Aṣ-Ṣaff",14],["الجمعة","Al-Jumuʿah",11],["المنافقون","Al-Munāfiqūn",11],["التغابن","At-Taghābun",18],["الطلاق","Aṭ-Ṭalāq",12],["التحريم","At-Taḥrīm",12],["الملك","Al-Mulk",30],["القلم","Al-Qalam",52],["الحاقة","Al-Ḥāqqah",52],["المعارج","Al-Maʿārij",44],
["نوح","Nūḥ",28],["الجن","Al-Jinn",28],["المزمل","Al-Muzzammil",20],["المدثر","Al-Muddaththir",56],["القيامة","Al-Qiyāmah",40],["الإنسان","Al-Insān",31],["المرسلات","Al-Mursalāt",50],["النبأ","An-Nabaʾ",40],["النازعات","An-Nāziʿāt",46],["عبس","ʿAbasa",42],
["التكوير","At-Takwīr",29],["الانفطار","Al-Infiṭār",19],["المطففين","Al-Muṭaffifīn",36],["الانشقاق","Al-Inshiqāq",25],["البروج","Al-Burūj",22],["الطارق","Aṭ-Ṭāriq",17],["الأعلى","Al-Aʿlā",19],["الغاشية","Al-Ghāshiyah",26],["الفجر","Al-Fajr",30],["البلد","Al-Balad",20],
["الشمس","Ash-Shams",15],["الليل","Al-Layl",21],["الضحى","Aḍ-Ḍuḥā",11],["الشرح","Ash-Sharḥ",8],["التين","At-Tīn",8],["العلق","Al-ʿAlaq",19],["القدر","Al-Qadr",5],["البينة","Al-Bayyinah",8],["الزلزلة","Az-Zalzalah",8],["العاديات","Al-ʿĀdiyāt",11],
["القارعة","Al-Qāriʿah",11],["التكاثر","At-Takāthur",8],["العصر","Al-ʿAṣr",3],["الهمزة","Al-Humazah",9],["الفيل","Al-Fīl",5],["قريش","Quraysh",4],["الماعون","Al-Māʿūn",7],["الكوثر","Al-Kawthar",3],["الكافرون","Al-Kāfirūn",6],["النصر","An-Naṣr",3],
["المسد","Al-Masad",5],["الإخلاص","Al-Ikhlāṣ",4],["الفلق","Al-Falaq",5],["الناس","An-Nās",6]];

/* Al-Fātiḥah: Arabic text + English translation (Sahih International) */
const FATIHA = [
["بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ","In the name of Allah, the Entirely Merciful, the Especially Merciful."],
["ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ","[All] praise is [due] to Allah, Lord of the worlds –"],
["ٱلرَّحْمَٰنِ ٱلرَّحِيمِ","The Entirely Merciful, the Especially Merciful,"],
["مَٰلِكِ يَوْمِ ٱلدِّينِ","Sovereign of the Day of Recompense."],
["إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ","It is You we worship and You we ask for help."],
["ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ","Guide us to the straight path –"],
["صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ","The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray."]];

const SURAH_PAGE=[1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312, 322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458, 467, 477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549, 551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580, 582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597, 598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604];
const JUZ_PAGE=[1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];

/* The Quran text (data/quran-uthmani.txt and quran-json) uses the King Fahd Complex's own codes for the
   "open" tanween marks (U+0657, U+065E, U+0656). The app shows it in the Complex's Uthmanic Hafs font, which
   draws those codes correctly, so the text is shown as it is (qFix). Text copied out of the app is changed to
   the standard codes for these marks (qStd), so other apps and fonts show them correctly too. */
const qFix=s=>String(s||"");
const qStd=s=>String(s||"").replace(/\u0657/g,"\u08F0").replace(/\u065E/g,"\u08F1").replace(/\u0656/g,"\u08F2");
try{document.fonts.load("20px 'Uthmanic Hafs'")}catch(e){}
