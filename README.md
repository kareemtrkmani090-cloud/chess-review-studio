# Chess Review Studio 1.0 — Project build

واجهة ويب لتحليل مباريات PGN محلياً في المتصفح باستخدام Stockfish 19 Lite Single-threaded.

## التشغيل
- Node.js 20 أو أحدث.
- `npm install`
- `npm run check` لفحص صياغة JavaScript.
- `npm run dev`
- للنشر كـ Static Site: Build command `npm install && npm run build`، وPublish directory `dist`.

## الوظائف
- استيراد PGN من ملف أو لصق النص، بما في ذلك وضعيات البداية المخصصة المدعومة عبر FEN/SetUp.
- رقعة شطرنج والتنقل بين النقلات وتدويرها واختصارات الأسهم.
- Stockfish 19 Web Worker، تحليل MultiPV قبل وبعد النقلة، مستويات عمق متعددة، وإيقاف التحليل.
- أفضل نقلة وخط رئيسي وأزرار Best / Show / Retry وتلميح وإظهار الحل.
- تصنيفات Best / Excellent / Good / Inaccuracy / Mistake / Blunder مع قواعد تجريبية خاصة لـ Brilliant / Great / Tricky / Book / Miss.
- شريط أفضلية بجانب الرقعة، رسم بياني للتقييم، ملخص الافتتاحية، تقسيم مراحل المباراة، لحظات حرجة قابلة للنقر، وتصدير PGN مع تعليقات.
- مؤشر تقييم أداء تجريبي يستفيد من Elo الموجود في ترويسة PGN؛ ليس Game Rating الرسمي.
- التحليل محلي داخل المتصفح؛ لا حسابات ولا رفع للمباراة إلى خادم.

## حدود الدقة بوضوح
هذا مشروع مستقل يحاكي تجربة Game Review ولا ينسخ خوارزميات Chess.com الخاصة. تصنيف النقلات يعتمد نموذج Expected-Points تقريبي وقواعد heuristics، وBook من مجموعة افتتاحيات مضمنة صغيرة، وTricky/Brilliant/Great/Miss استدلالات وليست مطابقة للنظام الرسمي. رقم Accuracy هو مؤشر محلي تقريبي وليس CAPS2، ولا يتم تقديم Game Rating مزيف. لا يمكن ضمان تطابق النتائج 1:1 مع Chess.com.

## المحرك والترخيص
حزمة `stockfish@19.0.2` تُنسخ تلقائياً إلى `public/engine` بواسطة postinstall. نستخدم نسخة Lite single-threaded (نحو 1.7MB WASM) لتعمل على الاستضافات الثابتة دون COOP/COEP. Stockfish.js مرخص GPL-3.0؛ راجع `Copying.txt` المرفق مع الحزمة واحتفظ بإشعارات الترخيص عند النشر.
