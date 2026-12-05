import type { ReciterOption, TafsirOption } from '../types/quran';

export const TOTAL_SURAHS = 114;
export const TOTAL_JUZS = 30;
export const TOTAL_PAGES = 604;

export const RECITERS: ReciterOption[] = [
  {
    id: 'ar.alafasy',
    name: 'مشاري راشد العفاسي',
    style: 'مرتل',
    bitrate: 128,
    everyAyahFolder: 'Alafasy_128kbps',
  },
  {
    id: 'ar.husary',
    name: 'محمود خليل الحصري',
    style: 'مرتل',
    bitrate: 128,
    everyAyahFolder: 'Husary_128kbps',
  },
  {
    id: 'ar.minshawi',
    name: 'محمد صديق المنشاوي',
    style: 'مرتل',
    bitrate: 128,
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
  },
  {
    id: 'ar.abdulbasitmurattal',
    name: 'عبد الباسط عبد الصمد',
    style: 'مرتل',
    bitrate: 192,
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
  },
  {
    id: 'ar.mahermuaiqly',
    name: 'ماهر المعيقلي',
    style: 'مرتل',
    bitrate: 128,
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
  },
  {
    id: 'ar.abdurrahmaansudais',
    name: 'عبد الرحمن السديس',
    style: 'مرتل',
    bitrate: 192,
    everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps',
  },
  {
    id: 'ar.saoodshuraym',
    name: 'سعود الشريم',
    style: 'مرتل',
    bitrate: 128,
    everyAyahFolder: 'Saood_ash-Shuraym_128kbps',
  },
  {
    id: 'ar.hudhaify',
    name: 'علي بن عبد الرحمن الحذيفي',
    style: 'مرتل',
    bitrate: 128,
    everyAyahFolder: 'Hudhaify_128kbps',
  },
  {
    id: 'ar.shaatree',
    name: 'أبو بكر الشاطري',
    style: 'مرتل',
    bitrate: 128,
    everyAyahFolder: 'Abu_Bakr_Ash-Shaatree_128kbps',
  },
  {
    id: 'ar.muhammadayyoub',
    name: 'محمد أيوب',
    style: 'مرتل',
    bitrate: 128,
    everyAyahFolder: 'Muhammad_Ayyoub_128kbps',
  },
];

export const TAFSIR_EDITIONS: TafsirOption[] = [
  {
    id: 'ar.muyassar',
    name: 'التفسير الميسر',
    description: 'تفسير موجز ومبسط لمعاني الآيات بأسلوب واضح وميسر.',
  },
  {
    id: 'ar.jalalayn',
    name: 'تفسير الجلالين',
    description: 'تفسير مختصر محرر للجلالين المحلي والسيوطي.',
  },
  {
    id: 'ar.waseet',
    name: 'التفسير الوسيط',
    description: 'بيان واضح لمعاني القرآن الكريم وربط السياق.',
  },
  {
    id: 'ar.qurtubi',
    name: 'تفسير القرطبي',
    description: 'الجامع لأحكام القرآن الكريم وبيان المعاني.',
  },
  {
    id: 'ar.baghawi',
    name: 'تفسير البغوي',
    description: 'معالم التنزيل في التفسير بالمأثور.',
  },
];

export interface JuzInfo {
  number: number;
  name: string;
  startPage: number;
  startSurah: string;
}

export const JUZ_LIST: JuzInfo[] = [
  { number: 1, name: 'الجزء الأول — ألم', startPage: 1, startSurah: 'الفاتحة' },
  { number: 2, name: 'الجزء الثاني — سيقول', startPage: 22, startSurah: 'البقرة' },
  { number: 3, name: 'الجزء الثالث — تلك الرسل', startPage: 42, startSurah: 'البقرة' },
  { number: 4, name: 'الجزء الرابع — لن تنالوا', startPage: 62, startSurah: 'آل عمران' },
  { number: 5, name: 'الجزء الخامس — والمحصنات', startPage: 82, startSurah: 'النساء' },
  { number: 6, name: 'الجزء السادس — لا يحب الله', startPage: 102, startSurah: 'النساء' },
  { number: 7, name: 'الجزء السابع — وإذا سمعوا', startPage: 121, startSurah: 'المائدة' },
  { number: 8, name: 'الجزء الثامن — ولو أننا', startPage: 142, startSurah: 'الأنعام' },
  { number: 9, name: 'الجزء التاسع — قال الملأ', startPage: 162, startSurah: 'الأعراف' },
  { number: 10, name: 'الجزء العاشر — واعلموا', startPage: 182, startSurah: 'الأنفال' },
  { number: 11, name: 'الجزء الحادي عشر — يعتذرون', startPage: 201, startSurah: 'التوبة' },
  { number: 12, name: 'الجزء الثاني عشر — وما من دابة', startPage: 222, startSurah: 'هود' },
  { number: 13, name: 'الجزء الثالث عشر — وما أبرئ', startPage: 242, startSurah: 'يوسف' },
  { number: 14, name: 'الجزء الرابع عشر — ربما', startPage: 262, startSurah: 'الحجر' },
  { number: 15, name: 'الجزء الخامس عشر — سبحان الذي', startPage: 282, startSurah: 'الإسراء' },
  { number: 16, name: 'الجزء السادس عشر — قال ألم', startPage: 302, startSurah: 'الكهف' },
  { number: 17, name: 'الجزء السابع عشر — اقترب', startPage: 322, startSurah: 'الأنبياء' },
  { number: 18, name: 'الجزء الثامن عشر — قد أفلح', startPage: 342, startSurah: 'المؤمنون' },
  { number: 19, name: 'الجزء التاسع عشر — وقال الذين', startPage: 362, startSurah: 'الفرقان' },
  { number: 20, name: 'الجزء العشرون — أمن خلق', startPage: 382, startSurah: 'النمل' },
  { number: 21, name: 'الجزء الحادي والعشرون — اتل ما أوحي', startPage: 402, startSurah: 'العنكبوت' },
  { number: 22, name: 'الجزء الثاني والعشرون — ومن يقنت', startPage: 422, startSurah: 'الأحزاب' },
  { number: 23, name: 'الجزء الثالث والعشرون — وما لي', startPage: 442, startSurah: 'يس' },
  { number: 24, name: 'الجزء الرابع والعشرون — فمن أظلم', startPage: 462, startSurah: 'الزمر' },
  { number: 25, name: 'الجزء الخامس والعشرون — إليه يرد', startPage: 482, startSurah: 'فصلت' },
  { number: 26, name: 'الجزء السادس والعشرون — حم', startPage: 502, startSurah: 'الأحقاف' },
  { number: 27, name: 'الجزء السابع والعشرون — قال فما خطبكم', startPage: 522, startSurah: 'الذاريات' },
  { number: 28, name: 'الجزء الثامن والعشرون — قد سمع', startPage: 542, startSurah: 'المجادلة' },
  { number: 29, name: 'الجزء التاسع والعشرون — تبارك الذي', startPage: 562, startSurah: 'الملك' },
  { number: 30, name: 'الجزء الثلاثون — عم', startPage: 582, startSurah: 'النبأ' },
];

export function toArabicIndic(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}
