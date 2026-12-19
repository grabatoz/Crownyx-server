import {
  PrismaClient,
  UserRole,
  CarouselMediaType,
  CatalogueMediaType,
  ReviewStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Hash password for all users (default: password123)
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create Admin User
  const admin = await prisma.user.upsert({
    where: { email: 'admin@crown-excel.com' },
    update: {},
    create: {
      email: 'admin@crown-excel.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      phone: '+971501234567',
      role: UserRole.ADMIN,
      isActive: true,
    },
  });
  console.log('✅ Created admin user:', admin.email);

  // Create Editor User
  const editor = await prisma.user.upsert({
    where: { email: 'editor@crown-excel.com' },
    update: {},
    create: {
      email: 'editor@crown-excel.com',
      password: hashedPassword,
      firstName: 'Editor',
      lastName: 'User',
      phone: '+971501234568',
      role: UserRole.EDITOR,
      isActive: true,
    },
  });
  console.log('✅ Created editor user:', editor.email);

  // Create Moderator User
  const moderator = await prisma.user.upsert({
    where: { email: 'moderator@crown-excel.com' },
    update: {},
    create: {
      email: 'moderator@crown-excel.com',
      password: hashedPassword,
      firstName: 'Moderator',
      lastName: 'User',
      phone: '+971501234569',
      role: UserRole.MODERATOR,
      isActive: true,
    },
  });
  console.log('✅ Created moderator user:', moderator.email);

  // Create Sample Customer Users
  const customers = [
    {
      email: 'customer1@example.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+971501234570',
    },
    {
      email: 'customer2@example.com',
      firstName: 'Jane',
      lastName: 'Smith',
      phone: '+971501234571',
    },
    {
      email: 'customer3@example.com',
      firstName: 'Ahmed',
      lastName: 'Ali',
      phone: '+971501234572',
    },
  ];

  for (const customerData of customers) {
    const customer = await prisma.user.upsert({
      where: { email: customerData.email },
      update: {},
      create: {
        email: customerData.email,
        password: hashedPassword,
        firstName: customerData.firstName,
        lastName: customerData.lastName,
        phone: customerData.phone,
        role: UserRole.CUSTOMER,
        isActive: true,
      },
    });
    console.log('✅ Created customer user:', customer.email);
  }

  // Carousel slides for hero (landing page)
  const carouselSlides = [
    {
      title: 'Premium Pro Series',
      titleAr: 'سلسلة برو المميزة',
      subTitle: 'Next-Generation Performance',
      subTitleAr: 'أداء الجيل القادم',
      description:
        'Experience unparalleled quality and innovation with our flagship product. Engineered for excellence, designed for the future.',
      descriptionAr:
        'اختبر الجودة والابتكار الفائق مع منتجنا الرائد. مصمم للتميز، مصنوع للمستقبل.',
      mediaType: CarouselMediaType.IMAGE,
      mediaUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200',
      displayOrder: 0,
    },
    {
      title: 'New Collection',
      titleAr: 'المجموعة الجديدة',
      subTitle: 'Designed for the future',
      subTitleAr: 'مصممة للمستقبل',
      description:
        'Discover our latest range of products built for performance and style.',
      descriptionAr:
        'اكتشف أحدث تشكيلاتنا من المنتجات المصممة للأداء والأناقة.',
      mediaType: CarouselMediaType.VIDEO,
      mediaUrl: 'https://example.com/hero-video.mp4',
      displayOrder: 1,
    },
  ];

  for (const slide of carouselSlides) {
    await prisma.carouselSlide.upsert({
      where: { id: 'seed-slide-' + slide.displayOrder },
      update: slide,
      create: {
        id: 'seed-slide-' + slide.displayOrder,
        ...slide,
      },
    });
  }
  console.log('✅ Created carousel slides:', carouselSlides.length);

  // Retail partners for the landing "Available at" section
  const retailPartners = [
    {
      id: 'seed-retail-partner-amazon',
      name: 'Amazon',
      logoUrl: '/public/partners/amazon-logo.png',
      linkUrl:
        'https://www.amazon.ae/stores/CROWNYX/page/D39BB82E-DD09-42C5-BB73-C9822545CE83?lp_asin=B0GZW6LXXC&ref_=ast_bln',
      backgroundColor: '#ffffff',
      logoFit: 'contain',
      displayOrder: 0,
      isActive: true,
    },
    {
      id: 'seed-retail-partner-noon',
      name: 'Noon',
      logoUrl: '/public/partners/noon-logo.png',
      linkUrl: 'https://www.noon.com/uae-en/~crownyx/',
      backgroundColor: '#fcec00',
      logoFit: 'cover',
      displayOrder: 1,
      isActive: true,
    },
    {
      id: 'seed-retail-partner-microless',
      name: 'Microless',
      logoUrl: '/public/partners/microless-logo.svg',
      linkUrl: 'https://uae.microless.com/search/?query=CROWNYX',
      backgroundColor: '#ffffff',
      logoFit: 'contain',
      displayOrder: 2,
      isActive: true,
    },
  ];

  for (const partner of retailPartners) {
    await prisma.retailPartner.upsert({
      where: { id: partner.id },
      update: {},
      create: partner,
    });
  }
  console.log('✅ Created retail partners:', retailPartners.length);

  // Catalogue items (for product grouping on landing)
  const catalogueItems = [
    {
      id: 'seed-catalogue-power-tools',
      title: 'Power Tools',
      titleAr: 'أدوات كهربائية',
      description: 'Professional and DIY power tools for every job.',
      descriptionAr: 'أدوات كهربائية احترافية وهواة لكل مهمة.',
      coverImage: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=800',
      mediaType: CatalogueMediaType.IMAGE,
      displayOrder: 0,
      isActive: true,
    },
    {
      id: 'seed-catalogue-safety',
      title: 'Safety Equipment',
      titleAr: 'معدات السلامة',
      description: 'Safety gear and protective equipment.',
      descriptionAr: 'معدات السلامة والمعدات الواقية.',
      coverImage: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=800',
      mediaType: CatalogueMediaType.IMAGE,
      displayOrder: 1,
      isActive: true,
    },
  ];

  for (const item of catalogueItems) {
    await prisma.catalogueItem.upsert({
      where: { id: item.id },
      update: item,
      create: item,
    });
  }
  console.log('✅ Created catalogue items:', catalogueItems.length);

  // Products (require catalogueId) — full details for each
  const powerToolsCatalogueId = catalogueItems[0].id;
  const safetyCatalogueId = catalogueItems[1].id;

  const products = [
    {
      name: 'Heavy Duty Drill X500',
      tagline: 'Professional grade cordless drill',
      description:
        'A powerful 18V cordless drill for heavy use. Brushless motor, keyless chuck, and LED work light. Built for professionals who demand maximum torque and runtime.',
      detailedDescription: `
        <h2>Built for Professionals</h2>
        <p>The X500 delivers maximum torque and runtime. Engineered with a brushless motor for longer life and less maintenance. The ergonomic grip reduces fatigue during extended use.</p>
        <h3>Key Benefits</h3>
        <ul>
          <li>18V lithium-ion battery with 45-minute quick charge</li>
          <li>Keyless chuck for fast bit changes</li>
          <li>LED work light for low-light conditions</li>
          <li>2-speed gearbox for drilling and driving</li>
          <li>2-year warranty</li>
        </ul>
        <p>Ideal for construction, woodworking, and DIY projects. Includes battery, charger, and carry case.</p>
      `.trim(),
      sku: 'DRL-X500-001',
      price: 299.99,
      discount: 10,
      brand: 'Crown Pro',
      slug: 'heavy-duty-drill-x500',
      status: 'PUBLISHED' as const,
      isFeatured: true,
      hasDetailPage: true,
      catalogueId: powerToolsCatalogueId,
      images: [
        { url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=600', alt: 'Heavy Duty Drill X500 front view', order: 0, isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=600', alt: 'Drill with battery', order: 1, isPrimary: false },
        { url: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=600', alt: 'Drill in use', order: 2, isPrimary: false },
        { url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600', alt: 'Drill accessories', order: 3, isPrimary: false },
      ],
      attributes: [
        { name: 'Power', value: '1200W' },
        { name: 'Weight', value: '2.5kg' },
        { name: 'Battery', value: '18V 5Ah' },
        { name: 'Chuck', value: '13mm keyless' },
        { name: 'Max torque', value: '65 Nm' },
      ],
      featureDetails: [
        { title: 'Ergonomic Grip', description: 'Soft overmould reduces fatigue during long use. Balanced design for one-handed operation.', image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=400', order: 0 },
        { title: 'LED Work Light', description: 'Built-in LED illuminates the work area in low-light conditions. Auto-off when trigger is released.', image: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400', order: 1 },
        { title: 'Brushless Motor', description: 'No brushes to replace. Delivers more power, longer runtime, and extended tool life.', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=400', order: 2 },
        { title: '2-Speed Gearbox', description: 'Speed 1 for high torque drilling and driving; Speed 2 for fast drilling in wood and metal.', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400', order: 3 },
      ],
      specifications: [
        { label: 'Voltage', value: '18V', order: 0 },
        { label: 'No-load speed', value: '0–400 / 0–1,400 RPM', order: 1 },
        { label: 'Max torque', value: '65 Nm', order: 2 },
        { label: 'Chuck capacity', value: '13 mm', order: 3 },
        { label: 'Battery type', value: 'Li-ion 5.0 Ah', order: 4 },
        { label: 'Warranty', value: '2 years', order: 5 },
      ],
      features: [
        { title: 'Brushless Motor', description: 'Longer life and less maintenance. More efficient power delivery.', icon: 'zap', order: 0 },
        { title: 'Quick Charge', description: 'Fully charged in 45 minutes. Battery level indicator on pack.', icon: 'battery', order: 1 },
        { title: 'LED Work Light', description: 'See your work clearly in dim conditions.', icon: 'sun', order: 2 },
        { title: 'Ergonomic Design', description: 'Comfortable grip for all-day use.', icon: 'hand', order: 3 },
      ],
    },
    {
      name: 'Angle Grinder AG-200',
      tagline: 'Precision cutting and grinding',
      description:
        'Compact 200mm angle grinder for metal and stone. Variable speed control, spindle lock, and adjustable safety guard. Ideal for cutting, grinding, and polishing.',
      detailedDescription: `
        <h2>Versatile and Powerful</h2>
        <p>The AG-200 is built for professionals who need a reliable angle grinder. Variable speed control lets you match the speed to the material and task. The adjustable guard protects you while allowing full disc use.</p>
        <h3>Applications</h3>
        <ul>
          <li>Cutting metal and stone</li>
          <li>Grinding welds and surfaces</li>
          <li>Polishing and finishing</li>
          <li>Removing rust and paint</li>
        </ul>
        <p>Includes 200mm cutting disc, grinding disc, side handle, and spanner. Compatible with all 200mm discs.</p>
      `.trim(),
      sku: 'AGR-200-002',
      price: 149.99,
      discount: 0,
      brand: 'Crown Pro',
      slug: 'angle-grinder-ag-200',
      status: 'PUBLISHED' as const,
      isFeatured: false,
      hasDetailPage: true,
      catalogueId: powerToolsCatalogueId,
      images: [
        { url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=600', alt: 'Angle grinder AG-200', order: 0, isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=600', alt: 'Grinder side view', order: 1, isPrimary: false },
        { url: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=600', alt: 'Grinder with disc', order: 2, isPrimary: false },
      ],
      attributes: [
        { name: 'Disc size', value: '200mm' },
        { name: 'Power', value: '800W' },
        { name: 'Spindle', value: 'M14' },
        { name: 'Weight', value: '2.1kg' },
      ],
      featureDetails: [
        { title: 'Variable Speed', description: 'Adjust speed from 2,800 to 6,500 RPM for different materials and tasks.', image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=400', order: 0 },
        { title: 'Safety Guard', description: 'Adjustable guard protects the operator while allowing full use of the disc. Lock in position with a simple lever.', image: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400', order: 1 },
        { title: 'Spindle Lock', description: 'Quick disc changes with the integrated spindle lock. No need for a second spanner.', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=400', order: 2 },
      ],
      specifications: [
        { label: 'Rated power', value: '800 W', order: 0 },
        { label: 'Disc diameter', value: '200 mm', order: 1 },
        { label: 'No-load speed', value: '2,800–6,500 RPM', order: 2 },
        { label: 'Spindle thread', value: 'M14', order: 3 },
        { label: 'Weight', value: '2.1 kg', order: 4 },
        { label: 'Warranty', value: '1 year', order: 5 },
      ],
      features: [
        { title: 'Safety Guard', description: 'Adjustable guard for different applications and disc wear.', icon: 'shield', order: 0 },
        { title: 'Variable Speed', description: 'Match speed to material for best results.', icon: 'sliders', order: 1 },
        { title: 'Spindle Lock', description: 'Fast, tool-free disc changes.', icon: 'lock', order: 2 },
      ],
    },
    {
      name: 'Cordless Screwdriver Set',
      tagline: '12-piece complete set',
      description:
        'Complete cordless screwdriver set with 12 bits, storage case, and 12V battery. Perfect for home, workshop, and on-the-go repairs. Compact and lightweight.',
      detailedDescription: `
        <h2>Everything You Need</h2>
        <p>This 12-piece set includes the screwdriver, 12 assorted bits (Phillips, flat, Torx, hex), and a sturdy storage case. The 12V battery provides enough power for most household and light workshop tasks.</p>
        <h3>What's Included</h3>
        <ul>
          <li>Cordless screwdriver with 12V battery</li>
          <li>12 bits: Phillips #1/#2, flat 3mm–6mm, Torx T10–T20, hex 4–6mm</li>
          <li>Charger and storage case</li>
          <li>Magnetic bit holder</li>
        </ul>
        <p>Ideal for furniture assembly, electrical work, and general maintenance. LED light for dark corners. 1-year warranty.</p>
      `.trim(),
      sku: 'SCR-CORD-003',
      price: 79.99,
      discount: 15,
      brand: 'Crown Excel',
      slug: 'cordless-screwdriver-set',
      status: 'PUBLISHED' as const,
      isFeatured: true,
      hasDetailPage: true,
      catalogueId: powerToolsCatalogueId,
      images: [
        { url: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=600', alt: 'Cordless screwdriver set', order: 0, isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=600', alt: 'Set with bits', order: 1, isPrimary: false },
        { url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600', alt: 'Storage case', order: 2, isPrimary: false },
      ],
      attributes: [
        { name: 'Pieces', value: '12' },
        { name: 'Battery', value: '12V' },
        { name: 'Bits', value: 'Phillips, flat, Torx, hex' },
        { name: 'Weight', value: '0.9kg' },
      ],
      featureDetails: [
        { title: 'Compact Design', description: 'Fits in a drawer or toolbox. Lightweight for overhead and one-hand use.', image: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400', order: 0 },
        { title: '12 Assorted Bits', description: 'Cover the most common screw types. Magnetic bit holder keeps bits secure.', image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=400', order: 1 },
        { title: 'Storage Case', description: 'Moulded case keeps everything organised. Built-in space for charger.', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400', order: 2 },
      ],
      specifications: [
        { label: 'Voltage', value: '12 V', order: 0 },
        { label: 'Max torque', value: '15 Nm', order: 1 },
        { label: 'Chuck type', value: 'Quick-release 1/4"', order: 2 },
        { label: 'Bits included', value: '12', order: 3 },
        { label: 'Charge time', value: '2–3 hours', order: 4 },
        { label: 'Warranty', value: '1 year', order: 5 },
      ],
      features: [
        { title: 'LED Light', description: 'Built-in light for working in dim areas.', icon: 'sun', order: 0 },
        { title: 'Magnetic Chuck', description: 'Bits stay in place for easy one-handed use.', icon: 'magnet', order: 1 },
        { title: 'Compact', description: 'Fits anywhere. Perfect for DIY and repairs.', icon: 'package', order: 2 },
      ],
    },
    {
      name: 'Safety Helmet Pro',
      tagline: 'ANSI Z89.1 Type I & II',
      description:
        'Industrial safety helmet with adjustable ratchet suspension, 4-point chin strap option, and UV-resistant shell. Meets ANSI Z89.1 and EN 397 standards.',
      detailedDescription: `
        <h2>Protection You Can Trust</h2>
        <p>Designed for construction, mining, and industrial environments. The Pro helmet features a high-density polyethylene shell that resists impact and penetration. Ratchet suspension ensures a secure, comfortable fit for all head sizes.</p>
        <h3>Features</h3>
        <ul>
          <li>ANSI Z89.1 Type I & II, EN 397 certified</li>
          <li>6-point ratchet suspension</li>
          <li>UV-resistant shell</li>
          <li>Optional 4-point chin strap</li>
          <li>Accessory slots for face shield, earmuffs</li>
        </ul>
        <p>Available in multiple colours. Replaceable sweatband and suspension. 5-year shelf life from manufacture date.</p>
      `.trim(),
      sku: 'SAF-HELM-004',
      price: 24.99,
      discount: 0,
      brand: 'Crown Safety',
      slug: 'safety-helmet-pro',
      status: 'PUBLISHED' as const,
      isFeatured: true,
      hasDetailPage: true,
      catalogueId: safetyCatalogueId,
      images: [
        { url: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=600', alt: 'Safety helmet front', order: 0, isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=600', alt: 'Helmet side view', order: 1, isPrimary: false },
        { url: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=600', alt: 'Helmet interior', order: 2, isPrimary: false },
      ],
      attributes: [
        { name: 'Standard', value: 'ANSI Z89.1 / EN 397' },
        { name: 'Type', value: 'Type I & II' },
        { name: 'Suspension', value: '6-point ratchet' },
        { name: 'Colours', value: 'Yellow, white, blue, orange' },
      ],
      featureDetails: [
        { title: 'Ratchet Suspension', description: 'One-hand adjustment for a secure fit. Fits head sizes 52–64 cm.', image: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400', order: 0 },
        { title: 'UV-Resistant Shell', description: 'Withstands long exposure to sunlight without cracking or fading.', image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=400', order: 1 },
        { title: 'Accessory Slots', description: 'Mount face shields, earmuffs, and headlamps easily.', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=400', order: 2 },
      ],
      specifications: [
        { label: 'Standard', value: 'ANSI Z89.1, EN 397', order: 0 },
        { label: 'Type', value: 'Type I & II', order: 1 },
        { label: 'Head size', value: '52–64 cm', order: 2 },
        { label: 'Shell material', value: 'HDPE', order: 3 },
        { label: 'Shelf life', value: '5 years', order: 4 },
      ],
      features: [
        { title: 'Certified', description: 'Meets ANSI and EN standards for industrial use.', icon: 'shield', order: 0 },
        { title: 'Comfort Fit', description: 'Ratchet adjustment and padded sweatband.', icon: 'user', order: 1 },
        { title: 'Accessory Ready', description: 'Slots for face shield and earmuffs.', icon: 'plus', order: 2 },
      ],
    },
    {
      name: 'Safety Goggles Clear',
      tagline: 'Anti-fog, anti-scratch',
      description:
        'Clear safety goggles with anti-fog and anti-scratch coating. Soft frame for all-day comfort. Meets EN 166 and ANSI Z87.1.',
      detailedDescription: `
        <h2>Clear Vision, Full Protection</h2>
        <p>These goggles protect against impact, dust, and splashes. The anti-fog coating keeps vision clear in humid or hot conditions. Soft PVC frame fits over most prescription glasses.</p>
        <h3>Ideal For</h3>
        <ul>
          <li>Grinding and cutting</li>
          <li>Chemical handling</li>
          <li>Woodworking and construction</li>
          <li>Laboratory and cleaning</li>
        </ul>
        <p>Replaceable lens available. Adjustable strap. Pack of 1. Complies with EN 166 F and ANSI Z87.1+.</p>
      `.trim(),
      sku: 'SAF-GOG-005',
      price: 12.99,
      discount: 10,
      brand: 'Crown Safety',
      slug: 'safety-goggles-clear',
      status: 'PUBLISHED' as const,
      isFeatured: false,
      hasDetailPage: true,
      catalogueId: safetyCatalogueId,
      images: [
        { url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600', alt: 'Safety goggles', order: 0, isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=600', alt: 'Goggles side', order: 1, isPrimary: false },
      ],
      attributes: [
        { name: 'Standard', value: 'EN 166 / ANSI Z87.1' },
        { name: 'Lens', value: 'Clear, anti-fog' },
        { name: 'Frame', value: 'Soft PVC' },
      ],
      featureDetails: [
        { title: 'Anti-Fog Coating', description: 'Lens stays clear in humid and hot environments. No more wiping.', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400', order: 0 },
        { title: 'Over-Glass Design', description: 'Fits over most prescription glasses. Comfortable for all-day wear.', image: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400', order: 1 },
      ],
      specifications: [
        { label: 'Standard', value: 'EN 166 F, ANSI Z87.1+', order: 0 },
        { label: 'Lens', value: 'Polycarbonate, anti-fog', order: 1 },
        { label: 'Frame', value: 'Soft PVC', order: 2 },
        { label: 'Pack', value: '1', order: 3 },
      ],
      features: [
        { title: 'Anti-Fog', description: 'Clear vision in all conditions.', icon: 'cloud', order: 0 },
        { title: 'Over-Glass', description: 'Wear over prescription glasses.', icon: 'glasses', order: 1 },
      ],
    },
  ];

  for (const p of products) {
    const { images, attributes, featureDetails, specifications, features, catalogueId: catId, ...productData } = p;
    const existing = await prisma.product.findFirst({ where: { sku: productData.sku } });
    if (existing) {
      await prisma.productImage.deleteMany({ where: { productId: existing.id } });
      await prisma.productAttribute.deleteMany({ where: { productId: existing.id } });
      await prisma.productFeatureDetail.deleteMany({ where: { productId: existing.id } });
      await prisma.productSpecification.deleteMany({ where: { productId: existing.id } });
      await prisma.productFeature.deleteMany({ where: { productId: existing.id } });
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          ...productData,
          catalogueId: catId,
          images: { create: images },
          attributes: { create: attributes },
          featureDetails: { create: featureDetails },
          specifications: { create: specifications },
          features: { create: features },
        },
      });
    } else {
      await prisma.product.create({
        data: {
          ...productData,
          catalogueId: catId,
          images: { create: images },
          attributes: { create: attributes },
          featureDetails: { create: featureDetails },
          specifications: { create: specifications },
          features: { create: features },
        },
      });
    }
  }
  console.log('✅ Created/updated products:', products.length);

  // Reviews: ~50 with varied productId, rating, status, and content
  const productIds = (await prisma.product.findMany({ select: { id: true } })).map((p) => p.id);
  const reviewTemplates: Array<{
    customerName: string;
    customerEmail?: string;
    rating: number;
    title?: string;
    comment?: string;
    description?: string;
    images?: string[];
    status: ReviewStatus;
  }> = [
    { customerName: 'Sarah M.', customerEmail: 'sarah.m@email.com', rating: 5, title: 'Excellent drill', comment: 'Best drill I have owned. Plenty of power and battery lasts.', status: ReviewStatus.APPROVED },
    { customerName: 'James K.', rating: 4, title: 'Great value', comment: 'Good performance for the price. Minor complaint: chuck could be sturdier.', status: ReviewStatus.APPROVED },
    { customerName: 'Omar H.', customerEmail: 'omar.h@email.com', rating: 5, title: 'Professional grade', comment: 'Use it daily on site. No issues so far. Highly recommend.', status: ReviewStatus.APPROVED },
    { customerName: 'Emma L.', rating: 3, title: 'Okay', comment: 'Does the job but heavier than I expected. Delivery was fast.', status: ReviewStatus.APPROVED },
    { customerName: 'David R.', customerEmail: 'david.r@email.com', rating: 5, comment: 'Exactly as described. Fast shipping.', status: ReviewStatus.APPROVED },
    { customerName: 'Lisa T.', rating: 4, title: 'Solid angle grinder', comment: 'Variable speed is very useful. Guard adjustment is easy.', status: ReviewStatus.APPROVED },
    { customerName: 'Mohammed A.', rating: 5, title: 'Perfect for metalwork', comment: 'Cuts through steel like butter. Very happy with this purchase.', status: ReviewStatus.APPROVED },
    { customerName: 'Anna B.', customerEmail: 'anna.b@email.com', rating: 2, title: 'Stopped after a week', comment: 'Motor overheated. Contacting support for replacement.', status: ReviewStatus.PENDING },
    { customerName: 'Chris P.', rating: 4, title: 'Good screwdriver set', comment: 'Bits are strong and the case is handy. Battery could last longer.', status: ReviewStatus.APPROVED },
    { customerName: 'Nina S.', rating: 5, title: 'Complete set', comment: 'Has everything I need for home repairs. Great value.', status: ReviewStatus.APPROVED },
    { customerName: 'Tom W.', customerEmail: 'tom.w@email.com', rating: 3, comment: 'Works fine. Nothing special.', status: ReviewStatus.APPROVED },
    { customerName: 'Fatima K.', rating: 5, title: 'Comfortable helmet', comment: 'Wear it 8 hours a day. Ratchet fit is perfect. No headaches.', status: ReviewStatus.APPROVED },
    { customerName: 'Paul D.', rating: 4, title: 'Good protection', comment: 'Meets our site requirements. UV shell still looks new after 6 months.', status: ReviewStatus.APPROVED },
    { customerName: 'Yuki N.', customerEmail: 'yuki.n@email.com', rating: 5, title: 'Light and comfortable', comment: 'Best safety helmet I have used. Recommend to everyone.', status: ReviewStatus.APPROVED },
    { customerName: 'Marcus J.', rating: 1, title: 'Strap broke', comment: 'Chin strap broke after 2 weeks. Requesting refund.', status: ReviewStatus.REJECTED },
    { customerName: 'Elena V.', rating: 5, title: 'Clear goggles', comment: 'Anti-fog actually works. Can wear over my glasses. Very pleased.', status: ReviewStatus.APPROVED },
    { customerName: 'Raj M.', rating: 4, title: 'Good for grinding', comment: 'No fogging even in humid conditions. Good value.', status: ReviewStatus.APPROVED },
    { customerName: 'Sofia G.', customerEmail: 'sofia.g@email.com', rating: 5, comment: 'Perfect for lab work. Comfortable and clear.', status: ReviewStatus.APPROVED },
    { customerName: 'Alex T.', rating: 3, title: 'Decent', comment: 'Lens scratched after a month. Otherwise fine.', status: ReviewStatus.APPROVED },
    { customerName: 'Hassan F.', rating: 5, title: 'Outstanding', comment: 'Product exceeded expectations. Will buy again.', status: ReviewStatus.APPROVED },
    { customerName: 'Maya L.', rating: 4, title: 'Reliable', comment: 'Consistent performance. Good customer service when I had a question.', status: ReviewStatus.APPROVED },
    { customerName: 'Daniel O.', rating: 5, comment: 'No complaints. Fast delivery.', status: ReviewStatus.APPROVED },
    { customerName: 'Zara I.', customerEmail: 'zara.i@email.com', rating: 4, title: 'Worth the money', comment: 'Solid build. Would recommend to a friend.', status: ReviewStatus.PENDING },
    { customerName: 'Lucas B.', rating: 2, title: 'Not as described', comment: 'Expected better quality. Returning.', status: ReviewStatus.PENDING },
    { customerName: 'Aisha R.', rating: 5, title: 'Excellent', comment: 'Exactly what I needed. Thank you!', status: ReviewStatus.APPROVED },
    { customerName: 'Noah C.', rating: 4, title: 'Good product', comment: 'Minor packaging issue but product is fine.', status: ReviewStatus.APPROVED },
    { customerName: 'Layla H.', rating: 5, title: 'Love it', comment: 'Use it every day. No problems at all.', status: ReviewStatus.APPROVED },
    { customerName: 'Ethan M.', customerEmail: 'ethan.m@email.com', rating: 3, title: 'Average', comment: 'Does the job. Price is a bit high.', status: ReviewStatus.APPROVED },
    { customerName: 'Chloe P.', rating: 5, title: 'Top quality', comment: 'Best in class. Worth every penny.', status: ReviewStatus.APPROVED },
    { customerName: 'Liam S.', rating: 4, title: 'Great', comment: 'Very satisfied. Arrived on time.', status: ReviewStatus.APPROVED },
    { customerName: 'Olivia W.', rating: 5, title: 'Perfect', comment: 'Exceeded expectations. Will order again.', status: ReviewStatus.APPROVED },
    { customerName: 'Ella K.', rating: 4, title: 'Good', comment: 'Solid product. Good communication from seller.', status: ReviewStatus.APPROVED },
    { customerName: 'Mason D.', rating: 5, comment: 'Highly recommend. Great experience.', status: ReviewStatus.APPROVED },
    { customerName: 'Ava F.', customerEmail: 'ava.f@email.com', rating: 3, title: 'Okay', comment: 'Works but not amazing. Average.', status: ReviewStatus.APPROVED },
    { customerName: 'Liam N.', rating: 5, title: 'Superb', comment: 'Professional quality. Very happy.', status: ReviewStatus.APPROVED },
    { customerName: 'Isabella T.', rating: 4, title: 'Nice', comment: 'Good value. Would buy again.', status: ReviewStatus.APPROVED },
    { customerName: 'William G.', rating: 5, title: 'Excellent product', comment: 'Exactly as described. Fast shipping.', status: ReviewStatus.APPROVED },
    { customerName: 'Sophia R.', rating: 4, title: 'Recommended', comment: 'No issues. Does what it says.', status: ReviewStatus.APPROVED },
    { customerName: 'Benjamin L.', rating: 5, comment: 'Very good. Thank you.', status: ReviewStatus.APPROVED },
    { customerName: 'Amelia J.', rating: 3, title: 'Fair', comment: 'Acceptable for the price. Nothing more.', status: ReviewStatus.PENDING },
    { customerName: 'Henry C.', rating: 5, title: 'Outstanding quality', comment: 'Best purchase I have made this year.', status: ReviewStatus.APPROVED },
    { customerName: 'Charlotte B.', customerEmail: 'charlotte.b@email.com', rating: 4, title: 'Good buy', comment: 'Happy with it. Delivery was quick.', status: ReviewStatus.APPROVED },
    { customerName: 'Jack M.', rating: 5, title: 'Five stars', comment: 'Perfect. No complaints.', status: ReviewStatus.APPROVED },
    { customerName: 'Harper V.', rating: 4, title: 'Satisfied', comment: 'Good product. Good service.', status: ReviewStatus.APPROVED },
    { customerName: 'George S.', rating: 5, title: 'Brilliant', comment: 'Exceeded expectations. Top notch.', status: ReviewStatus.APPROVED },
    { customerName: 'Evelyn P.', rating: 4, title: 'Worth it', comment: 'Quality product. Recommend.', status: ReviewStatus.APPROVED },
    { customerName: 'Samuel H.', rating: 5, comment: 'Great product and service.', status: ReviewStatus.APPROVED },
    { customerName: 'Abigail W.', rating: 4, title: 'Pleased', comment: 'Met my expectations. Will reorder.', status: ReviewStatus.APPROVED },
    { customerName: 'Joseph K.', rating: 5, title: 'Fantastic', comment: 'Could not ask for more. Excellent.', status: ReviewStatus.APPROVED },
    { customerName: 'Emily D.', rating: 3, title: 'Mixed feelings', comment: 'Good but had a small defect. Replaced quickly.', status: ReviewStatus.APPROVED },
    { customerName: 'Michael O.', rating: 5, title: 'Super', comment: 'Very impressed. Thank you!', status: ReviewStatus.APPROVED },
    { customerName: 'Victoria I.', rating: 4, title: 'Nice product', comment: 'Works well. Packaging could be better.', status: ReviewStatus.APPROVED },
    { customerName: 'Ryan T.', rating: 5, title: 'Amazing', comment: 'Best in its category. Love it.', status: ReviewStatus.APPROVED },
    { customerName: 'Grace N.', rating: 4, comment: 'Good experience overall.', status: ReviewStatus.APPROVED },
    { customerName: 'Nathan F.', rating: 5, title: 'Exceptional', comment: 'Quality and service both excellent.', status: ReviewStatus.APPROVED },
  ];

  const statusCounts = { [ReviewStatus.APPROVED]: 0, [ReviewStatus.PENDING]: 0, [ReviewStatus.REJECTED]: 0 };
  for (const t of reviewTemplates) {
    statusCounts[t.status]++;
  }

  for (let i = 0; i < reviewTemplates.length; i++) {
    const t = reviewTemplates[i];
    const productId = productIds[i % productIds.length];
    await prisma.review.create({
      data: {
        productId,
        customerName: t.customerName,
        customerEmail: t.customerEmail ?? undefined,
        rating: t.rating,
        title: t.title ?? undefined,
        comment: t.comment ?? undefined,
        description: t.description ?? undefined,
        images: t.images ?? [],
        status: t.status,
      },
    });
  }
  console.log('✅ Created reviews:', reviewTemplates.length, `(APPROVED: ${statusCounts[ReviewStatus.APPROVED]}, PENDING: ${statusCounts[ReviewStatus.PENDING]}, REJECTED: ${statusCounts[ReviewStatus.REJECTED]})`);

  console.log('\n📊 Seed Summary:');
  console.log('================');
  console.log('Admin: admin@crown-excel.com / password123');
  console.log('Editor: editor@crown-excel.com / password123');
  console.log('Moderator: moderator@crown-excel.com / password123');
  console.log('Customers: customer1@example.com, customer2@example.com, customer3@example.com / password123');
  console.log('Carousel: GET /api/v1/carousel/slides');
  console.log('Catalogue IDs for products: seed-catalogue-power-tools, seed-catalogue-safety');
  console.log('Products: GET /api/v1/products');
  console.log('Reviews: GET /api/v1/reviews (CMS, pagination + filters)');
  console.log('\n✨ Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
