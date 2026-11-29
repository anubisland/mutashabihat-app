# أدوات تدقيق النص القرآني

المرجع: `quran_cache.json`، وهو نص Tanzil «quran-uthmani» برواية حفص على ترقيم مصحف المدينة.

التشغيل بهذا الترتيب، بدءاً من `index.html` الأصلي:

```powershell
node tools/fix-rasm.js        # يحوّل الرسم الإملائي إلى العثماني كلمةً كلمة، ويصحح نطاق الآية
node tools/regen-verses.js    # يعيد بناء ما بقي من المصحف، ويصحح الأخطاء اللفظية والإحالات الخاطئة
node tools/manual-fixes.js    # تصحيحات راجعناها يدوياً، وكل تصحيح يوقف السكربت إن لم يجد موضعه
node tools/fix-meta.js        # يعيد حساب الصفحة والجزء والحزب والربع لكل آية
node tools/review-report.js   # يكتب docs/review/quran-text-review.md
```

للتحقق المستقل: `node tools/verify-rasm-diff.js <نسخة-قديمة-من-index.html>`
