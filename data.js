/* ============================================================================
   LocalKart — Seed Data (Grounded in VTU 1BCP308 Field Survey, Belagavi)
   Locations & businesses inspired by Annexure B visit (Shindoli Rd, Mutga)
   ============================================================================ */

window.LOCALKART_CATEGORIES = [
  { id: 'tea', labelKey: 'catTea', emoji: '☕' },
  { id: 'bakery', labelKey: 'catBakery', emoji: '🧁' },
  { id: 'grocery', labelKey: 'catGrocery', emoji: '🛒' },
  { id: 'textiles', labelKey: 'catTextiles', emoji: '🧵' },
  { id: 'services', labelKey: 'catServices', emoji: '🔧' },
  { id: 'dairy', labelKey: 'catDairy', emoji: '🥛' }
];

window.LOCALKART_AREAS = [
  'Shindoli',
  'Mutga',
  'Basavan Kudachi',
  'Shahapur',
  'Tilakwadi',
  'Vadgaon',
  'Camp'
];

window.LOCALKART_INITIAL_STATE = {
  version: '1.0.0',
  businesses: [
    {
      id: 'biz-tea-garden',
      username: 'teagarden',
      phone: '9845112233',
      password: '1234',
      name: 'Shindoli Tea Garden',
      nameKn: 'ಶಿಂಧೋಳಿ ಟೀ ಗಾರ್ಡನ್',
      ownerName: 'Mahesh Naik',
      category: 'tea',
      area: 'Mutga',
      address: 'Shindoli Road, Shri Ram Nagar, Mutga, Belagavi - 591124',
      timings: '6:30 AM – 9:30 PM',
      description:
        'Fresh masala chai, ginger tea, filter coffee, hot samosas, bun maska, and packed evening snacks for daily commuters and families.',
      emoji: '☕',
      views: 342,
      inquiries: 41,
      weeklyViews: [38, 46, 52, 44, 59, 61, 42],
      products: [
        {
          id: 'p-tg-1',
          sku: 'TG-101',
          name: 'Special Masala Tea',
          nameKn: 'ಸ್ಪೆಷಲ್ ಮಸಾಲಾ ಚಹಾ',
          category: 'Hot Beverages',
          unit: 'cup-pack',
          price: 15,
          stock: 120,
          reorderLevel: 30,
          emoji: '☕',
          description: 'Cardamom & ginger brewed fresh every hour (stock in prepared mix servings).',
          views: 118,
          clicks: 34
        },
        {
          id: 'p-tg-2',
          sku: 'TG-102',
          name: 'Crispy Veg Samosa',
          nameKn: 'ಕ್ರಿಸ್ಪಿ ವೆಜ್ ಸಮೋಸಾ',
          category: 'Snacks',
          unit: 'pcs',
          price: 20,
          stock: 14,
          reorderLevel: 20,
          emoji: '🥟',
          description: 'Freshly fried potato-pea samosas served with mint chutney.',
          views: 96,
          clicks: 29
        },
        {
          id: 'p-tg-3',
          sku: 'TG-103',
          name: 'Bun Maska',
          nameKn: 'ಬನ್ ಮಸ್ಕಾ',
          category: 'Snacks',
          unit: 'pcs',
          price: 25,
          stock: 28,
          reorderLevel: 10,
          emoji: '🥐',
          description: 'Soft sweetened bakery bun topped with fresh butter.',
          views: 64,
          clicks: 16
        },
        {
          id: 'p-tg-4',
          sku: 'TG-104',
          name: 'Cold Coffee Bottle',
          nameKn: 'ಕೋಲ್ಡ್ ಕಾಫಿ ಬಾಟಲ್',
          category: 'Cold Drinks',
          unit: 'bottle',
          price: 45,
          stock: 0,
          reorderLevel: 12,
          emoji: '🥤',
          description: 'Chilled creamy coffee bottle — high afternoon demand.',
          views: 84,
          clicks: 25
        },
        {
          id: 'p-tg-5',
          sku: 'TG-105',
          name: 'Khari Biscuit Pack',
          nameKn: 'ಖಾರಿ ಬಿಸ್ಕೆಟ್ ಪ್ಯಾಕ್',
          category: 'Packaged',
          unit: 'pack',
          price: 35,
          stock: 8,
          reorderLevel: 12,
          emoji: '🍪',
          description: 'Flaky tea-time puff biscuits packed in 200g sealed pouches.',
          views: 52,
          clicks: 11
        },
        {
          id: 'p-tg-6',
          sku: 'TG-106',
          name: 'Badam Milk (Hot)',
          nameKn: 'ಬಿಸಿ ಬಾದಾಮ್ ಹಾಲು',
          category: 'Hot Beverages',
          unit: 'cup-pack',
          price: 30,
          stock: 42,
          reorderLevel: 15,
          emoji: '🥛',
          description: 'Warm saffron almond milk prepared with toned dairy milk.',
          views: 49,
          clicks: 14
        }
      ]
    },
    {
      id: 'biz-sriram-drinks',
      username: 'sriramdrinks',
      phone: '9740223344',
      password: '1234',
      name: 'Shri Ram Cold Drinks & Bakery',
      nameKn: 'ಶ್ರೀ ರಾಮ್ ಕೋಲ್ಡ್ ಡ್ರಿಂಕ್ಸ್ & ಬೇಕರಿ',
      ownerName: 'Sandeep Patil',
      category: 'bakery',
      area: 'Shindoli',
      address: 'Main Bazaar Road, Shindoli, Belagavi - 591124',
      timings: '7:30 AM – 10:00 PM',
      description:
        'Chilled soft drinks, mango juices, fresh white/brown bread, birthday cakes on order, chips, and daily bakery staples.',
      emoji: '🧁',
      views: 289,
      inquiries: 33,
      weeklyViews: [31, 35, 42, 39, 48, 53, 41],
      products: [
        {
          id: 'p-sr-1',
          sku: 'SR-201',
          name: 'Cold Drink 750ml PET',
          nameKn: 'ಕೋಲ್ಡ್ ಡ್ರಿಂಕ್ 750ml',
          category: 'Beverages',
          unit: 'bottle',
          price: 40,
          stock: 48,
          reorderLevel: 18,
          emoji: '🍾',
          description: 'Assorted cola, lemon, and orange chilled bottles.',
          views: 102,
          clicks: 28
        },
        {
          id: 'p-sr-2',
          sku: 'SR-202',
          name: 'Fresh Milk Bread',
          nameKn: 'ತಾಜಾ ಮಿಲ್ಕ್ ಬ್ರೆಡ್',
          category: 'Bakery',
          unit: 'loaf',
          price: 38,
          stock: 6,
          reorderLevel: 10,
          emoji: '🍞',
          description: 'Daily morning-baked soft milk bread (400g loaf).',
          views: 78,
          clicks: 21
        },
        {
          id: 'p-sr-3',
          sku: 'SR-203',
          name: 'Mango Tetra Pack 1L',
          nameKn: 'ಮ್ಯಾಂಗೋ ಜ್ಯೂಸ್ 1 ಲೀ',
          category: 'Beverages',
          unit: 'pack',
          price: 110,
          stock: 22,
          reorderLevel: 8,
          emoji: '🥭',
          description: 'Rich mango fruit drink family pack.',
          views: 61,
          clicks: 14
        },
        {
          id: 'p-sr-4',
          sku: 'SR-204',
          name: 'Veg Puff Pastry',
          nameKn: 'ವೆಜ್ ಪಫ್',
          category: 'Bakery',
          unit: 'pcs',
          price: 20,
          stock: 0,
          reorderLevel: 15,
          emoji: '🥧',
          description: 'Crispy baked vegetable puff made fresh every evening.',
          views: 74,
          clicks: 19
        },
        {
          id: 'p-sr-5',
          sku: 'SR-205',
          name: 'Cream Roll Box (6 pcs)',
          nameKn: 'ಕ್ರೀಮ್ ರೋಲ್ ಬಾಕ್ಸ್',
          category: 'Bakery',
          unit: 'box',
          price: 60,
          stock: 19,
          reorderLevel: 6,
          emoji: '🧁',
          description: 'Vanilla & chocolate flaky cream rolls.',
          views: 43,
          clicks: 9
        }
      ]
    },
    {
      id: 'biz-mahalaxmi-kirana',
      username: 'mahalaxmi',
      phone: '9900445566',
      password: '1234',
      name: 'Mahalaxmi Kirana & Provisions',
      nameKn: 'ಮಹಾಲಕ್ಷ್ಮಿ ಕಿರಾಣಿ ಅಂಗಡಿ',
      ownerName: 'Prakash Kulkarni',
      category: 'grocery',
      area: 'Basavan Kudachi',
      address: 'Near College Cross, Basavan Kudachi Extension, Belagavi - 591124',
      timings: '7:00 AM – 9:30 PM',
      description:
        'Everyday groceries, Sona Masoori rice, tur dal, sunflower oil, spices, soap, and household essentials at fair local prices.',
      emoji: '🛒',
      views: 412,
      inquiries: 58,
      weeklyViews: [49, 55, 62, 58, 66, 68, 54],
      products: [
        {
          id: 'p-mk-1',
          sku: 'MK-301',
          name: 'Sona Masoori Rice (5kg)',
          nameKn: 'ಸೋನಾ ಮಸೂರಿ ಅಕ್ಕಿ (5ಕೆಜಿ)',
          category: 'Grains',
          unit: 'bag',
          price: 310,
          stock: 34,
          reorderLevel: 10,
          emoji: '🌾',
          description: 'Aged premium daily cooking rice in sealed 5kg bags.',
          views: 140,
          clicks: 38
        },
        {
          id: 'p-mk-2',
          sku: 'MK-302',
          name: 'Sunflower Cooking Oil (1L)',
          nameKn: 'ಸನ್‌ಫ್ಲವರ್ ಅಡುಗೆ ಎಣ್ಣೆ (1ಲೀ)',
          category: 'Oil & Ghee',
          unit: 'pouch',
          price: 138,
          stock: 9,
          reorderLevel: 15,
          emoji: '🫗',
          description: 'Refined light cooking oil pouch.',
          views: 112,
          clicks: 31
        },
        {
          id: 'p-mk-3',
          sku: 'MK-303',
          name: 'Tur Dal (1kg)',
          nameKn: 'ತೊಗರಿ ಬೇಳೆ (1ಕೆಜಿ)',
          category: 'Pulses',
          unit: 'pack',
          price: 165,
          stock: 26,
          reorderLevel: 8,
          emoji: '🫘',
          description: 'Unpolished clean tur dal packed locally.',
          views: 83,
          clicks: 20
        },
        {
          id: 'p-mk-4',
          sku: 'MK-304',
          name: 'Jaggery Block (1kg)',
          nameKn: 'ಬೆಲ್ಲ (1ಕೆಜಿ)',
          category: 'Spices',
          unit: 'kg',
          price: 68,
          stock: 40,
          reorderLevel: 12,
          emoji: '🍯',
          description: 'Belagavi chemical-free natural sugarcane jaggery.',
          views: 92,
          clicks: 24
        }
      ]
    },
    {
      id: 'biz-kudachi-textiles',
      username: 'kudachitex',
      phone: '9448778899',
      password: '1234',
      name: 'Basavan Kudachi Handlooms',
      nameKn: 'ಬಸವನ ಕುಡಚಿ ಕೈಮಗ್ಗ ವಸ್ತ್ರಾಲಯ',
      ownerName: 'Sunita Deshpande',
      category: 'textiles',
      area: 'Shahapur',
      address: 'Khadak Galli Corner, Shahapur, Belagavi - 590003',
      timings: '10:00 AM – 8:30 PM',
      description:
        'Traditional Ilkal cotton sarees, Belagavi weaving dress materials, towels, bedsheets, and festival clothing directly from weavers.',
      emoji: '🧵',
      views: 256,
      inquiries: 29,
      weeklyViews: [26, 33, 39, 34, 41, 49, 34],
      products: [
        {
          id: 'p-bt-1',
          sku: 'BT-401',
          name: 'Ilkal Cotton Saree',
          nameKn: 'ಇಳಕಲ್ ಕಾಟನ್ ಸೀರೆ',
          category: 'Sarees',
          unit: 'pcs',
          price: 950,
          stock: 15,
          reorderLevel: 5,
          emoji: '🥻',
          description: 'Authentic handwoven cotton saree with traditional border.',
          views: 112,
          clicks: 27
        },
        {
          id: 'p-bt-2',
          sku: 'BT-402',
          name: 'Soft Cotton Towel Set',
          nameKn: 'ಕಾಟನ್ ಟವೆಲ್ ಸೆಟ್',
          category: 'Home Linen',
          unit: 'set',
          price: 280,
          stock: 4,
          reorderLevel: 8,
          emoji: '🧺',
          description: 'Pack of 2 absorbent Belagavi cotton bath towels.',
          views: 68,
          clicks: 15
        },
        {
          id: 'p-bt-3',
          sku: 'BT-403',
          name: 'Printed Double Bedsheet',
          nameKn: 'ಡಬಲ್ ಬೆಡ್‌ಶೀಟ್',
          category: 'Home Linen',
          unit: 'set',
          price: 540,
          stock: 12,
          reorderLevel: 4,
          emoji: '🛏️',
          description: 'King-size cotton bedsheet with 2 matching pillow covers.',
          views: 55,
          clicks: 12
        }
      ]
    },
    {
      id: 'biz-kaveri-elec',
      username: 'kaverielec',
      phone: '9886554433',
      password: '1234',
      name: 'Kaveri Electricals & Repairs',
      nameKn: 'ಕಾವೇರಿ ಎಲೆಕ್ಟ್ರಿಕಲ್ಸ್ ಮತ್ತು ರಿಪೇರಿ',
      ownerName: 'Ramesh Chavan',
      category: 'services',
      area: 'Tilakwadi',
      address: 'Congress Road, Tilakwadi, Belagavi - 590006',
      timings: '9:00 AM – 8:00 PM',
      description:
        'LED bulbs, ceiling fans, extension boards, switch repair, and quick mixer-grinder servicing with honest local rates.',
      emoji: '🔧',
      views: 194,
      inquiries: 24,
      weeklyViews: [21, 27, 29, 25, 31, 35, 26],
      products: [
        {
          id: 'p-ke-1',
          sku: 'KE-501',
          name: '9W LED Bulb (Cool White)',
          nameKn: '9W ಎಲ್‌ಇಡಿ ಬಲ್ಬ್',
          category: 'Lighting',
          unit: 'pcs',
          price: 85,
          stock: 64,
          reorderLevel: 20,
          emoji: '💡',
          description: 'Energy-saving B22 LED bulb with 1-year warranty.',
          views: 74,
          clicks: 18
        },
        {
          id: 'p-ke-2',
          sku: 'KE-502',
          name: '4-Socket Extension Box',
          nameKn: 'ಎಕ್ಸ್‌ಟೆನ್ಶನ್ ಬಾಕ್ಸ್',
          category: 'Accessories',
          unit: 'pcs',
          price: 290,
          stock: 5,
          reorderLevel: 6,
          emoji: '🔌',
          description: 'Heavy-duty 3m wire surge-protected extension strip.',
          views: 59,
          clicks: 15
        },
        {
          id: 'p-ke-3',
          sku: 'KE-503',
          name: 'Mixer Grinder Service',
          nameKn: 'ಮಿಕ್ಸರ್ ಗ್ರೈಂಡರ್ ರಿಪೇರಿ',
          category: 'Service',
          unit: 'slot',
          price: 150,
          stock: 10,
          reorderLevel: 3,
          emoji: '🛠️',
          description: 'Daily servicing capacity slots — blade check & coupler replacement.',
          views: 48,
          clicks: 12
        }
      ]
    }
  ],
  stockLogs: [
    {
      id: 'log-1',
      bizId: 'biz-tea-garden',
      productId: 'p-tg-1',
      productName: 'Special Masala Tea',
      sku: 'TG-101',
      action: 'RESTOCK',
      delta: 50,
      before: 70,
      after: 120,
      note: 'Morning masala mix batch prepared',
      timestamp: '2026-12-22T07:15:00'
    },
    {
      id: 'log-2',
      bizId: 'biz-tea-garden',
      productId: 'p-tg-2',
      productName: 'Crispy Veg Samosa',
      sku: 'TG-102',
      action: 'SALE',
      delta: -6,
      before: 20,
      after: 14,
      note: 'College student group order',
      timestamp: '2026-12-22T11:30:00'
    },
    {
      id: 'log-3',
      bizId: 'biz-tea-garden',
      productId: 'p-tg-4',
      productName: 'Cold Coffee Bottle',
      sku: 'TG-104',
      action: 'SALE',
      delta: -4,
      before: 4,
      after: 0,
      note: 'Last 4 chilled bottles sold — reorder now',
      timestamp: '2026-12-22T14:20:00'
    },
    {
      id: 'log-4',
      bizId: 'biz-sriram-drinks',
      productId: 'p-sr-2',
      productName: 'Fresh Milk Bread',
      sku: 'SR-202',
      action: 'SALE',
      delta: -12,
      before: 18,
      after: 6,
      note: 'Morning rush bread sales',
      timestamp: '2026-12-22T09:40:00'
    },
    {
      id: 'log-5',
      bizId: 'biz-mahalaxmi-kirana',
      productId: 'p-mk-2',
      productName: 'Sunflower Cooking Oil (1L)',
      sku: 'MK-302',
      action: 'RESTOCK',
      delta: 12,
      before: 3,
      after: 15,
      note: 'Supplier crate received',
      timestamp: '2026-12-21T18:10:00'
    }
  ],
  activityLog: [
    {
      id: 'act-1',
      bizId: 'biz-tea-garden',
      type: 'INQUIRY',
      message: 'Customer inquired about Cold Coffee Bottle availability',
      timestamp: '2026-12-22T15:05:00'
    },
    {
      id: 'act-2',
      bizId: 'biz-tea-garden',
      type: 'VIEW',
      message: 'Local customer viewed Special Masala Tea & shop timings',
      timestamp: '2026-12-22T13:45:00'
    },
    {
      id: 'act-3',
      bizId: 'biz-sriram-drinks',
      type: 'INQUIRY',
      message: 'Customer asked for Fresh Milk Bread stock count',
      timestamp: '2026-12-22T12:15:00'
    },
    {
      id: 'act-4',
      bizId: 'biz-mahalaxmi-kirana',
      type: 'VIEW',
      message: 'Customer browsed Sona Masoori Rice (5kg) pricing',
      timestamp: '2026-12-22T10:22:00'
    }
  ],
  orders: [
    {
      id: 'ord-seed-1',
      billNo: 'LK-2026-1001',
      bizId: 'biz-tea-garden',
      bizName: 'Shindoli Tea Garden',
      bizNameKn: 'ಶಿಂಧೋಳಿ ಟೀ ಗಾರ್ಡನ್',
      bizArea: 'Mutga',
      bizPhone: '9845112233',
      bizAddress: 'Shindoli Road, Shri Ram Nagar, Mutga, Belagavi - 591124',
      customerName: 'Rohan Desai',
      customerPhone: '9845001122',
      items: [
        {
          productId: 'p-tg-1',
          sku: 'TG-101',
          name: 'Special Masala Tea',
          nameKn: 'ಸ್ಪೆಷಲ್ ಮಸಾಲಾ ಚಹಾ',
          unit: 'cup-pack',
          price: 15,
          qty: 2,
          lineTotal: 30
        },
        {
          productId: 'p-tg-2',
          sku: 'TG-102',
          name: 'Crispy Veg Samosa',
          nameKn: 'ಕ್ರಿಸ್ಪಿ ವೆಜ್ ಸಮೋಸಾ',
          unit: 'pcs',
          price: 20,
          qty: 2,
          lineTotal: 40
        }
      ],
      totalQty: 4,
      subtotal: 70,
      paymentMode: 'Pay at Shop / Cash',
      status: 'COMPLETED',
      timestamp: '2026-12-22T11:30:00'
    },
    {
      id: 'ord-seed-2',
      billNo: 'LK-2026-1002',
      bizId: 'biz-sriram-drinks',
      bizName: 'Shri Ram Cold Drinks & Bakery',
      bizNameKn: 'ಶ್ರೀ ರಾಮ್ ಕೋಲ್ಡ್ ಡ್ರಿಂಕ್ಸ್ & ಬೇಕರಿ',
      bizArea: 'Shindoli',
      bizPhone: '9740223344',
      bizAddress: 'Main Bazaar Road, Shindoli, Belagavi - 591124',
      customerName: 'Sneha Patil',
      customerPhone: '9740119988',
      items: [
        {
          productId: 'p-sr-2',
          sku: 'SR-202',
          name: 'Fresh Milk Bread',
          nameKn: 'ತಾಜಾ ಮಿಲ್ಕ್ ಬ್ರೆಡ್',
          unit: 'loaf',
          price: 38,
          qty: 1,
          lineTotal: 38
        },
        {
          productId: 'p-sr-1',
          sku: 'SR-201',
          name: 'Cold Drink 750ml PET',
          nameKn: 'ಕೋಲ್ಡ್ ಡ್ರಿಂಕ್ 750ml',
          unit: 'bottle',
          price: 40,
          qty: 2,
          lineTotal: 80
        }
      ],
      totalQty: 3,
      subtotal: 118,
      paymentMode: 'Pay at Shop / Cash',
      status: 'COMPLETED',
      timestamp: '2026-12-22T09:42:00'
    }
  ],
  session: {
    currentBizId: null,
    lang: 'en',
    largeText: false,
    customerName: 'Belagavi Customer',
    customerPhone: ''
  }
};
