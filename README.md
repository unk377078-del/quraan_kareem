# ختمة ومراجعة

موقع ويب خيري مفتوح للقرآن الكريم، يجمع بين القراءة المريحة للعين، التلاوة الصوتية المتواصلة مع تكرار الآيات، التفسير العربي الموثوق، ومتتبع عملي للورد اليومي والختمة والمراجعة مع حفظ محلي فوري عبر `localStorage`.

## التقنيات المستخدمة
- **React 19 + TypeScript + Vite**
- **React Router** للتنقل السلس مع تهيئة SPA كاملة لكل من **Vercel** (`vercel.json`) و **Netlify** (`netlify.toml`, `public/_redirects`).
- **AlQuran Cloud API** للنصوص القرآنية والتفسير (`ar.muyassar`, `ar.jalalayn`, `ar.waseet`, `ar.qurtubi`, `ar.baghawi`).
- **Islamic Network Audio CDN + EveryAyah Fallback** لتشغيل التلاوات الصوتية آية بآية مع التكرار.
- **تخزين مؤقت ذكي (`Caching`)** في الذاكرة و`localStorage` لتسريع التصفح وتقليل استهلاك الشبكة.

## التشغيل المحلي
```bash
npm install
npm run dev
```

## البناء للإنتاج
```bash
npm run build
```
تُخرج ملفات الإنتاج الجاهزة في مجلد `dist/`.
