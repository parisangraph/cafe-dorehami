import type {
  CafeSettings,
  Category,
  Order,
  Product,
  ProductAddon,
  ProductSize,
} from '../types/index.ts';
import { calculateInvoiceTotals, calculateOrderLine } from '../utils/pricing.ts';

const NOW = new Date();
const ISO_NOW = NOW.toISOString();

function daysAgoIso(daysAgo: number, hour: number, minute: number): string {
  const d = new Date(NOW);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const DEFAULT_SETTINGS: CafeSettings = {
  cafeName: 'دورهمی',
  tagline: 'قهوه، صبحانه و حال خوب کنار هم',
  logoUrl: '',
  phone: '۰۲۱-۸۸۵۴۲۳۱۰',
  address: 'تهران، خیابان فرشته، کوچه شقایق، پلاک ۱۲ (آدرس نمونه و قابل ویرایش)',
  workingHours: 'همه‌روزه از ۸ صبح تا ۱۱ شب',
  instagramHandle: 'dorehami.cafe',
  telegramHandle: 'dorehami_cafe',
  whatsappPhone: '۰۹۱۲۳۴۵۶۷۸۹',
  aboutTitle: 'جایی آرام برای مکث و هم‌نشینی',
  aboutBody:
    'کافه دورهمی با هدف ساختن فضایی گرم، روشن و صمیمی شکل گرفت؛ جایی که عطر قهوه تازه‌برشت با طعم صبحانه‌های خانگی گره می‌خورد. ما به کیفیت مواد اولیه، احترام به وقت مهمان‌ها و سادگی در پذیرایی باور داریم تا هر دیدار، خاطره‌ای دلنشین بسازد.',
  taxEnabled: false,
  taxPercent: 9,
  serviceChargeEnabled: false,
  serviceChargeType: 'percent',
  serviceChargeValue: 10,
  defaultDiscountEnabled: false,
  defaultDiscountType: 'percent',
  defaultDiscountValue: 0,
  invoiceFooterNote: 'از انتخاب کافه دورهمی سپاسگزاریم. منتظر دیدار دوباره شما هستیم.',
  currencyLabel: 'تومان',
  priceNotice: 'قیمت‌های نمایش‌داده‌شده نمونه و قابل ویرایش از پنل مدیریت هستند.',
  tableCount: 16,
};

export const SEED_CATEGORIES: Category[] = [
  {
    id: 'hot_coffee',
    name: 'قهوه گرم',
    description: 'اسپرسوهای تخصصی و نوشیدنی‌های بر پایه شیر تازه',
    imageUrl: 'hot_coffee',
    sortOrder: 1,
  },
  {
    id: 'cold_coffee',
    name: 'قهوه سرد',
    description: 'دم‌آوری سرد و ترکیب‌های خنک بر پایه اسپرسو',
    imageUrl: 'cold_coffee',
    sortOrder: 2,
  },
  {
    id: 'hot_drinks',
    name: 'نوشیدنی‌های گرم',
    description: 'چای‌های اصیل، دمنوش‌های آرامش‌بخش و هات چاکلت',
    imageUrl: 'hot_drinks',
    sortOrder: 3,
  },
  {
    id: 'cold_drinks',
    name: 'نوشیدنی‌های سرد',
    description: 'شیک‌های دست‌ساز، موهیتو تازه و آبمیوه طبیعی',
    imageUrl: 'cold_drinks',
    sortOrder: 4,
  },
  {
    id: 'breakfast',
    name: 'صبحانه',
    description: 'صبحانه‌های گرم ایرانی و فرنگی با نان تازه روز',
    imageUrl: 'breakfast',
    sortOrder: 5,
  },
  {
    id: 'desserts',
    name: 'کیک و دسر',
    description: 'کیک‌ها و دسرهای پخت روز کنار قهوه',
    imageUrl: 'desserts',
    sortOrder: 6,
  },
];

const COFFEE_SIZES: ProductSize[] = [
  { id: 'regular', label: 'تک شات / متوسط', priceDelta: 0 },
  { id: 'double', label: 'دبل شات / بزرگ', priceDelta: 25000 },
];

const COLD_SIZES: ProductSize[] = [
  { id: 'medium', label: 'متوسط', priceDelta: 0 },
  { id: 'large', label: 'بزرگ', priceDelta: 30000 },
];

const COFFEE_ADDONS: ProductAddon[] = [
  { id: 'extra_shot', label: 'شات اسپرسو اضافه', price: 25000 },
  { id: 'almond_milk', label: 'شیر بادام', price: 30000 },
  { id: 'oat_milk', label: 'شیر جو دوسر', price: 30000 },
  { id: 'caramel_syrup', label: 'سیروپ کارامل', price: 20000 },
  { id: 'vanilla_syrup', label: 'سیروپ وانیل', price: 20000 },
];

const HOT_DRINK_ADDONS: ProductAddon[] = [
  { id: 'honey', label: 'عسل طبیعی اضافه', price: 20000 },
  { id: 'cinnamon', label: 'دارچین تازه', price: 5000 },
  { id: 'nabat', label: 'نبات زعفرانی', price: 10000 },
];

const BREAKFAST_ADDONS: ProductAddon[] = [
  { id: 'extra_cheese', label: 'پنیر اضافه', price: 25000 },
  { id: 'extra_bread', label: 'نان تست اضافه', price: 18000 },
  { id: 'avocado', label: 'آووکادو اضافه', price: 45000 },
  { id: 'butter_honey', label: 'کره و عسل', price: 30000 },
];

const DESSERT_ADDONS: ProductAddon[] = [
  { id: 'ice_cream', label: 'اسکوپ بستنی وانیل', price: 35000 },
  { id: 'chocolate_sauce', label: 'سس شکلات گرم', price: 20000 },
];

function makeProduct(
  id: string,
  categoryId: string,
  name: string,
  description: string,
  price: number,
  sortOrder: number,
  opts?: {
    isPopular?: boolean;
    discountPercent?: number;
    sizes?: ProductSize[];
    addons?: ProductAddon[];
    imageUrl?: string;
  }
): Product {
  return {
    id,
    categoryId,
    name,
    description,
    imageUrl: opts?.imageUrl ?? categoryId,
    price,
    discountPercent: opts?.discountPercent ?? 0,
    isAvailable: true,
    isActive: true,
    isPopular: opts?.isPopular ?? false,
    sizes: opts?.sizes ?? [],
    addons: opts?.addons ?? [],
    sortOrder,
    updatedAt: ISO_NOW,
  };
}

export const SEED_PRODUCTS: Product[] = [
  // قهوه گرم (8)
  makeProduct('hc-espresso', 'hot_coffee', 'اسپرسو', 'عصاره‌گیری متعادل از دانه ۱۰۰٪ عربیکا با کرمای مخملی', 75000, 1, { sizes: COFFEE_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('hc-americano', 'hot_coffee', 'آمریکانو', 'اسپرسو تازه رقیق‌شده با آب داغ تصفیه‌شده، سبک و معطر', 85000, 2, { sizes: COFFEE_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('hc-latte', 'hot_coffee', 'لاته', 'ترکیب لطیف اسپرسو و شیر بخاردیده‌شده با فوم ابریشمی', 110000, 3, { isPopular: true, sizes: COFFEE_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('hc-cappuccino', 'hot_coffee', 'کاپوچینو', 'تعادل کلاسیک اسپرسو، شیر گرم و فوم غلیظ و کرمی', 105000, 4, { isPopular: true, sizes: COFFEE_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('hc-mocha', 'hot_coffee', 'موکا', 'اسپرسو، شیر تازه و سس شکلات تلخ دست‌ساز', 125000, 5, { sizes: COFFEE_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('hc-caramel-macchiato', 'hot_coffee', 'کارامل ماکیاتو', 'لایه‌های شیر بخاردیده، اسپرسو و سیروپ کارامل گرم', 130000, 6, { sizes: COFFEE_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('hc-flat-white', 'hot_coffee', 'فلت وایت', 'دبل اسپرسو با لایه نازک میکروفوم شیر برای طعم عمیق‌تر قهوه', 115000, 7, { sizes: COFFEE_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('hc-turkish', 'hot_coffee', 'قهوه ترک', 'دم‌آوری سنتی با رست متوسط و عطر اصیل، سرو شده با آب خنک', 80000, 8, { addons: HOT_DRINK_ADDONS }),

  // قهوه سرد (6)
  makeProduct('cc-iced-americano', 'cold_coffee', 'آیس آمریکانو', 'اسپرسو سرد شده روی یخ شفاف با پایانی تازه و شفاف', 95000, 1, { sizes: COLD_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('cc-iced-latte', 'cold_coffee', 'آیس لاته', 'شیر خنک و دبل اسپرسو روی یخ، نوشیدنی محبوب روزهای گرم', 120000, 2, { isPopular: true, sizes: COLD_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('cc-iced-mocha', 'cold_coffee', 'آیس موکا', 'ترکیب خنک شکلات تلخ، اسپرسو و شیر تازه روی یخ', 135000, 3, { sizes: COLD_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('cc-iced-caramel', 'cold_coffee', 'آیس کارامل ماکیاتو', 'اسپرسو سرد، شیر خنک و بافت دلنشین کارامل روی یخ', 140000, 4, { sizes: COLD_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('cc-cold-brew', 'cold_coffee', 'کلد برو', 'عصاره‌گیری آرام ۱۸ ساعته با اسیدیته لطیف و یادداشت شکلاتی', 130000, 5, { sizes: COLD_SIZES, addons: COFFEE_ADDONS }),
  makeProduct('cc-frappe', 'cold_coffee', 'فراپه', 'قهوه سرد میکس‌شده با یخ و خامه سبک و بافت یکدست', 145000, 6, { sizes: COLD_SIZES, addons: COFFEE_ADDONS }),

  // نوشیدنی‌های گرم (6)
  makeProduct('hd-hot-chocolate', 'hot_drinks', 'هات چاکلت', 'شکلات داغ غلیظ تهیه شده با شیر تازه و کاکائو خالص', 115000, 1, { sizes: COFFEE_SIZES, addons: HOT_DRINK_ADDONS }),
  makeProduct('hd-masala', 'hot_drinks', 'ماسالا', 'ترکیب ادویه‌های معطر هندی با چای سیاه و شیر گرم', 110000, 2, { sizes: COFFEE_SIZES, addons: HOT_DRINK_ADDONS }),
  makeProduct('hd-black-tea', 'hot_drinks', 'چای سیاه', 'چای دم‌کشیده اصیل ایرانی در قوری سرامیکی یک یا دو نفره', 65000, 3, { addons: HOT_DRINK_ADDONS }),
  makeProduct('hd-green-tea', 'hot_drinks', 'چای سبز', 'چای سبز معطر با دم‌آوری استاندارد بدون تلخی', 70000, 4, { addons: HOT_DRINK_ADDONS }),
  makeProduct('hd-herbal-tea', 'hot_drinks', 'دمنوش', 'ترکیب گیاهی آرامش‌بخش بابونه، گل‌گاوزبان و به‌لیمو', 85000, 5, { addons: HOT_DRINK_ADDONS }),
  makeProduct('hd-milk-honey', 'hot_drinks', 'شیر عسل', 'شیر گرم و عسل طبیعی کوهستان با عطر ملایم دارچین', 95000, 6, { addons: HOT_DRINK_ADDONS }),

  // نوشیدنی‌های سرد (7)
  makeProduct('cd-mojito', 'cold_drinks', 'موهیتو', 'نعناع تازه، لیموترش، شربت ملایم و سودای خنک', 110000, 1, { sizes: COLD_SIZES }),
  makeProduct('cd-lemonade', 'cold_drinks', 'لیموناد', 'آب لیموی تازه، کمی شیرینی متعادل و یخ خردشده', 95000, 2, { sizes: COLD_SIZES }),
  makeProduct('cd-iced-tea', 'cold_drinks', 'آیس تی', 'چای سرد دم‌کشیده با طعم هلو و برگ نعناع تازه', 105000, 3, { sizes: COLD_SIZES }),
  makeProduct('cd-choco-shake', 'cold_drinks', 'شیک شکلات', 'بستنی وانیل، شکلات تلخ و شیر خنک با بافت غلیظ', 155000, 4, { sizes: COLD_SIZES, addons: DESSERT_ADDONS }),
  makeProduct('cd-vanilla-shake', 'cold_drinks', 'شیک وانیل', 'کلاسیک، خامه‌ای و معطر با عصاره وانیل طبیعی', 145000, 5, { sizes: COLD_SIZES, addons: DESSERT_ADDONS }),
  makeProduct('cd-strawberry-shake', 'cold_drinks', 'شیک توت‌فرنگی', 'توت‌فرنگی تازه میکس‌شده با بستنی و شیر سرد', 160000, 6, { sizes: COLD_SIZES, addons: DESSERT_ADDONS }),
  makeProduct('cd-fresh-juice', 'cold_drinks', 'آبمیوه طبیعی', 'آبمیوه تازه فصل، فشرده‌شده هنگام ثبت سفارش', 120000, 7, { sizes: COLD_SIZES }),

  // صبحانه (10)
  makeProduct('bf-tomato-omelette', 'breakfast', 'املت گوجه', 'املت سنتی با گوجه تازه، کره محلی و نان سنگک گرم', 145000, 1, { addons: BREAKFAST_ADDONS }),
  makeProduct('bf-fried-egg', 'breakfast', 'نیمرو', 'دو عدد تخم‌مرغ تازه با کره، فلفل سیاه و نان تازه', 120000, 2, { addons: BREAKFAST_ADDONS }),
  makeProduct('bf-english', 'breakfast', 'صبحانه انگلیسی', 'سوسیس گریل، تخم‌مرغ، لوبیا، قارچ، گوجه کبابی و نان تست', 265000, 3, { addons: BREAKFAST_ADDONS }),
  makeProduct('bf-pancake', 'breakfast', 'پنکیک', 'پنکیک‌های پف‌دار گرم با عسل، میوه تازه فصل و خامه سبک', 175000, 4, { isPopular: true, addons: DESSERT_ADDONS }),
  makeProduct('bf-waffle', 'breakfast', 'وافل', 'وافل ترد بلژیکی با میوه فصل و سس انتخابی', 185000, 5, { addons: DESSERT_ADDONS }),
  makeProduct('bf-french-toast', 'breakfast', 'فرنچ تست', 'نان تست بریوش آغشته به دارچین و وانیل با عسل گرم', 170000, 6, { addons: DESSERT_ADDONS }),
  makeProduct('bf-avocado-toast', 'breakfast', 'تست آووکادو', 'نان سوردو برشته با پوره آووکادو، تخم‌مرغ عسلی و سبزیجات تازه', 210000, 7, { isPopular: true, addons: BREAKFAST_ADDONS }),
  makeProduct('bf-croissant', 'breakfast', 'کروسان', 'کروسان کره‌ای لایه‌لایه و تازه پخته‌شده در فر', 110000, 8, { addons: BREAKFAST_ADDONS }),
  makeProduct('bf-iranian', 'breakfast', 'صبحانه ایرانی', 'پنیر لیقوان، گردو، کره، عسل، مربای خانگی، گوجه و خیار با نان داغ', 235000, 9, { addons: BREAKFAST_ADDONS }),
  makeProduct('bf-cheese-walnut', 'breakfast', 'بشقاب پنیر و گردو', 'ترکیب پنیر تازه، گردوی ایرانی، سبزی خوردن و نان گرم', 155000, 10, { addons: BREAKFAST_ADDONS }),

  // کیک و دسر (5)
  makeProduct('ds-cheesecake', 'desserts', 'چیزکیک', 'چیزکیک تنوری با بافت خامه‌ای و لایه رویی کاراملی‌شده', 145000, 1, { isPopular: true, addons: DESSERT_ADDONS }),
  makeProduct('ds-brownie', 'desserts', 'براونی', 'براونی شکلاتی مرطوب با شکلات تلخ ۷۰ درصد', 125000, 2, { addons: DESSERT_ADDONS }),
  makeProduct('ds-tiramisu', 'desserts', 'تیرامیسو', 'دسر ایتالیایی با ماسکارپونه تازه، اسپرسو و پودر کاکائو', 155000, 3, { addons: DESSERT_ADDONS }),
  makeProduct('ds-cookie', 'desserts', 'کوکی', 'کوکی تازه کره‌ای با تکه‌های شکلات تلخ', 75000, 4, { addons: DESSERT_ADDONS }),
  makeProduct('ds-chocolate-cake', 'desserts', 'کیک شکلاتی', 'اسفنج نرم شکلاتی با گاناش لطیف و بافت سبک', 135000, 5, { addons: DESSERT_ADDONS }),
];

function createSeedOrder(
  id: string,
  invoiceNumber: string,
  createdAt: string,
  customerName: string,
  orderType: 'dine_in' | 'takeaway',
  tableNumber: string,
  status: Order['status'],
  itemSpecs: Array<{
    productId: string;
    quantity: number;
    sizeId?: string;
    note?: string;
  }>,
  discountType: Order['discountType'] = 'none',
  discountValue = 0,
  notes = ''
): Order {
  const items = itemSpecs.map((spec, idx) => {
    const product = SEED_PRODUCTS.find((p) => p.id === spec.productId) ?? SEED_PRODUCTS[0];
    const size = spec.sizeId
      ? product.sizes.find((s) => s.id === spec.sizeId)
      : product.sizes[0];
    const calc = calculateOrderLine({
      baseUnitPrice: product.price,
      sizeDelta: size?.priceDelta ?? 0,
      itemDiscountPercent: product.discountPercent,
      addons: [],
      quantity: spec.quantity,
    });
    return {
      id: `${id}-item-${idx + 1}`,
      productId: product.id,
      productName: product.name,
      categoryId: product.categoryId,
      sizeId: size?.id ?? null,
      sizeLabel: size?.label ?? null,
      baseUnitPrice: product.price,
      sizeDelta: size?.priceDelta ?? 0,
      itemDiscountPercent: product.discountPercent,
      itemDiscountAmount: calc.itemDiscountAmount,
      addons: [],
      addonsUnitTotal: calc.addonsUnitTotal,
      unitPrice: calc.unitPrice,
      quantity: calc.quantity,
      rowTotal: calc.rowTotal,
      note: spec.note ?? '',
    };
  });

  const totals = calculateInvoiceTotals({
    items,
    discountType,
    discountValue,
    settings: DEFAULT_SETTINGS,
  });

  return {
    id,
    invoiceNumber,
    customerName,
    orderType,
    tableNumber,
    status,
    items,
    subtotal: totals.subtotal,
    discountType,
    discountValue,
    discountAmount: totals.discountAmount,
    taxEnabled: totals.taxEnabled,
    taxPercent: totals.taxPercent,
    taxAmount: totals.taxAmount,
    serviceChargeEnabled: totals.serviceChargeEnabled,
    serviceChargeType: totals.serviceChargeType,
    serviceChargeValue: totals.serviceChargeValue,
    serviceChargeAmount: totals.serviceChargeAmount,
    totalAmount: totals.totalAmount,
    notes,
    cafeSnapshot: {
      cafeName: DEFAULT_SETTINGS.cafeName,
      phone: DEFAULT_SETTINGS.phone,
      address: DEFAULT_SETTINGS.address,
      workingHours: DEFAULT_SETTINGS.workingHours,
      invoiceFooterNote: DEFAULT_SETTINGS.invoiceFooterNote,
    },
    createdAt,
    updatedAt: createdAt,
  };
}

export const SEED_ORDERS: Order[] = [
  createSeedOrder(
    'ord-1001',
    'DR-1405-1001',
    daysAgoIso(0, 9, 40),
    'سارا رضایی',
    'dine_in',
    '۴',
    'completed',
    [
      { productId: 'hc-latte', quantity: 2, sizeId: 'regular', note: 'کم‌شیرین' },
      { productId: 'bf-avocado-toast', quantity: 1 },
      { productId: 'ds-cheesecake', quantity: 1 },
    ],
    'none',
    0,
    'سرو همزمان قهوه و صبحانه'
  ),
  createSeedOrder(
    'ord-1002',
    'DR-1405-1002',
    daysAgoIso(0, 11, 15),
    'امیرمحمد کریمی',
    'takeaway',
    '',
    'preparing',
    [
      { productId: 'cc-iced-latte', quantity: 2, sizeId: 'large' },
      { productId: 'bf-croissant', quantity: 2 },
    ],
    'percent',
    10
  ),
  createSeedOrder(
    'ord-1003',
    'DR-1405-1003',
    daysAgoIso(1, 16, 20),
    'مهسا نوری',
    'dine_in',
    '۲',
    'completed',
    [
      { productId: 'hc-cappuccino', quantity: 1 },
      { productId: 'hd-herbal-tea', quantity: 1 },
      { productId: 'ds-tiramisu', quantity: 2 },
    ]
  ),
  createSeedOrder(
    'ord-1004',
    'DR-1405-1004',
    daysAgoIso(2, 10, 5),
    'پویا احمدی',
    'dine_in',
    '۷',
    'completed',
    [
      { productId: 'bf-english', quantity: 1 },
      { productId: 'bf-pancake', quantity: 1 },
      { productId: 'hc-americano', quantity: 2 },
    ],
    'fixed',
    30000
  ),
  createSeedOrder(
    'ord-1005',
    'DR-1405-1005',
    daysAgoIso(3, 18, 45),
    'نگار شریفی',
    'takeaway',
    '',
    'completed',
    [
      { productId: 'cd-mojito', quantity: 2 },
      { productId: 'ds-brownie', quantity: 1 },
      { productId: 'ds-cookie', quantity: 2 },
    ]
  ),
  createSeedOrder(
    'ord-1006',
    'DR-1405-1006',
    daysAgoIso(5, 14, 10),
    'رضا محمدی',
    'dine_in',
    '۳',
    'completed',
    [
      { productId: 'hc-latte', quantity: 1, sizeId: 'double' },
      { productId: 'bf-iranian', quantity: 1 },
      { productId: 'hd-black-tea', quantity: 1 },
    ]
  ),
  createSeedOrder(
    'ord-1007',
    'DR-1405-1007',
    daysAgoIso(6, 17, 30),
    'الهام صادقی',
    'dine_in',
    '۶',
    'completed',
    [
      { productId: 'cc-cold-brew', quantity: 2 },
      { productId: 'ds-cheesecake', quantity: 2 },
    ]
  ),
  createSeedOrder(
    'ord-1008',
    'DR-1405-1008',
    daysAgoIso(12, 10, 50),
    'حسین مرادی',
    'dine_in',
    '۱',
    'completed',
    [
      { productId: 'hc-turkish', quantity: 2 },
      { productId: 'bf-pancake', quantity: 2 },
    ]
  ),
];
