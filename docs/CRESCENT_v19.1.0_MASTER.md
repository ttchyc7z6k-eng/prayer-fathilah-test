# الصلاة وفضيلتها — الاستهلال v19.1.0 — سجل المواصفات المعتمدة
تاريخ الأساس: 20 ديسمبر 2026. مصدر التعديل: قرارات صاحب المشروع في المحادثة. **الفرع تجريبي، ولا يجوز دمجه في main أو نشره إلى Netlify قبل الاختبار والموافقة.**

## البنية والتنقل
- ستة تبويبات ثابتة في الأسفل: المواقيت، التقويم، القبلة، الإعدادات، عن التطبيق، الاستهلال.
- الحفاظ على تطبيق الصلاة الأصلي وعدم تغيير حساباته أو أصواته أو تحذيراته.
- محرك الاستهلال منفصل برمجيًا؛ التحميل عند الطلب قدر الإمكان.
- التطبيق يفتح **آخر تبويب تم استعماله** حتى بعد الإغلاق وإعادة الفتح؛ عند الاستخدام الأول: المواقيت. القرار الأخير ينسخ أي تعليمات سابقة تخص أولوية الصلاة.
- لغتان عربي/إنجليزي، اتجاه RTL/LTR، الوضعان الليلي والنهاري.

## تقويم الاستهلال وصفحة اليوم
- التقويم الهجري المصحح مشترك مع الرزنامة العامة، الشهر يبدأ باليوم 1 من أعلى اليمين بالعربية، وترتيب الأيام صحيح.
- لكل يوم: الطور **عند الغروب المحلي** ولو غرب القمر قبله، واليوم الهجري والميلادي. شريط لون عند أيام الاستهلال، وإطار ذهبي لليوم الحالي.
- عند الضغط: الهجري والميلادي ويوم الأسبوع، الموقع، الرسم الحقيقي للطور، التقييم الفلكي والطقس والإجمالي، الأيام السابق/التالي.
- أكورديونات مغلقة افتراضيًا مع السماح بفتح أكثر من واحد: (1) المواقيت الفلكية (2) معايير الرؤية العشرة (3) موقع الشمس والقمر بالنسبة للأفق (4) خريطة الرؤية العالمية (5) شرح المعايير والألوان (6) تعديل بداية الشهر الهجري (7) إعدادات الاستهلال.
- رسم ديناميكي للأفق وارتفاع الشمس والقمر والاستطالة الحقيقية وARCV واتجاهي السمت وDAZ وعرض الهلال واتجاه القرنين. إشارة واضحة إلى المبالغة البصرية في المقاييس عند الحاجة.
- خريطة **فلكية فقط**: القارات والحدود، خطوط العرض والطول، 1° عالميًا و0.25° إقليميًا، انتقال/تكبير ونقطة المستخدم والضغط على أي موقع للتفاصيل، دون وضع جوي للخريطة.

## عشر بطاقات متساوية
- رسومات SVG ديناميكية **على واجهة البطاقات** مستوحاة من الثماني صور التي قدمها المستخدم + رسمان لعمر الهلال والارتفاع.
- العمر، المكث، الاستطالة، الإضاءة، عرض الهلال، فرق الارتفاع ARCV، ارتفاع الهلال، فرق السمت DAZ، الغطاء السحابي، الرؤية الأفقية.
- لكل بطاقة قيمة وتصنيف لوني موحد؛ الضغط يعرض شرحًا علميًا، الحد المعتاد والقياسي الموثق والمصدر.
- الرؤية **بالعين المجردة فقط**، ولا درجات للتلسكوبات أو المناظير.

## الألوان
#006b30 «ممكن جدًا» 90–100
#269b38 «ممكن» 75–<90
#91cf65 «ممكن بصعوبة» 50–<75
#f1d34c «متعذر غالبًا» 35–<50
#e6a323 «متعذر» 20–<35
#ed792b «متعذر جدًا» 1–<20
#df3030 «مستحيل» <1؛ رمادي #8b949e عند نقص البيانات.
الأرقام مؤشرات نموذجية تقديرية **وليست احتمالًا معايرًا إحصائيًا**؛ 0 صلب للمانع المحقق، أما المستحيل <1 في النموذج فليس استحالة رياضية مادية بالضرورة.

## المحرك الفلكي
- وقت أفضل رصد محلي؛ العصر الاستهلالي عند الغروب؛ الاقتران الجغرافي geocentric.
- أوزان التقييم الفلكي: عرض الهلال 25%، ARCV 25%، المكث 20%، العمر 20%، الارتفاع 10%.
- F = 60% من المتوسط المرجح + 40% من أضعف معيار من الخمسة؛ تطبق الحدود الفردية والسقف المشترك ARCV × العرض، ولا تُسحب نتيجة الجميع آليًا إلى لون الأضعف.
- العمر بالساعة عند أفضل وقت: ≥36 أخضر داكن، 30–<36 أخضر، 24–<30 أخضر فاتح، 21–<24 أصفر سقف89، 18–<21 كهرماني سقف49، 15–<18 برتقالي سقف19، <15 أحمر سقف0.9.
- المكث بالدقائق: ≥60 داكن، 50–<60 أخضر، 40–<50 فاتح، 35–<40 أصفر سقف89، 29–<35 كهرماني سقف49، 20–<29 برتقالي سقف19، 0–<20 أحمر سقف0.9، ≤0 صفر.
- العرض بالدقيقة القوسية: ≥.50 داكن، .33–<.50 أخضر، .20–<.33 فاتح، .17–<.20 أصفر سقف89، .137–<.17 كهرماني سقف49، .10–<.137 برتقالي سقف19، <.10 أحمر سقف0.9.
- الإضاءة تقارن بحدود العرض المقابلة مع القطر الزاوي الفعلي، **وزنها صفر** ودون سقف منفصل.
- ARCV درجات: ≥15 داكن، 12–<15 أخضر، 10–<12 فاتح، 8–<10 أصفر، 6–<8 كهرماني، 4–<6 برتقالي، <4 أحمر. السقف المشترك ARCV بالصفوف 15،12،10،8،6،4؛ والعرض بالأعمدة .137،.30،.50،.80: [100,100,100,100]؛ [89,100,100,100]؛ [49,89,100,100]؛ [19,49,89,100]؛ [5,19,49,89]؛ [.9,5,19,49]. استيفاء بين العقد.
- ارتفاع القمر عند غروب الشمس الظاهري: ≥15 داكن، 12–<15 أخضر، 9–<12 فاتح، 7–<9 أصفر، 5–<7 كهرماني سقف89، 3–<5 برتقالي سقف49، 0–<3 أحمر سقف19، غياب كامل القرص فوق الأفق خلال المساء صفر.
- الاستطالة topocentric عند أفضل وقت: أقل من 7° → نتيجة النموذج 0؛ بخلاف ذلك تمرّ دون وزن؛ 7° حد تجريبي لا قانون فيزيائي مطلق.
- DAZ: دون وزن أو سقف، بطاقته رمادية حيادية.

## الطقس
- الغطاء السحابي 60% من تقييم الجو؛ 0 سحب → 100، وأي سحب تمنع «ممكن جدًا»، والمدى 0–20/20–40/40–60/60–80/80–100 بتدرج واضح؛ >80 سقف تنازلي 52→5، وعدم اعتبار التوقع 100% غطاء مانعًا قطعيًا.
- الرؤية الأفقية 40% من تقييم الجو: ≥40km داكن، 30–<40 أخضر سقف89، 20–<30 فاتح سقف74، 10–<20 أصفر سقف49، 5–<10 كهرماني سقف34، 1–<5 برتقالي سقف19، <1 أحمر سقف0.9.
- الإجمالي P = F × T/100 مع سقوف الطقس. لا طلبات جوية إلا عند فتح التفصيل/تغيير المكان، وفي أيام الاستهلال القريبة من بداية الشهر؛ البيانات الناقصة رمادية والتقييم الفلكي مستقل. لا خريطة جوية. مصدر بيانات مرخص مع التزام شروطه.
- خيار اعتبار الطقس / عدم اعتباره في **المربع الثاني**، والاعتبار افتراضي. إن كانت بيانات الطقس ناقصة، تظهر النتيجة الفلكية مؤقتًا دون اعتماد إدخال شهر تلقائي استنادًا إلى طقس ناقص.

## بداية الشهر الهجري: أربعة مربعات متساوية
1. **فلكيًا:** الاقتران قبل غروب الشمس وغروب القمر بعدها، دون اشتراط عمر أو استطالة، بتوقيت الموقع المعتمد. تبدأ ليلة الشهر الجديد بعد الغروب، واليوم الميلادي التالي هو اليوم 1.
2. **بالرؤية:** إذا بلغت **51%** على الأقل في أي موقع متحد الأفق مع المستخدم. نطاق ديناميكي ليس دائرة مكانية ثابتة: فرق شروق الشمس ≤5 دقائق، غروبها ≤5، شروق القمر ≤5، غروبه ≤5، المكث ≤3، ارتفاع الهلال ≤1°، الاستطالة ≤0.5°، ARCV ≤1°. خيار احتساب حالة الجو في النسبة النهائية أو تجاهلها، والحالة الأولى افتراضية.
3. **بحسب موقع مكتب السيد السيستاني:** مصدر www.sistani.org؛ توقعات التقويم السنوي ليست إعلانًا نهائيًا؛ التحديث الآلي لا يدّعي تحقق البيان دون دليل مصدر واضح. المرجع الجغرافي المعلن في الموقع النجف الأشرف. المصدر التقني يحتاج اختبارًا فعليًا وخدمة موثوقة قبل التفعيل.
4. **بإدخال يدوي:** استثناء متاح في أي شهر بغض النظر عن تطابق الثلاثة، أولوية مطلقة للشهر المحدد، حفظ سجل التعديلات، لا يزول بفعل تحديث آلي. إذا لم يُدخل المستخدم تعديلًا للشهر التالي يستمر التقويم طبيعيًا.
- عند تطابق مخرجات الثلاثة الأولى وتوفر البيانات تُحدّث الرزنامة المشتركة تلقائيًا، ما لم يوجد إدخال يدوي للشهر.
- عند اختلافها يُعمل بالخيار المختار؛ ولا يؤدي التطابق إلى تبديل الاختيار الدائم.
- **كل شهر هجري 29 أو 30 يومًا فقط**؛ لا يسمح بتسلسل شهور غير صالح.
- يحافظ على سجل التصحيحات القائمة في v18.7.1 ولا يعيد ضبطها.
- إعدادات الاستهلال مستقلة: استخدام موقع الصلاة (الافتراضي) أو موقع خاص، وإدخال اعتبار الجو افتراضيًا؛ اللغة والمظهر يرثهما من التطبيق.

## About
«الصلاة وفضيلتها» / «إعداد» / «يوسف العبدالمحسن» / «أُعدّ هذا التطبيق بالاستناد إلى عدد من المصادر الشرعية والفلكية والعلمية، وتمت برمجته باستخدام تقنيات الذكاء الاصطناعي.»
الإنجليزية المعادلة؛ دون تغيير التنويه الشرعي المعتمد السابق.

## محاذير التحقق قبل اعتماد الإصدار
- الحاجة لاختبار واقعي لمدخلات العشر درجات وتطابقها مع سجلات رؤية موثقة؛ لا ادعاء أن النموذج «نسبة احتمال» مُعايرة.
- التحقق من التوقيت ومواقيت القمر عند العروض العليا، والتصحيح الانكساري، واحتساب التاريخ المحلي عالميًا.
- الاتفاق على تعريف قابل للتنفيذ لشكل اتحاد الأفق ونقاط مسح المنطقة دون خلط معادلات غير مثبتة.
- متابعة إعلان موقع المكتب **غير مضمونة** دون إثبات إمكانية الوصول البرمجي ومراجعة المصدر.
- إعداد جدول أسبوعي للطقس/الخادم والبيانات المفقودة وضمان 29/30 قبل تفعيل التعديلات التلقائية.
- اختبارات هاتف حقيقية وعروض 320px/390px/768px ودعم offline وسلوك الرجوع بين الصفحات.


## v19.1.1 — approved metric UI
All ten cards equal size; independent detail screens; gold title, contrasting definition, large actual value right and status left in Arabic, dynamic colour scale and thresholds, return to criteria. Lag diagram half-set Sun at horizon, crescent above, dashed descent. Age timeline; elongation observer rays; illumination phases; width thickness arrow; ARCV vertical difference; altitude horizon angle; DAZ compass; cloud six stages; visibility six landscapes. Use previously supplied drawings as design references. Preserve scoring. Records require verification. Initial implementation committed 5d12b446; visual review pending. Other approved header and time-table corrections remain pending. Netlify unchanged.

### v19.1.1 build 2 feedback
Use Western digits throughout crescent UI in both languages; distinct compact front icons centered and filling cards; uniform status rectangles; smooth crescent geometry; contrasting width measurement lines; relative signed azimuth and altitude for horizon diagrams. Implement compact header and astronomical table (items 1 and 2). Initial changes committed 894cd508, a2162d02, 014a0599, 5a1bca25. Remaining: visual/device verification, true crescent orientation, complete city picker/timezone, refine all front icons and header, verified records. No Netlify deployment.

## v19.3.1 pending release
Approved green palette: very possible #39ef55, possible #25b746, difficult #528347. Apply everywhere including future global map. Percentages match status color, display rounded integers, preserve calculation precision. Restore full detail diagrams on front cards. Pending header duplicate removal, arrow reversal, date right/moon left, visual verification. Arabic calendar month left/day right. Work on isolated branch; no publication until user finishes corrections.

### v19.3.1 build 2
Arabic Hijri dates use Arabic-Indic digits; Gregorian dates and measurements use Western digits. Arabic numeric dates visually year/month/day, day on right. Compact astronomical times, conjunction dates and time on separate lines, remove repeated heading, reverse day arrows, location name inside clickable location button, date right and moon left. Code committed 100787b0; cache 46e6f27d. Browser verification pending. Netlify untouched.

### v19.3.2
All ten metric details in one continuous vertical scroll, opening at selected criterion, sticky back control, restore previous scroll on return. Commits 61e12c91, ea746f99, 9ac6d2d0. Syntax checked; device and Pages deployment verification pending. Netlify unchanged.

### v19.3.3
Crescent tab resets to calendar, compact sticky back without full-width background, metric values match status colors, explicit calendar arrow placement (Arabic next left, previous right; English reverse), restore pageScroll position. Commits 9f1cf142, 6088b8f0, c1d49a06. Syntax checked; device and deployment verification pending. Netlify unchanged.

### v19.3.4
User reported v19.3.3 corrections not visible. Versioned crescent script and matching precache, explicit compact back CSS, metric color priority, explicit calendar direction, weekday above both dates in gold. Repository readback and syntax checks; live browser/device behavior not verified. Netlify unchanged.

### v19.3.5 partial review build
Enlarged Hijri month heading, full color legend and weights, signed azimuth horizon schematic and compass with numeric table. Remaining: exact crescent orientation, complete map, all month-start methods, independent timezone/city picker, verified records, About, lazy loading, weather and scoring audit, actual browser tests. Do not mark complete. Netlify unchanged.
