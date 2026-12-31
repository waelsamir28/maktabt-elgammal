import type { CatalogItem, SystemUser } from '../types/erp';

export const DEFAULT_CATEGORIES: string[] = [
  'الأدوات المدرسية والقرطاسية',
  'خدمات التصوير والطباعة',
  'الملابس الداخلية والجوارب',
  'الشنط والمستلزمات',
  'الهدايا والألعاب',
  'المذكرات',
];

export const DEFAULT_CATALOG_ITEMS: CatalogItem[] = [
  // 1. الأدوات المدرسية والقرطاسية (10)
  {
    id: 'itm_1001',
    barcode: '1001',
    name: 'قلم جاف أزرق فرنساوي',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 7,
    estCost: 4.5,
    isQuickShortcut: true,
  },
  {
    id: 'itm_1002',
    barcode: '1002',
    name: 'قلم رصاص HB خشب',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 5,
    estCost: 3,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1003',
    barcode: '1003',
    name: 'أستيكة بيضاء فابر كاستل',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 8,
    estCost: 5,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1004',
    barcode: '1004',
    name: 'براية معدن بفتحة واحدة',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 10,
    estCost: 6,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1005',
    barcode: '1005',
    name: 'كراسة مسطرة 60 ورقة',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 15,
    estCost: 10.5,
    isQuickShortcut: true,
  },
  {
    id: 'itm_1006',
    barcode: '1006',
    name: 'كشكول سلك 100 ورقة A4',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 35,
    estCost: 24,
    isQuickShortcut: true,
  },
  {
    id: 'itm_1007',
    barcode: '1007',
    name: 'مسطرة بلاستيك مرنة 30 سم',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 12,
    estCost: 7.5,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1008',
    barcode: '1008',
    name: 'مقلمة قماش بسوستة',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 45,
    estCost: 30,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1009',
    barcode: '1009',
    name: 'علبة ألوان خشب 12 لون',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 40,
    estCost: 28,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1010',
    barcode: '1010',
    name: 'ملف كبسولة شفاف A4',
    category: 'الأدوات المدرسية والقرطاسية',
    salePrice: 10,
    estCost: 6.5,
    isQuickShortcut: false,
  },

  // 2. خدمات التصوير والطباعة (5)
  {
    id: 'itm_1011',
    barcode: '1011',
    name: 'تصوير ورق أبيض وأسود (وجه)',
    category: 'خدمات التصوير والطباعة',
    salePrice: 2,
    estCost: 0.4,
    isQuickShortcut: true,
  },
  {
    id: 'itm_1012',
    barcode: '1012',
    name: 'طباعة ليزر ألوان A4',
    category: 'خدمات التصوير والطباعة',
    salePrice: 10,
    estCost: 2.5,
    isQuickShortcut: true,
  },
  {
    id: 'itm_1013',
    barcode: '1013',
    name: 'تغليف حراري كارنيه / شهادة',
    category: 'خدمات التصوير والطباعة',
    salePrice: 15,
    estCost: 4,
    isQuickShortcut: true,
  },
  {
    id: 'itm_1014',
    barcode: '1014',
    name: 'تكعيب سلك مذكرة',
    category: 'خدمات التصوير والطباعة',
    salePrice: 25,
    estCost: 8,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1015',
    barcode: '1015',
    name: 'سكانر وإرسال ملف PDF',
    category: 'خدمات التصوير والطباعة',
    salePrice: 10,
    estCost: 1,
    isQuickShortcut: false,
  },

  // 3. الملابس الداخلية والجوارب (6)
  {
    id: 'itm_1016',
    barcode: '1016',
    name: 'فانلة قطن رجالي نصف كم',
    category: 'الملابس الداخلية والجوارب',
    salePrice: 110,
    estCost: 80,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1017',
    barcode: '1017',
    name: 'بوكسر قطن مطبوع',
    category: 'الملابس الداخلية والجوارب',
    salePrice: 95,
    estCost: 68,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1018',
    barcode: '1018',
    name: 'شراب قطن رجالي رياضي',
    category: 'الملابس الداخلية والجوارب',
    salePrice: 25,
    estCost: 15,
    isQuickShortcut: true,
  },
  {
    id: 'itm_1019',
    barcode: '1019',
    name: 'شراب أطفال ملون',
    category: 'الملابس الداخلية والجوارب',
    salePrice: 20,
    estCost: 12,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1020',
    barcode: '1020',
    name: 'طقم داخلي أطفال قطن 100%',
    category: 'الملابس الداخلية والجوارب',
    salePrice: 145,
    estCost: 105,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1021',
    barcode: '1021',
    name: 'شراب حريمي قطن قصير',
    category: 'الملابس الداخلية والجوارب',
    salePrice: 22,
    estCost: 13.5,
    isQuickShortcut: false,
  },

  // 4. الشنط والمستلزمات (5)
  {
    id: 'itm_1022',
    barcode: '1022',
    name: 'شنطة ظهر مدرسية مبطنة',
    category: 'الشنط والمستلزمات',
    salePrice: 320,
    estCost: 230,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1023',
    barcode: '1023',
    name: 'لانش بوكس مقسم صحي',
    category: 'الشنط والمستلزمات',
    salePrice: 75,
    estCost: 52,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1024',
    barcode: '1024',
    name: 'زمزمية مياه 600 مل',
    category: 'الشنط والمستلزمات',
    salePrice: 65,
    estCost: 44,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1025',
    barcode: '1025',
    name: 'حافظة نقود جلد عملية',
    category: 'الشنط والمستلزمات',
    salePrice: 90,
    estCost: 60,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1026',
    barcode: '1026',
    name: 'شنطة دروس كروس خفيفة',
    category: 'الشنط والمستلزمات',
    salePrice: 135,
    estCost: 95,
    isQuickShortcut: false,
  },

  // 5. الهدايا والألعاب (4)
  {
    id: 'itm_1027',
    barcode: '1027',
    name: 'علبة هدايا مقاس وسط مزخرفة',
    category: 'الهدايا والألعاب',
    salePrice: 45,
    estCost: 28,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1028',
    barcode: '1028',
    name: 'كارت معايدة فاخر',
    category: 'الهدايا والألعاب',
    salePrice: 15,
    estCost: 8,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1029',
    barcode: '1029',
    name: 'لعبة مكعبات تركيب تعليمية',
    category: 'الهدايا والألعاب',
    salePrice: 120,
    estCost: 82,
    isQuickShortcut: false,
  },
  {
    id: 'itm_1030',
    barcode: '1030',
    name: 'دفتر تلوين للأطفال + ملصقات',
    category: 'الهدايا والألعاب',
    salePrice: 25,
    estCost: 15,
    isQuickShortcut: true,
  },
  ...(() => {
    const series = ['سلاح', 'اضواء'];
    const subjects = ['عربي', 'حساب', 'دين'];
    const grades = [
      'الصف الاول الابتدائي',
      'الصف الثاني الابتدائي',
      'الصف الثالث الابتدائي',
      'الصف الرابع الابتدائي',
      'الصف الخامس الابتدائي',
      'الصف السادس الابتدائي',
    ];
    const items: CatalogItem[] = [];
    let code = 1031;
    for (const ser of series) {
      for (const subj of subjects) {
        for (const grade of grades) {
          const barcode = String(code++);
          items.push({
            id: `itm_memo_${barcode}`,
            barcode,
            name: `مذكرة ${subj} ${ser} ${grade}`,
            category: 'المذكرات',
            salePrice: 0,
            estCost: 0,
            isQuickShortcut: false,
          });
        }
      }
    }
    return items;
  })(),
];

export const DEFAULT_SYSTEM_USERS: SystemUser[] = [
  {
    id: 'usr_admin',
    username: 'admin',
    password: 'admin',
    displayName: 'مدير النظام',
    role: 'manager',
    active: true,
  },
  {
    id: 'usr_cashier',
    username: 'cashier',
    password: '1234',
    displayName: 'كاشير الصالة',
    role: 'cashier',
    active: true,
  },
];
