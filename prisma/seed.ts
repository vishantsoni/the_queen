import { PrismaClient, Role, PackageChannel, CommissionType, QueueStatus, AppointmentStatus, PaymentMethod } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding THE QUEEN — SIGNATURE STUDIO database...');

  const adminPasscode = process.env.ADMIN_PASSCODE?.trim();
  const superAdminPasswordHash = adminPasscode ? await bcrypt.hash(adminPasscode, 12) : null;

  // 1. Users (1 Super Admin, 3 Staff/Stylists, plus Manager, Receptionist, Customer, Affiliate)
  const superAdmin = await prisma.user.upsert({
    where: { phone: '9820451290' },
    update: {
      name: 'Bhoomika Sharma',
      email: 'bhoomika@thequeenstudio.in',
      role: Role.SUPER_ADMIN,
      specialty: 'Creative Director & Bridal Atelier',
      ...(superAdminPasswordHash ? { passwordHash: superAdminPasswordHash } : {}),
    },
    create: {
      name: 'Bhoomika Sharma',
      email: 'bhoomika@thequeenstudio.in',
      phone: '9820451290',
      passwordHash: superAdminPasswordHash,
      role: Role.SUPER_ADMIN,
      specialty: 'Creative Director & Bridal Atelier',
      commissionRate: 0,
      monthlyTarget: 500000,
    },
  });

  const stylistMeera = await prisma.user.upsert({
    where: { phone: '9820451201' },
    update: {
      name: 'Meera Kapoor',
      email: 'meera@thequeenstudio.in',
      role: Role.STYLIST,
      specialty: 'Bridal Makeup & Editorial Hair',
      commissionRate: 18,
      monthlyTarget: 285000,
    },
    create: {
      name: 'Meera Kapoor',
      email: 'meera@thequeenstudio.in',
      phone: '9820451201',
      role: Role.STYLIST,
      specialty: 'Bridal Makeup & Editorial Hair',
      commissionRate: 18,
      monthlyTarget: 285000,
    },
  });

  const stylistKavya = await prisma.user.upsert({
    where: { phone: '9820451202' },
    update: {
      name: 'Kavya Nair',
      email: 'kavya@thequeenstudio.in',
      role: Role.STYLIST,
      specialty: 'Clinical Skin & HydraFacial',
      commissionRate: 15,
      monthlyTarget: 260000,
    },
    create: {
      name: 'Kavya Nair',
      email: 'kavya@thequeenstudio.in',
      phone: '9820451202',
      role: Role.STYLIST,
      specialty: 'Clinical Skin & HydraFacial',
      commissionRate: 15,
      monthlyTarget: 260000,
    },
  });

  const stylistAarav = await prisma.user.upsert({
    where: { phone: '9820451203' },
    update: {
      name: 'Aarav Sharma',
      email: 'aarav@thequeenstudio.in',
      role: Role.STYLIST,
      specialty: 'Keratin Rituals & Scalp Therapy',
      commissionRate: 15,
      monthlyTarget: 240000,
    },
    create: {
      name: 'Aarav Sharma',
      email: 'aarav@thequeenstudio.in',
      phone: '9820451203',
      role: Role.STYLIST,
      specialty: 'Keratin Rituals & Scalp Therapy',
      commissionRate: 15,
      monthlyTarget: 240000,
    },
  });

  await prisma.user.upsert({
    where: { phone: '9820451204' },
    update: {
      name: 'Sonia Deshmukh',
      email: 'manager@thequeenstudio.in',
      role: Role.MANAGER,
      specialty: 'Studio Operations Manager',
    },
    create: {
      name: 'Sonia Deshmukh',
      email: 'manager@thequeenstudio.in',
      phone: '9820451204',
      role: Role.MANAGER,
      specialty: 'Studio Operations Manager',
    },
  });

  await prisma.user.upsert({
    where: { phone: '9820451205' },
    update: {
      name: 'Neha Kulkarni',
      email: 'frontdesk@thequeenstudio.in',
      role: Role.RECEPTIONIST,
      specialty: 'Concierge & Front Desk',
    },
    create: {
      name: 'Neha Kulkarni',
      email: 'frontdesk@thequeenstudio.in',
      phone: '9820451205',
      role: Role.RECEPTIONIST,
      specialty: 'Concierge & Front Desk',
    },
  });

  const sampleCustomer = await prisma.user.upsert({
    where: { phone: '9820451291' },
    update: {
      name: 'Ananya Verma',
      email: 'ananya.verma@example.in',
      role: Role.CUSTOMER,
    },
    create: {
      name: 'Ananya Verma',
      email: 'ananya.verma@example.in',
      phone: '9820451291',
      role: Role.CUSTOMER,
    },
  });

  const sampleAffiliateUser = await prisma.user.upsert({
    where: { phone: '9820451292' },
    update: {
      name: 'Rhea Kapoor',
      email: 'rhea.affiliate@example.in',
      role: Role.AFFILIATE,
    },
    create: {
      name: 'Rhea Kapoor',
      email: 'rhea.affiliate@example.in',
      phone: '9820451292',
      role: Role.AFFILIATE,
    },
  });

  await prisma.affiliatePartner.upsert({
    where: { userId: sampleAffiliateUser.id },
    update: {
      referralCode: 'RHEA15',
      instagramHandle: '@rheakapooredits',
      upiId: 'rhea@okicici',
      commissionRate: 15,
      totalEarningsInr: 42850,
      pendingPayoutInr: 8400,
      isApproved: true,
    },
    create: {
      userId: sampleAffiliateUser.id,
      referralCode: 'RHEA15',
      instagramHandle: '@rheakapooredits',
      upiId: 'rhea@okicici',
      commissionRate: 15,
      totalEarningsInr: 42850,
      pendingPayoutInr: 8400,
      isApproved: true,
    },
  });

  // 2. Default SiteSetting (isGstEnabled: false)
  await prisma.siteSetting.upsert({
    where: { id: 'default' },
    update: {
      studioName: 'THE QUEEN — SIGNATURE STUDIO',
      tagline: 'Hair • Beauty • Bridal by Bhoomika Sharma',
      isGstEnabled: false,
    },
    create: {
      id: 'default',
      studioName: 'THE QUEEN — SIGNATURE STUDIO',
      tagline: 'Hair • Beauty • Bridal by Bhoomika Sharma',
      heroTitle: 'Refined Beauty, Crafted for Your Moment',
      heroSubtitle:
        'Bespoke bridal artistry, clinical skin rituals, and restorative hair therapy in the heart of Bandra West.',
      phone: '+91 98204 51290',
      email: 'concierge@thequeenstudio.in',
      address: '14th Road, Pali Hill, Bandra West, Mumbai, Maharashtra 400050',
      hours: 'Tue – Sun: 10:00 AM – 8:30 PM',
      whatsappNumber: '919820451290',
      isGstEnabled: false,
      gstPercent: 18,
      announcementText: 'Bridal Couture 2026 Bookings Open · Complimentary Consultation',
    },
  });

  // 3. Service Categories & Services
  const categoryData = [
    {
      name: 'Bridal & Couture',
      slug: 'bridal',
      description: 'Signature HD & Airbrush bridal artistry by Bhoomika Sharma and senior couture artists.',
      sortOrder: 1,
    },
    {
      name: 'Hair Studio',
      slug: 'hair',
      description: 'Restorative keratin rituals, dimensional balayage, and precision couture styling.',
      sortOrder: 2,
    },
    {
      name: 'Clinical Skin & Facials',
      slug: 'skin',
      description: 'Medical-grade HydraFacials, oxygen infusion, and luminous pre-bridal therapies.',
      sortOrder: 3,
    },
    {
      name: 'Nails & Spa Rituals',
      slug: 'nails',
      description: 'Gel-X extensions, fine-line nail couture, and aromatic botanical spa rituals.',
      sortOrder: 4,
    },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const saved = await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      create: cat,
    });
    categories[cat.slug] = saved.id;
  }

  const servicesData = [
    {
      categoryId: categories['bridal'],
      name: 'Bridal Couture Makeup',
      slug: 'bridal-couture-makeup',
      description: 'Custom HD airbrush finish, luxury lash styling, draping & editorial hair.',
      durationMinutes: 180,
      priceInr: 24999,
      isFeatured: true,
    },
    {
      categoryId: categories['bridal'],
      name: 'Engagement & Sangeet Glam',
      slug: 'engagement-sangeet-glam',
      description: 'Luminous soft-glam artistry tailored for evening photography and festivities.',
      durationMinutes: 120,
      priceInr: 14500,
      isFeatured: false,
    },
    {
      categoryId: categories['bridal'],
      name: 'Bridal Trial & Look Consultation',
      slug: 'bridal-trial-consultation',
      description: 'One-on-one palette mapping, skin prep blueprint, and hair silhouette preview.',
      durationMinutes: 90,
      priceInr: 4500,
      isFeatured: false,
    },
    {
      categoryId: categories['hair'],
      name: 'Keratin Silk Ritual',
      slug: 'keratin-silk-ritual',
      description: 'Frizz-taming amino infusion for weightless shine and mirror-smooth movement.',
      durationMinutes: 150,
      priceInr: 6800,
      isFeatured: true,
    },
    {
      categoryId: categories['hair'],
      name: 'Signature Couture Blowout',
      slug: 'signature-couture-blowout',
      description: 'Detox scalp cleanse, nourishing mask, and bouncy editorial round-brush finish.',
      durationMinutes: 60,
      priceInr: 2200,
      isFeatured: false,
    },
    {
      categoryId: categories['hair'],
      name: 'Balayage & Gloss Color',
      slug: 'balayage-gloss-color',
      description: 'Hand-painted sun-lit ribbons with bond-building Olaplex gloss.',
      durationMinutes: 180,
      priceInr: 9500,
      isFeatured: false,
    },
    {
      categoryId: categories['skin'],
      name: '24K Gold HydraFacial',
      slug: '24k-gold-hydrafacial',
      description: 'Deep vortex exfoliation, lymphatic drainage, and 24K peptide infusion.',
      durationMinutes: 75,
      priceInr: 5500,
      isFeatured: true,
    },
    {
      categoryId: categories['skin'],
      name: 'Glass Skin Oxygen Therapy',
      slug: 'glass-skin-oxygen-therapy',
      description: 'Hyperbaric hyaluronic serum mist for instant red-carpet luminosity.',
      durationMinutes: 60,
      priceInr: 4200,
      isFeatured: false,
    },
    {
      categoryId: categories['skin'],
      name: 'Aroma Bridal Body Polish',
      slug: 'aroma-bridal-body-polish',
      description: 'Saffron, rosehip & almond milk exfoliation with warm shea butter cocoon.',
      durationMinutes: 90,
      priceInr: 3800,
      isFeatured: false,
    },
    {
      categoryId: categories['nails'],
      name: 'Royal Gel Extensions & Art',
      slug: 'royal-gel-extensions-art',
      description: 'Sculpted soft-gel tips with pearl chrome, cat-eye, or minimal gold foil.',
      durationMinutes: 90,
      priceInr: 2800,
      isFeatured: true,
    },
    {
      categoryId: categories['nails'],
      name: 'Luxury Mani-Pedi Spa',
      slug: 'luxury-mani-pedi-spa',
      description: 'Rose-quartz soak, callus refinement, paraffin wrap & gel lacquer.',
      durationMinutes: 75,
      priceInr: 2400,
      isFeatured: false,
    },
    {
      categoryId: categories['nails'],
      name: 'Botanical Scalp Spa',
      slug: 'botanical-scalp-spa',
      description: 'Micro-mist steam, rosemary-argan acupressure massage & follicle therapy.',
      durationMinutes: 60,
      priceInr: 2600,
      isFeatured: false,
    },
  ];

  const servicesBySlug: Record<string, { id: string; name: string; priceInr: number }> = {};
  for (const svc of servicesData) {
    const saved = await prisma.service.upsert({
      where: { slug: svc.slug },
      update: svc,
      create: svc,
    });
    servicesBySlug[svc.slug] = saved;
  }

  // 4. Packages across WEBSITE / AFFILIATE / BOTH channels
  const packagesData = [
    {
      name: 'Pre-Bridal Glow Ritual',
      slug: 'pre-bridal-glow-ritual',
      description: '2x 24K Gold HydraFacial, Keratin Silk Ritual, Aroma Body Polish & Luxury Mani-Pedi Spa.',
      regularPriceInr: 24000,
      packagePriceInr: 18500,
      validityDays: 90,
      totalSittings: 5,
      channel: PackageChannel.BOTH,
      affiliateCommissionType: CommissionType.PERCENTAGE,
      affiliateCommissionValue: 15,
      badgeText: 'Most Loved',
      isFeatured: true,
      serviceSlugs: [
        { slug: '24k-gold-hydrafacial', quantity: 2 },
        { slug: 'keratin-silk-ritual', quantity: 1 },
        { slug: 'aroma-bridal-body-polish', quantity: 1 },
        { slug: 'luxury-mani-pedi-spa', quantity: 1 },
      ],
    },
    {
      name: 'Royal Bridal Couture Suite',
      slug: 'royal-bridal-couture-suite',
      description: 'Bridal Couture Makeup, Engagement Glam & Trial Consultation reserved for affiliate referrals.',
      regularPriceInr: 32000,
      packagePriceInr: 24999,
      validityDays: 60,
      totalSittings: 3,
      channel: PackageChannel.AFFILIATE,
      affiliateCommissionType: CommissionType.PERCENTAGE,
      affiliateCommissionValue: 12,
      badgeText: 'Partner Exclusive',
      isFeatured: true,
      serviceSlugs: [
        { slug: 'bridal-couture-makeup', quantity: 1 },
        { slug: 'engagement-sangeet-glam', quantity: 1 },
        { slug: 'bridal-trial-consultation', quantity: 1 },
      ],
    },
    {
      name: 'Botanical Scalp Pass',
      slug: 'botanical-scalp-pass',
      description: 'Four restorative Botanical Scalp Spa sessions with Signature Couture Blowouts.',
      regularPriceInr: 10400,
      packagePriceInr: 8500,
      validityDays: 60,
      totalSittings: 4,
      channel: PackageChannel.WEBSITE,
      affiliateCommissionType: CommissionType.PERCENTAGE,
      affiliateCommissionValue: 0,
      badgeText: 'Website Exclusive',
      isFeatured: false,
      serviceSlugs: [
        { slug: 'botanical-scalp-spa', quantity: 4 },
      ],
    },
    {
      name: 'Bridal Trousseau Radiance',
      slug: 'bridal-trousseau-radiance',
      description: 'Complete 6-sitting bridal countdown covering skin, balayage, keratin & royal nails.',
      regularPriceInr: 42000,
      packagePriceInr: 34500,
      validityDays: 120,
      totalSittings: 6,
      channel: PackageChannel.BOTH,
      affiliateCommissionType: CommissionType.FLAT,
      affiliateCommissionValue: 4000,
      badgeText: 'Signature Suite',
      isFeatured: true,
      serviceSlugs: [
        { slug: '24k-gold-hydrafacial', quantity: 2 },
        { slug: 'glass-skin-oxygen-therapy', quantity: 1 },
        { slug: 'balayage-gloss-color', quantity: 1 },
        { slug: 'royal-gel-extensions-art', quantity: 1 },
      ],
    },
  ];

  const savedPackages: Record<string, string> = {};
  for (const pkg of packagesData) {
    const { serviceSlugs, ...pkgFields } = pkg;
    const saved = await prisma.package.upsert({
      where: { slug: pkg.slug },
      update: pkgFields,
      create: pkgFields,
    });
    savedPackages[pkg.slug] = saved.id;

    for (const item of serviceSlugs) {
      const svc = servicesBySlug[item.slug];
      if (!svc) continue;
      await prisma.packageItem.upsert({
        where: {
          packageId_serviceId: {
            packageId: saved.id,
            serviceId: svc.id,
          },
        },
        update: { quantity: item.quantity },
        create: {
          packageId: saved.id,
          serviceId: svc.id,
          quantity: item.quantity,
        },
      });
    }
  }

  // Customer Package for sample customer
  const existingCustomerPkg = await prisma.customerPackage.findFirst({
    where: {
      customerId: sampleCustomer.id,
      packageId: savedPackages['pre-bridal-glow-ritual'],
    },
  });
  if (!existingCustomerPkg) {
    await prisma.customerPackage.create({
      data: {
        customerId: sampleCustomer.id,
        packageId: savedPackages['pre-bridal-glow-ritual'],
        sittingsTotal: 5,
        sittingsRemaining: 3,
        expiresAt: new Date(Date.now() + 65 * 24 * 60 * 60 * 1000),
        status: 'ACTIVE',
      },
    });
  }

  // 5. Sample Reviews
  const reviewCount = await prisma.review.count();
  if (reviewCount === 0) {
    await prisma.review.createMany({
      data: [
        {
          customerId: sampleCustomer.id,
          authorName: 'Nandini Rao',
          serviceName: 'Keratin Silk Ritual',
          rating: 5,
          comment:
            'The Keratin Silk Ritual transformed my frizzy monsoon hair without losing natural volume. Truly calm space.',
          isVerifiedVisit: true,
          isFeatured: true,
          isApproved: true,
        },
        {
          authorName: 'Ishita Malhotra',
          serviceName: 'Pre-Bridal Glow Ritual',
          rating: 5,
          comment:
            'Booked the Pre-Bridal Glow package—every sitting felt unhurried and my skin has never looked clearer.',
          isVerifiedVisit: true,
          isFeatured: true,
          isApproved: true,
        },
        {
          authorName: 'Diya Deshmukh',
          serviceName: 'Bridal Couture Makeup',
          rating: 5,
          comment:
            'Bhoomika and Meera gave me the exact luminous skin-like finish I dreamed of for my pheras.',
          isVerifiedVisit: true,
          isFeatured: true,
          isApproved: true,
        },
        {
          authorName: 'Tara Singhania',
          serviceName: '24K Gold HydraFacial',
          rating: 5,
          comment:
            'Zero redness, pure glow, and the Bandra West suite feels like a quiet sanctuary.',
          isVerifiedVisit: true,
          isFeatured: false,
          isApproved: true,
        },
      ],
    });
  }

  // 6. Sample Walk-In Queue Entries
  const queueCount = await prisma.walkInQueue.count();
  if (queueCount === 0) {
    await prisma.walkInQueue.createMany({
      data: [
        {
          tokenNumber: 'Q-101',
          guestName: 'Mehek Oberoi',
          guestPhone: '9820111001',
          serviceName: 'Signature Couture Blowout',
          serviceId: servicesBySlug['signature-couture-blowout'].id,
          assignedStylistId: stylistAarav.id,
          status: QueueStatus.IN_CHAIR,
          estimatedWaitMin: 0,
        },
        {
          tokenNumber: 'Q-102',
          guestName: 'Sanya Mirza',
          guestPhone: '9820111002',
          serviceName: '24K Gold HydraFacial',
          serviceId: servicesBySlug['24k-gold-hydrafacial'].id,
          assignedStylistId: stylistKavya.id,
          status: QueueStatus.CALLED,
          estimatedWaitMin: 5,
        },
        {
          tokenNumber: 'Q-103',
          guestName: 'Pooja Hegde',
          guestPhone: '9820111003',
          serviceName: 'Royal Gel Extensions & Art',
          serviceId: servicesBySlug['royal-gel-extensions-art'].id,
          assignedStylistId: stylistMeera.id,
          status: QueueStatus.WAITING,
          estimatedWaitMin: 15,
        },
        {
          tokenNumber: 'Q-104',
          guestName: 'Ritika Sen',
          guestPhone: '9820111004',
          serviceName: 'Botanical Scalp Spa',
          serviceId: servicesBySlug['botanical-scalp-spa'].id,
          status: QueueStatus.WAITING,
          estimatedWaitMin: 25,
        },
      ],
    });
  }

  // 7. Sample Coupons
  await prisma.coupon.upsert({
    where: { code: 'QUEEN10' },
    update: {},
    create: {
      code: 'QUEEN10',
      title: 'Welcome Privilege — 10% Off Studio Rituals',
      discountType: CommissionType.PERCENTAGE,
      discountValue: 10,
      minBillInr: 3000,
      maxDiscountInr: 2500,
      usageCount: 18,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'BRIDAL2500' },
    update: {},
    create: {
      code: 'BRIDAL2500',
      title: 'Bridal Suite Privilege — ₹2,500 Off',
      discountType: CommissionType.FLAT,
      discountValue: 2500,
      minBillInr: 18000,
      usageCount: 7,
      isActive: true,
    },
  });

  const customerDiya = await prisma.user.upsert({
    where: { phone: '9820451293' },
    update: { name: 'Diya Malhotra', role: Role.CUSTOMER },
    create: {
      name: 'Diya Malhotra',
      email: 'diya.malhotra@example.in',
      phone: '9820451293',
      role: Role.CUSTOMER,
    },
  });

  const customerIshita = await prisma.user.upsert({
    where: { phone: '9820451294' },
    update: { name: 'Ishita Rao', role: Role.CUSTOMER },
    create: {
      name: 'Ishita Rao',
      email: 'ishita.rao@example.in',
      phone: '9820451294',
      role: Role.CUSTOMER,
    },
  });

  // 8. Sample Appointments & Invoices across Stylists and Weekdays
  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const sampleAppointments = [
    {
      bookingCode: 'TQ-2026-1041',
      customerId: sampleCustomer.id,
      stylistId: stylistKavya.id,
      serviceId: servicesBySlug['24k-gold-hydrafacial'].id,
      scheduledAt: new Date(nowMs + 1 * dayMs),
      durationMinutes: 75,
      status: AppointmentStatus.CONFIRMED,
      source: 'WEBSITE',
      totalInr: 5500,
    },
    {
      bookingCode: 'TQ-2026-1042',
      customerId: customerDiya.id,
      stylistId: stylistMeera.id,
      serviceId: servicesBySlug['bridal-couture-makeup'].id,
      scheduledAt: new Date(nowMs + 2 * dayMs),
      durationMinutes: 180,
      status: AppointmentStatus.CONFIRMED,
      source: 'AFFILIATE',
      affiliateCode: 'RHEA15',
      totalInr: 24999,
    },
    {
      bookingCode: 'TQ-2026-1043',
      customerId: customerIshita.id,
      stylistId: stylistAarav.id,
      serviceId: servicesBySlug['keratin-silk-ritual'].id,
      scheduledAt: new Date(nowMs - 1 * dayMs),
      durationMinutes: 150,
      status: AppointmentStatus.COMPLETED,
      source: 'WEBSITE',
      totalInr: 6800,
    },
    {
      bookingCode: 'TQ-2026-1044',
      customerId: customerDiya.id,
      stylistId: stylistKavya.id,
      serviceId: servicesBySlug['glass-skin-oxygen-therapy'].id,
      scheduledAt: new Date(nowMs - 2 * dayMs),
      durationMinutes: 60,
      status: AppointmentStatus.COMPLETED,
      source: 'FRONT_DESK',
      totalInr: 4200,
    },
    {
      bookingCode: 'TQ-2026-1045',
      customerId: sampleCustomer.id,
      stylistId: stylistMeera.id,
      serviceId: servicesBySlug['engagement-sangeet-glam'].id,
      scheduledAt: new Date(nowMs + 3 * dayMs),
      durationMinutes: 120,
      status: AppointmentStatus.CONFIRMED,
      source: 'WEBSITE',
      totalInr: 14500,
    },
    {
      bookingCode: 'TQ-2026-1046',
      customerId: customerIshita.id,
      stylistId: stylistAarav.id,
      serviceId: servicesBySlug['balayage-gloss-color'].id,
      scheduledAt: new Date(nowMs - 3 * dayMs),
      durationMinutes: 180,
      status: AppointmentStatus.COMPLETED,
      source: 'AFFILIATE',
      affiliateCode: 'RHEA15',
      totalInr: 9500,
    },
  ];

  for (const appt of sampleAppointments) {
    await prisma.appointment.upsert({
      where: { bookingCode: appt.bookingCode },
      update: {},
      create: appt,
    });
  }

  const sampleInvoices = [
    {
      invoiceNumber: 'TQ-INV-1001',
      customerId: sampleCustomer.id,
      customerName: sampleCustomer.name,
      customerPhone: sampleCustomer.phone,
      stylistId: stylistMeera.id,
      subtotalInr: 18500,
      discountInr: 0,
      gstApplied: false,
      gstAmountInr: 0,
      totalInr: 18500,
      paymentMethod: PaymentMethod.UPI,
      affiliateCode: 'RHEA15',
      itemDesc: 'Pre-Bridal Glow Ritual (5 Sittings)',
    },
    {
      invoiceNumber: 'TQ-INV-1002',
      customerId: customerDiya.id,
      customerName: customerDiya.name,
      customerPhone: customerDiya.phone,
      stylistId: stylistAarav.id,
      subtotalInr: 6800,
      discountInr: 680,
      gstApplied: false,
      gstAmountInr: 0,
      totalInr: 6120,
      paymentMethod: PaymentMethod.CARD,
      couponCode: 'QUEEN10',
      itemDesc: 'Keratin Silk Ritual',
    },
    {
      invoiceNumber: 'TQ-INV-1003',
      customerId: customerIshita.id,
      customerName: customerIshita.name,
      customerPhone: customerIshita.phone,
      stylistId: stylistKavya.id,
      subtotalInr: 5500,
      discountInr: 0,
      gstApplied: false,
      gstAmountInr: 0,
      totalInr: 5500,
      paymentMethod: PaymentMethod.UPI,
      itemDesc: '24K Gold HydraFacial',
    },
    {
      invoiceNumber: 'TQ-INV-1004',
      customerId: customerDiya.id,
      customerName: customerDiya.name,
      customerPhone: customerDiya.phone,
      stylistId: stylistMeera.id,
      subtotalInr: 24999,
      discountInr: 2500,
      gstApplied: false,
      gstAmountInr: 0,
      totalInr: 22499,
      paymentMethod: PaymentMethod.SPLIT,
      couponCode: 'BRIDAL2500',
      affiliateCode: 'RHEA15',
      itemDesc: 'Bridal Couture Makeup',
    },
    {
      invoiceNumber: 'TQ-INV-1005',
      customerId: customerIshita.id,
      customerName: customerIshita.name,
      customerPhone: customerIshita.phone,
      stylistId: stylistAarav.id,
      subtotalInr: 9500,
      discountInr: 0,
      gstApplied: false,
      gstAmountInr: 0,
      totalInr: 9500,
      paymentMethod: PaymentMethod.CASH,
      itemDesc: 'Balayage & Gloss Color',
    },
    {
      invoiceNumber: 'TQ-INV-1006',
      customerId: sampleCustomer.id,
      customerName: sampleCustomer.name,
      customerPhone: sampleCustomer.phone,
      stylistId: stylistKavya.id,
      subtotalInr: 4200,
      discountInr: 420,
      gstApplied: false,
      gstAmountInr: 0,
      totalInr: 3780,
      paymentMethod: PaymentMethod.UPI,
      couponCode: 'QUEEN10',
      itemDesc: 'Glass Skin Oxygen Therapy',
    },
  ];

  for (const inv of sampleInvoices) {
    const { itemDesc, ...invFields } = inv;
    await prisma.invoice.upsert({
      where: { invoiceNumber: inv.invoiceNumber },
      update: {},
      create: {
        ...invFields,
        items: {
          create: [
            {
              description: itemDesc,
              quantity: 1,
              unitPriceInr: inv.subtotalInr,
              totalInr: inv.subtotalInr,
              stylistId: inv.stylistId,
            },
          ],
        },
      },
    });
  }

  // 9. Sample Job Openings
  const jobCount = await prisma.jobOpening.count();
  if (jobCount === 0) {
    await prisma.jobOpening.createMany({
      data: [
        {
          title: 'Senior Bridal Makeup Artist',
          department: 'Bridal Atelier',
          experience: '4+ Years Luxury Studio',
          description: 'Lead HD and airbrush bridal sittings alongside Bhoomika Sharma.',
        },
        {
          title: 'Master Hair Colorist & Keratin Specialist',
          department: 'Hair Studio',
          experience: '3+ Years',
          description: 'Specialize in dimensional balayage, glossing, and restorative keratin rituals.',
        },
        {
          title: 'Clinical Aesthetician',
          department: 'Skin & Facials',
          experience: '2+ Years',
          description: 'Deliver HydraFacial MD, oxygen infusions, and pre-bridal skin programs.',
        },
      ],
    });
  }

  console.log(
    `Seed complete! Super Admin: ${superAdmin.name} (${superAdmin.phone}), Stylists: 3, Categories: ${categoryData.length}, Services: ${servicesData.length}, Packages: ${packagesData.length}.`
  );
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
