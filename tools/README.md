# أدوات تدقيق النص القرآني

المرجع: `quran_cache.json`، وهو نص Tanzil «quran-uthmani» برواية حفص على ترقيم مصحف المدينة.

البيانات في `data/surahs.json` (تقرؤها الأدوات وتكتبها عبر `tools/data-store.js`).
لإعادة السلسلة كلها من البيانات الأصلية، بهذا الترتيب:

```powershell
git show 207058a:index.html > old.html
node tools/data-store.js --from-html old.html
node tools/fix-rasm.js        # يحوّل الرسم الإملائي إلى العثماني كلمةً كلمة، ويصحح نطاق الآية
node tools/regen-verses.js    # يعيد بناء ما بقي من المصحف، ويصحح الأخطاء اللفظية والإحالات الخاطئة
node tools/manual-fixes.js    # تصحيحات راجعناها يدوياً، وكل تصحيح يوقف السكربت إن لم يجد موضعه
node tools/manual-verses.js   # 49 آية أعيد بناؤها يدوياً بنطاقها الصحيح بعد مراجعة المالك
node tools/rewrite-clusters.js # إعادة صياغة شرح المجموعات التي بُني شرحها على نص خاطئ
node tools/apply-quote-fixes.js # 56 اقتباساً في الشرح تُطابَق بالمصحف (quote-fixes.json ثابت: لا تُعِد توليده هنا)
node tools/rebuild-mnemonics.js # ضابط نثري دقيق بدل الأبيات التي تقتبس بغير لفظ المصحف
node tools/strip-attributions.js # حذف نسبة الشرح إلى العلماء («قال الكرماني…»): لم تُوثَّق بالكتب
node tools/apply-attribution-manual.js # 54 حذفاً صيغ يدوياً حيث لا تكفي القواعد (attributions-manual.json)
node tools/classify.js        # تصنيف كل موضع: نوع الفرق (types) ومكانه (location)، من نص الآيات
node tools/fix-meta.js        # يعيد حساب الصفحة والجزء والحزب والربع لكل آية
node tools/apply-tawjih-review.js # مراجعة التوجيه آلياً (tools/tawjih-review/*.output.json): التصحيحات، وحالة «روجع آلياً» أو «يحتاج مراجعة عالم»
node tools/review-report.js   # يكتب docs/review/quran-text-review.md
```

للتحقق المستقل: `node tools/verify-rasm-diff.js <نسخة-قديمة-من-index.html>`

## فحص الاقتباسات في الشرح

```powershell
node tools/check-quotes.js        # يكتب quotes-report.json: found / near / notFound
node tools/propose-quote-fixes.js  # مقترحات للمراجعة فقط، يكتب فوق quote-fixes.json (احفظه أولاً)
```

# فهرس كتب المتشابه ومقارنته بالبرنامج (`tools/books/`)

```powershell
sh tools/books/fetch-books.sh       # ينزّل نصوص الكتب من OpenITI (عن الشاملة) إلى tools/books/cache
node tools/books/build-index.js     # يكتب data/books/index.json: كل مسألة بنصها الحرفي وآياتها وصفحتها
node tools/books/compare.js         # يكتب data/books/comparison.json و docs/research/books-vs-app.md
```

الكتب: الكرماني وابن جماعة (من فهرسة تطبيق «نور» المراجَعة، `data/books/kirmani-ibnjamaa.json`)، والإسكافي، والكسائي، والسخاوي.
كل مسألة تحمل `rule` يبيّن كيف حُدّدت آيتها، و`review: true` لما حُدّد بالبحث عن اللفظ لا برقم المحقق.

### بناء سورة من الكتب

```powershell
node tools/books/build-surah.js 2   # يستبدل مواضع البقرة في data/surahs.json بمواضع مبنية من الكتب، ويكتب docs/review/baqarah-from-books.md
```

- كل بطاقة مصدر فيها نص الكتاب بحروفه (`verbatim: true`) مع الجزء والصفحة، وما حُدّد موضعه بالبحث عن اللفظ يحمل `placementReview`.
- تلوين الفرق ونوعه (`typesComputed: true`) محسوبان من نص المصحف في `tools/books/verse-diff.js`.
- ابن الزبير وزكريا الأنصاري من صفحات الشاملة في `tools/books/cache/pages/` (البقرة إلى الأعراف فقط حاليًّا).
