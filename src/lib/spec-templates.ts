import type { LocalizedText, SpecTemplateKey } from '@/types/domain'

/**
 * Category-specific specification templates. Only the relevant fields are
 * offered per category; none are mandatory. `filterable` specs appear in
 * the catalog filters, `comparable` ones in the comparison table.
 */
export interface SpecField {
  key: string
  label: LocalizedText
  placeholder?: string
  filterable?: boolean
  comparable?: boolean
}

const f = (key: string, fr: string, ar: string, opts: Partial<SpecField> = {}): SpecField => ({
  key,
  label: { fr, ar },
  ...opts,
})

export const SPEC_TEMPLATES: Record<SpecTemplateKey, SpecField[]> = {
  computer: [
    f('cpu', 'Processeur', 'المعالج', { placeholder: 'Intel Core i7-1255U', comparable: true }),
    f('cpu_generation', 'Génération du processeur', 'جيل المعالج', {
      placeholder: '12e génération',
      filterable: true,
      comparable: true,
    }),
    f('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', {
      placeholder: '16 Go',
      filterable: true,
      comparable: true,
    }),
    f('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', { placeholder: 'DDR4', comparable: true }),
    f('ssd', 'Stockage SSD', 'تخزين SSD', { placeholder: '512 Go NVMe', filterable: true, comparable: true }),
    f('hdd', 'Stockage HDD', 'تخزين HDD', { placeholder: '1 To', comparable: true }),
    f('gpu', 'Carte graphique', 'بطاقة الرسومات', {
      placeholder: 'NVIDIA RTX 4060 8 Go',
      filterable: true,
      comparable: true,
    }),
    f('screen_size', "Taille de l'écran", 'حجم الشاشة', {
      placeholder: '15,6"',
      filterable: true,
      comparable: true,
    }),
    f('resolution', 'Résolution', 'الدقة', { placeholder: '1920 × 1080 (Full HD)', comparable: true }),
    f('refresh_rate', 'Taux de rafraîchissement', 'معدل التحديث', {
      placeholder: '144 Hz',
      comparable: true,
    }),
    f('os', "Système d'exploitation", 'نظام التشغيل', { placeholder: 'Windows 11 Pro', comparable: true }),
    f('battery', 'État de la batterie', 'حالة البطارية', { placeholder: 'Bon état', comparable: true }),
    f('connectivity', 'Connectivité', 'الاتصال', {
      placeholder: 'Wi-Fi 6, Bluetooth 5.2, USB-C',
      comparable: true,
    }),
    f('weight', 'Poids', 'الوزن', { placeholder: '1,7 kg', comparable: true }),
  ],
  charger: [
    f('voltage', 'Tension', 'الجهد', { placeholder: '19,5 V', filterable: true, comparable: true }),
    f('amperage', 'Intensité', 'شدة التيار', { placeholder: '3,34 A', comparable: true }),
    f('wattage', 'Puissance', 'القدرة', { placeholder: '65 W', filterable: true, comparable: true }),
    f('connector', 'Type de connecteur', 'نوع الموصل', {
      placeholder: '7,4 × 5,0 mm',
      filterable: true,
      comparable: true,
    }),
    f('compatibility', 'Marques et appareils compatibles', 'العلامات والأجهزة المتوافقة', {
      placeholder: 'Dell Latitude, Inspiron…',
      comparable: true,
    }),
  ],
  component: [
    f('model', 'Modèle', 'الموديل', { comparable: true }),
    f('capacity', 'Capacité', 'السعة', { filterable: true, comparable: true }),
    f('interface', 'Interface / Socket', 'الواجهة / المقبس', { filterable: true, comparable: true }),
    f('speed', 'Fréquence / Vitesse', 'التردد / السرعة', { comparable: true }),
    f('form_factor', 'Format', 'الحجم', { comparable: true }),
  ],
  screen: [
    f('screen_size', 'Taille', 'الحجم', { filterable: true, comparable: true }),
    f('resolution', 'Résolution', 'الدقة', { filterable: true, comparable: true }),
    f('refresh_rate', 'Taux de rafraîchissement', 'معدل التحديث', { filterable: true, comparable: true }),
    f('panel', 'Type de dalle', 'نوع اللوحة', { placeholder: 'IPS', comparable: true }),
    f('ports', 'Connectique', 'المنافذ', { placeholder: 'HDMI, DisplayPort', comparable: true }),
  ],
  camera: [
    f('resolution', 'Résolution', 'الدقة', { placeholder: '4 MP', filterable: true, comparable: true }),
    f('night_vision', 'Vision nocturne', 'الرؤية الليلية', { comparable: true }),
    f('connectivity', 'Connectivité', 'الاتصال', {
      placeholder: 'Wi-Fi / PoE',
      filterable: true,
      comparable: true,
    }),
    f('storage', 'Stockage', 'التخزين', { comparable: true }),
    f('weatherproof', 'Étanchéité', 'مقاومة الماء', { placeholder: 'IP66', comparable: true }),
  ],
  generic: [
    f('model', 'Modèle', 'الموديل', { comparable: true }),
    f('color', 'Couleur', 'اللون', { comparable: true }),
  ],
}

export function specFieldsFor(template: SpecTemplateKey): SpecField[] {
  return SPEC_TEMPLATES[template] ?? SPEC_TEMPLATES.generic
}

export const FILTERABLE_SPEC_KEYS = new Set(
  Object.values(SPEC_TEMPLATES)
    .flat()
    .filter((s) => s.filterable)
    .map((s) => s.key),
)
