import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();
const AUTH_SECRET =
  process.env.AUTH_SECRET || "revuloop-crm-local-dev-secret-key-change-in-prod";

function hashPassword(password: string): string {
  return crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(password)
    .digest("hex");
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

async function main() {
  console.log("Seeding RevuLoop CRM database...");

  // Clear existing data cleanly in dependency order
  await prisma.notification.deleteMany();
  await prisma.paymentTransaction.deleteMany();
  await prisma.loyaltyTransaction.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.socialComment.deleteMany();
  await prisma.socialPost.deleteMany();
  await prisma.googleReview.deleteMany();
  await prisma.whatsAppMessage.deleteMany();
  await prisma.whatsAppTemplate.deleteMany();
  await prisma.followUpTask.deleteMany();
  await prisma.complaintTicket.deleteMany();
  await prisma.privateFeedback.deleteMany();
  await prisma.posBillItem.deleteMany();
  await prisma.posBill.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.platformInvoice.deleteMany();
  await prisma.business.deleteMany();

  const pwHash = hashPassword("demo123");

  // 1. Businesses (Workspaces)
  const luxeGlow = await prisma.business.create({
    data: {
      name: "LuxeGlow Salon & Spa",
      industry: "Beauty, Salon & Wellness",
      planName: "GROWTH",
      subscriptionStatus: "ACTIVE",
      renewalDate: daysFromNow(22),
      monthlyPrice: 249,
      storageUsedMb: 412.8,
      storageLimitMb: 5120,
      aiTokensUsed: 18420,
      aiTokenLimit: 500000,
      messagesUsed: 1420,
      messageLimit: 10000,
      customFieldsSchema: JSON.stringify([
        { key: "hairType", label: "Hair / Skin Type", type: "text" },
        { key: "preferredDrink", label: "Welcome Beverage", type: "text" },
        { key: "allergies", label: "Product Allergies", type: "text" },
      ]),
      slaHoursLow: 48,
      slaHoursMedium: 24,
      slaHoursHigh: 8,
      slaHoursCritical: 2,
      whatsappFrequencyLimitDays: 7,
      socialPublishingPilot: true,
    },
  });

  const artisanBistro = await prisma.business.create({
    data: {
      name: "Artisan Coffee & Bistro",
      industry: "Hospitality & Dining",
      planName: "ENTERPRISE",
      subscriptionStatus: "ACTIVE",
      renewalDate: daysFromNow(14),
      monthlyPrice: 499,
      storageUsedMb: 980.2,
      storageLimitMb: 20480,
      aiTokensUsed: 42150,
      aiTokenLimit: 2000000,
      messagesUsed: 4810,
      messageLimit: 50000,
      customFieldsSchema: JSON.stringify([
        { key: "dietaryPref", label: "Dietary Preference", type: "text" },
        { key: "seatingPref", label: "Preferred Seating", type: "text" },
      ]),
      socialPublishingPilot: false,
    },
  });

  // Platform Invoices for Ighna Admin
  await prisma.platformInvoice.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        invoiceNumber: "INV-IGH-2026-101",
        amount: 249,
        status: "PAID",
        billingPeriod: "Nov 2026",
        dueDate: daysAgo(30),
        paidAt: daysAgo(31),
      },
      {
        businessId: luxeGlow.id,
        invoiceNumber: "INV-IGH-2026-112",
        amount: 249,
        status: "PENDING",
        billingPeriod: "Dec 2026",
        dueDate: daysFromNow(5),
      },
      {
        businessId: artisanBistro.id,
        invoiceNumber: "INV-IGH-2026-102",
        amount: 499,
        status: "PAID",
        billingPeriod: "Nov 2026",
        dueDate: daysAgo(25),
        paidAt: daysAgo(26),
      },
    ],
  });

  // 2. Branches
  const downtownBranch = await prisma.branch.create({
    data: {
      businessId: luxeGlow.id,
      name: "Downtown Flagship",
      code: "LG-DT",
      address: "Boulevard Plaza Tower 1, Downtown Dubai",
      phone: "+971 4 555 0101",
      googleLocationId: "places/ChIJ_luxeglow_downtown",
      googleConnected: true,
      googleAvgRating: 4.7,
      googleReviewCount: 184,
      googleLastSyncAt: daysAgo(0),
      fbPageId: "fb_page_luxeglow_dt",
      fbPageName: "LuxeGlow Downtown",
      fbConnected: true,
      igAccountId: "ig_luxeglow_official",
      igUsername: "@luxeglow.downtown",
      igConnected: true,
      socialLastSyncAt: daysAgo(0),
    },
  });

  const marinaBranch = await prisma.branch.create({
    data: {
      businessId: luxeGlow.id,
      name: "Marina Walk Studio",
      code: "LG-MW",
      address: "Marina Promenade Pier 7, Dubai Marina",
      phone: "+971 4 555 0202",
      googleLocationId: "places/ChIJ_luxeglow_marina",
      googleConnected: true,
      googleAvgRating: 4.5,
      googleReviewCount: 92,
      googleLastSyncAt: daysAgo(1),
      fbPageId: "fb_page_luxeglow_mw",
      fbPageName: "LuxeGlow Marina",
      fbConnected: true,
      igConnected: false,
      socialLastSyncAt: daysAgo(2),
    },
  });

  const bistroBranch = await prisma.branch.create({
    data: {
      businessId: artisanBistro.id,
      name: "Business Bay Roastery",
      code: "AB-BB",
      address: "Bay Square Bldg 4, Business Bay",
      phone: "+971 4 555 0303",
      googleConnected: true,
      googleAvgRating: 4.8,
      googleReviewCount: 310,
      googleLastSyncAt: daysAgo(0),
    },
  });

  // 3. Users & Roles
  const ighnaAdmin = await prisma.user.create({
    data: {
      name: "Zayd Al-Mansoor",
      email: "admin@ighna.io",
      passwordHash: pwHash,
      role: "IGHNA_ADMIN",
      title: "Platform Administrator",
      phone: "+971 50 100 0001",
    },
  });

  const ownerGm = await prisma.user.create({
    data: {
      businessId: luxeGlow.id,
      assignedBranchIds: JSON.stringify([downtownBranch.id, marinaBranch.id]),
      name: "Nadia Kareem",
      email: "owner@luxeglow.ae",
      passwordHash: pwHash,
      role: "OWNER_GM",
      title: "Owner & General Manager",
      phone: "+971 50 200 0001",
    },
  });

  const branchManager = await prisma.user.create({
    data: {
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      assignedBranchIds: JSON.stringify([downtownBranch.id]),
      name: "Omar Haddad",
      email: "manager.downtown@luxeglow.ae",
      passwordHash: pwHash,
      role: "BRANCH_MANAGER",
      title: "Downtown Branch Manager",
      phone: "+971 50 300 0001",
    },
  });

  const staffMaya = await prisma.user.create({
    data: {
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      assignedBranchIds: JSON.stringify([downtownBranch.id]),
      name: "Maya Lin",
      email: "maya@luxeglow.ae",
      passwordHash: pwHash,
      role: "STAFF",
      title: "Senior Hair Stylist",
      phone: "+971 50 400 0001",
    },
  });

  const staffTariq = await prisma.user.create({
    data: {
      businessId: luxeGlow.id,
      branchId: marinaBranch.id,
      assignedBranchIds: JSON.stringify([marinaBranch.id]),
      name: "Tariq Nasser",
      email: "tariq@luxeglow.ae",
      passwordHash: pwHash,
      role: "STAFF",
      title: "Master Colorist",
      phone: "+971 50 400 0002",
    },
  });

  // Staff member with 0 feedback responses to demonstrate "No data" instead of 0.0
  const staffElena = await prisma.user.create({
    data: {
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      assignedBranchIds: JSON.stringify([downtownBranch.id]),
      name: "Elena Rostova",
      email: "elena@luxeglow.ae",
      passwordHash: pwHash,
      role: "STAFF",
      title: "Junior Aesthetician",
      phone: "+971 50 400 0003",
    },
  });

  await prisma.user.create({
    data: {
      businessId: artisanBistro.id,
      branchId: bistroBranch.id,
      assignedBranchIds: JSON.stringify([bistroBranch.id]),
      name: "Karim Saleh",
      email: "owner@artisanbistro.ae",
      passwordHash: pwHash,
      role: "OWNER_GM",
      title: "Managing Partner",
    },
  });

  // 4. Services
  const svcHaircut = await prisma.service.create({
    data: {
      businessId: luxeGlow.id,
      name: "Signature Haircut & Blowout",
      category: "Hair",
      price: 220,
      durationMinutes: 60,
      serviceDueDays: 30,
    },
  });

  const svcBalayage = await prisma.service.create({
    data: {
      businessId: luxeGlow.id,
      name: "Balayage & Gloss Color",
      category: "Color",
      price: 680,
      durationMinutes: 150,
      serviceDueDays: 60,
    },
  });

  const svcFacial = await prisma.service.create({
    data: {
      businessId: luxeGlow.id,
      name: "HydraGlow Express Facial",
      category: "Skin & Spa",
      price: 390,
      durationMinutes: 45,
      serviceDueDays: 28,
    },
  });

  const svcKeratin = await prisma.service.create({
    data: {
      businessId: luxeGlow.id,
      name: "Silk Keratin Smoothing",
      category: "Treatments",
      price: 850,
      durationMinutes: 120,
      serviceDueDays: 90,
    },
  });

  // 5. Customers
  const todayBirthday = new Date();
  todayBirthday.setFullYear(1994);

  const custAmina = await prisma.customer.create({
    data: {
      customerCode: "CUST-1001",
      businessId: luxeGlow.id,
      primaryBranchId: downtownBranch.id,
      name: "Amina Al-Zahra",
      mobile: "+971501234501",
      email: "amina.zahra@example.com",
      whatsappOptIn: true,
      marketingOptIn: true,
      preferredLanguage: "en",
      preferredStaffId: staffMaya.id,
      preferredServiceId: svcHaircut.id,
      birthday: todayBirthday,
      preferencesNotes: "Prefers sulfate-free shampoo and quiet chair near window.",
      customFields: JSON.stringify({
        hairType: "Wavy / Medium",
        preferredDrink: "Iced Matcha Latte",
        allergies: "None",
      }),
      loyaltyPoints: 640,
      loyaltyTier: "GOLD",
    },
  });

  const custLayla = await prisma.customer.create({
    data: {
      customerCode: "CUST-1002",
      businessId: luxeGlow.id,
      primaryBranchId: downtownBranch.id,
      name: "Layla Hassan",
      mobile: "+971501234502",
      email: "layla.h@example.com",
      whatsappOptIn: true,
      marketingOptIn: true,
      preferredLanguage: "ar",
      preferredStaffId: staffMaya.id,
      preferredServiceId: svcFacial.id,
      preferencesNotes: "Sensitive skin — avoid strong fragrances.",
      customFields: JSON.stringify({
        hairType: "Dry / Sensitive Scalp",
        preferredDrink: "Mint Tea",
        allergies: "Fragrance oil",
      }),
      loyaltyPoints: 210,
      loyaltyTier: "SILVER",
    },
  });

  const custSara = await prisma.customer.create({
    data: {
      customerCode: "CUST-1003",
      businessId: luxeGlow.id,
      primaryBranchId: marinaBranch.id,
      name: "Sara Al-Maktoum",
      mobile: "+971501234503",
      email: "sara.m@example.com",
      whatsappOptIn: true,
      marketingOptIn: false, // Opted out of marketing!
      preferredLanguage: "en",
      preferredStaffId: staffTariq.id,
      preferredServiceId: svcBalayage.id,
      loyaltyPoints: 1250,
      loyaltyTier: "PLATINUM",
    },
  });

  const custDaniel = await prisma.customer.create({
    data: {
      customerCode: "CUST-1004",
      businessId: luxeGlow.id,
      primaryBranchId: downtownBranch.id,
      name: "Daniel Mercer",
      mobile: "+971501234504",
      email: "d.mercer@example.com",
      whatsappOptIn: true,
      marketingOptIn: true,
      preferredLanguage: "en",
      preferredStaffId: staffMaya.id,
      preferredServiceId: svcHaircut.id,
      birthday: todayBirthday,
      loyaltyPoints: 90,
      loyaltyTier: "BRONZE",
    },
  });

  const custNoor = await prisma.customer.create({
    data: {
      customerCode: "CUST-1005",
      businessId: luxeGlow.id,
      primaryBranchId: marinaBranch.id,
      name: "Noor Al-Farsi",
      mobile: "+971501230000", // ends with 0000 to show delivery failure example too
      email: "noor.f@example.com",
      whatsappOptIn: false, // Opted out of WhatsApp!
      marketingOptIn: false,
      preferredLanguage: "ar",
      preferredStaffId: staffTariq.id,
      preferredServiceId: svcKeratin.id,
      loyaltyPoints: 400,
      loyaltyTier: "SILVER",
    },
  });

  // 6. Visits + POS Bills + Line Items + Payments
  // Visit 1: Amina (Returning, happy 5/5 staff, 4/5 service - matches Section 22 scenario)
  const visit1 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-001",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custAmina.id,
      staffId: staffMaya.id,
      serviceId: svcHaircut.id,
      visitDate: daysAgo(35),
      status: "COMPLETED",
      paymentStatus: "PAID",
      posReference: "POS-DT-8801",
      notes: "Service-due window now active (35 days ago vs 30-day cycle).",
      feedbackRequestSent: true,
      googleInviteSent: true,
    },
  });

  const bill1 = await prisma.posBill.create({
    data: {
      billNumber: "POS-DT-8801",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custAmina.id,
      visitId: visit1.id,
      subtotal: 220,
      discountAmount: 0,
      totalAmount: 220,
      paidAmount: 220,
      balanceDue: 0,
      paymentStatus: "PAID",
      transactionDate: daysAgo(35),
      items: {
        create: [
          {
            serviceId: svcHaircut.id,
            staffId: staffMaya.id,
            itemName: svcHaircut.name,
            quantity: 1,
            unitPrice: 220,
            lineTotal: 220,
          },
        ],
      },
    },
  });

  await prisma.paymentTransaction.create({
    data: {
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custAmina.id,
      billId: bill1.id,
      amount: 220,
      method: "CARD",
      provider: "STRIPE_SIM",
      providerRef: "ch_sim_8801",
      status: "SUCCEEDED",
      createdAt: daysAgo(35),
    },
  });

  // Visit 2: Amina second visit (makes her Returning!)
  const visit2 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-002",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custAmina.id,
      staffId: staffMaya.id,
      serviceId: svcFacial.id,
      visitDate: daysAgo(4),
      status: "COMPLETED",
      paymentStatus: "PAID",
      posReference: "POS-DT-8845",
      notes: "Loved the HydraGlow serum.",
      feedbackRequestSent: true,
      googleInviteSent: false, // returning visitor
    },
  });

  await prisma.posBill.create({
    data: {
      billNumber: "POS-DT-8845",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custAmina.id,
      visitId: visit2.id,
      subtotal: 390,
      discountAmount: 0,
      totalAmount: 390,
      paidAmount: 390,
      balanceDue: 0,
      paymentStatus: "PAID",
      transactionDate: daysAgo(4),
      items: {
        create: [
          {
            serviceId: svcFacial.id,
            staffId: staffMaya.id,
            itemName: svcFacial.name,
            quantity: 1,
            unitPrice: 390,
            lineTotal: 390,
          },
        ],
      },
    },
  });

  // Visit 3: Layla (Complaint feedback + AI Draft Ready + Open Ticket!)
  const visit3 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-003",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custLayla.id,
      staffId: staffMaya.id,
      serviceId: svcFacial.id,
      visitDate: daysAgo(2),
      status: "COMPLETED",
      paymentStatus: "PARTIAL",
      posReference: "POS-DT-8860",
      notes: "Appointment started 25 minutes late due to room turnover.",
      feedbackRequestSent: true,
      googleInviteSent: true,
    },
  });

  const bill3 = await prisma.posBill.create({
    data: {
      billNumber: "POS-DT-8860",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custLayla.id,
      visitId: visit3.id,
      subtotal: 390,
      discountAmount: 0,
      totalAmount: 390,
      paidAmount: 200,
      balanceDue: 190,
      paymentStatus: "PARTIAL",
      transactionDate: daysAgo(2),
      items: {
        create: [
          {
            serviceId: svcFacial.id,
            staffId: staffMaya.id,
            itemName: svcFacial.name,
            quantity: 1,
            unitPrice: 390,
            lineTotal: 390,
          },
        ],
      },
    },
  });

  await prisma.paymentTransaction.create({
    data: {
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custLayla.id,
      billId: bill3.id,
      amount: 200,
      method: "CARD",
      provider: "STRIPE_SIM",
      providerRef: "ch_sim_8860",
      status: "SUCCEEDED",
      createdAt: daysAgo(2),
    },
  });

  // Visit 4: Sara (High-value Marina visit, Paid)
  const visit4 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-004",
      businessId: luxeGlow.id,
      branchId: marinaBranch.id,
      customerId: custSara.id,
      staffId: staffTariq.id,
      serviceId: svcBalayage.id,
      visitDate: daysAgo(1),
      status: "COMPLETED",
      paymentStatus: "PAID",
      posReference: "POS-MW-4410",
      feedbackRequestSent: true,
      googleInviteSent: true,
    },
  });

  await prisma.posBill.create({
    data: {
      billNumber: "POS-MW-4410",
      businessId: luxeGlow.id,
      branchId: marinaBranch.id,
      customerId: custSara.id,
      visitId: visit4.id,
      subtotal: 680,
      discountAmount: 50,
      couponCode: "VIP50",
      totalAmount: 630,
      paidAmount: 630,
      balanceDue: 0,
      paymentStatus: "PAID",
      transactionDate: daysAgo(1),
      items: {
        create: [
          {
            serviceId: svcBalayage.id,
            staffId: staffTariq.id,
            itemName: svcBalayage.name,
            quantity: 1,
            unitPrice: 680,
            lineTotal: 680,
          },
        ],
      },
    },
  });

  // Visit 5: Daniel (First-time visitor with pending feedback link ready for demo!)
  const visit5 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-005",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custDaniel.id,
      staffId: staffMaya.id,
      serviceId: svcHaircut.id,
      visitDate: daysAgo(0),
      status: "COMPLETED",
      paymentStatus: "UNPAID",
      posReference: "POS-DT-8899",
      notes: "First-time visitor — awaiting feedback submission via /f/fb-daniel-005",
      feedbackRequestSent: true,
      googleInviteSent: true,
    },
  });

  await prisma.posBill.create({
    data: {
      billNumber: "POS-DT-8899",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custDaniel.id,
      visitId: visit5.id,
      subtotal: 220,
      discountAmount: 0,
      totalAmount: 220,
      paidAmount: 0,
      balanceDue: 220,
      paymentStatus: "UNPAID",
      transactionDate: daysAgo(0),
      items: {
        create: [
          {
            serviceId: svcHaircut.id,
            staffId: staffMaya.id,
            itemName: svcHaircut.name,
            quantity: 1,
            unitPrice: 220,
            lineTotal: 220,
          },
        ],
      },
    },
  });

  // Visit 6: Noor (Inactive 80 days ago at Marina)
  const visit6 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-006",
      businessId: luxeGlow.id,
      branchId: marinaBranch.id,
      customerId: custNoor.id,
      staffId: staffTariq.id,
      serviceId: svcKeratin.id,
      visitDate: daysAgo(80),
      status: "COMPLETED",
      paymentStatus: "PAID",
      posReference: "POS-MW-4100",
      feedbackRequestSent: false,
      googleInviteSent: false,
    },
  });

  await prisma.posBill.create({
    data: {
      billNumber: "POS-MW-4100",
      businessId: luxeGlow.id,
      branchId: marinaBranch.id,
      customerId: custNoor.id,
      visitId: visit6.id,
      subtotal: 850,
      discountAmount: 0,
      totalAmount: 850,
      paidAmount: 850,
      balanceDue: 0,
      paymentStatus: "PAID",
      transactionDate: daysAgo(80),
      items: {
        create: [
          {
            serviceId: svcKeratin.id,
            staffId: staffTariq.id,
            itemName: svcKeratin.name,
            quantity: 1,
            unitPrice: 850,
            lineTotal: 850,
          },
        ],
      },
    },
  });

  // 7. Private Feedback (Separate from Google Reviews)
  await prisma.privateFeedback.create({
    data: {
      token: "fb-amina-001",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custAmina.id,
      visitId: visit1.id,
      staffId: staffMaya.id,
      serviceId: svcHaircut.id,
      staffRating: 5,
      serviceRating: 4,
      comment: "Maya was wonderful as always! Reception check-in took a few extra minutes.",
      submittedAt: daysAgo(35),
      status: "REVIEWED",
      aiSentiment: "POSITIVE",
      aiTopic: "Staff Professionalism",
      aiSummary: "Customer praised Maya (5/5) and rated service 4/5 with minor wait note.",
      aiDraftReply:
        "Thank you so much, Amina! We are thrilled you loved your haircut with Maya and we will streamline check-in for your next visit.",
      aiDraftLanguage: "en",
      aiTokensUsed: 240,
      replyStatus: "APPROVED_SENT",
      approvedReply:
        "Thank you so much, Amina! We are thrilled you loved your haircut with Maya and we will streamline check-in for your next visit.",
      approvedByUserId: ownerGm.id,
      replySentAt: daysAgo(34),
    },
  });

  const fbLayla = await prisma.privateFeedback.create({
    data: {
      token: "fb-layla-003",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custLayla.id,
      visitId: visit3.id,
      staffId: staffMaya.id,
      serviceId: svcFacial.id,
      staffRating: 4,
      serviceRating: 2,
      comment:
        "I had to wait 25 minutes past my appointment time and the treatment room felt cold. Maya tried to help but the delay was disappointing.",
      submittedAt: daysAgo(2),
      status: "SUBMITTED",
      aiSentiment: "COMPLAINT",
      aiTopic: "Wait Time & Scheduling",
      aiSummary:
        "Customer reported a 25-minute wait and cold treatment room during HydraGlow Express Facial.",
      aiDraftReply:
        "مرحباً ليلى، نعتذر بشدة عن التأخير وبرودة الغرفة خلال زيارتك لفرع داون تاون. سيتواصل معك مدير الفرع اليوم لتعويضك وضمان تجربة مثالية.",
      aiDraftLanguage: "ar",
      aiTokensUsed: 310,
      replyStatus: "DRAFT_READY", // Ready for staff review & approval!
    },
  });

  await prisma.privateFeedback.create({
    data: {
      token: "fb-sara-004",
      businessId: luxeGlow.id,
      branchId: marinaBranch.id,
      customerId: custSara.id,
      visitId: visit4.id,
      staffId: staffTariq.id,
      serviceId: svcBalayage.id,
      staffRating: 5,
      serviceRating: 5,
      comment: "Best balayage in Dubai! Tariq nailed the exact tone.",
      submittedAt: daysAgo(1),
      status: "REVIEWED",
      aiSentiment: "POSITIVE",
      aiTopic: "Balayage & Gloss Color Quality",
      aiSummary: "Enthusiastic 5/5 praise for Tariq's balayage color matching.",
      aiDraftReply:
        "Thank you Sara! Tariq and our Marina Walk team are delighted you love your new balayage!",
      aiDraftLanguage: "en",
      aiTokensUsed: 195,
      replyStatus: "APPROVED_SENT",
      approvedReply:
        "Thank you Sara! Tariq and our Marina Walk team are delighted you love your new balayage!",
      approvedByUserId: ownerGm.id,
      replySentAt: daysAgo(0),
    },
  });

  // Pending feedback link for Daniel
  await prisma.privateFeedback.create({
    data: {
      token: "fb-daniel-005",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custDaniel.id,
      visitId: visit5.id,
      staffId: staffMaya.id,
      serviceId: svcHaircut.id,
      status: "PENDING_RESPONSE",
      replyStatus: "NONE",
    },
  });

  // 8. Complaints & Service Recovery
  const complaint1 = await prisma.complaintTicket.create({
    data: {
      ticketNumber: "CMP-2026-001",
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      customerId: custLayla.id,
      visitId: visit3.id,
      serviceId: svcFacial.id,
      staffId: staffMaya.id,
      feedbackId: fbLayla.id,
      description:
        "25-minute appointment delay and cold treatment room during HydraGlow Express Facial.",
      severity: "HIGH",
      assignedToId: branchManager.id,
      dueDate: daysFromNow(1),
      status: "IN_PROGRESS",
    },
  });

  await prisma.complaintTicket.create({
    data: {
      ticketNumber: "CMP-2026-002",
      businessId: luxeGlow.id,
      branchId: marinaBranch.id,
      customerId: custNoor.id,
      visitId: visit6.id,
      serviceId: svcKeratin.id,
      staffId: staffTariq.id,
      description: "Billing discount coupon was not applied at checkout.",
      severity: "MEDIUM",
      assignedToId: ownerGm.id,
      dueDate: daysAgo(1),
      status: "RESOLVED",
      resolutionAction: "GOODWILL_CODE",
      goodwillCouponCode: "CARE20-NOOR",
      closingNotes: "Issued 20% goodwill code and apologized via phone call.",
      resolvedAt: daysAgo(2),
    },
  });

  // 9. Follow-up Tasks
  await prisma.followUpTask.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custLayla.id,
        visitId: visit3.id,
        complaintId: complaint1.id,
        type: "COMPLAINT_FOLLOWUP",
        assignedToId: branchManager.id,
        dueDate: daysFromNow(1),
        priority: "URGENT",
        status: "IN_PROGRESS",
        notes: "Call Layla in Arabic to offer complimentary redo facial or 25% goodwill code.",
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custAmina.id,
        visitId: visit1.id,
        type: "SERVICE_DUE_REMINDER",
        assignedToId: staffMaya.id,
        dueDate: daysAgo(2),
        priority: "MEDIUM",
        status: "OVERDUE",
        notes: "Haircut service-due reminder (last cut 35 days ago).",
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custDaniel.id,
        visitId: visit5.id,
        type: "CUSTOMER_CALLBACK",
        assignedToId: staffMaya.id,
        dueDate: daysFromNow(2),
        priority: "HIGH",
        status: "PENDING",
        notes: "Follow up on outstanding POS balance of AED 220.",
      },
    ],
  });

  // 10. WhatsApp Templates & Messages
  await prisma.whatsAppTemplate.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        name: "visit_bill_and_feedback",
        journeyType: "BILL_FEEDBACK",
        language: "en",
        body: "Hi {{name}}, thank you for visiting {{branch}}! Your bill {{billNumber}} (AED {{amount}}) is ready. Share quick private feedback: {{feedbackUrl}}",
        approvalStatus: "APPROVED",
      },
      {
        businessId: luxeGlow.id,
        name: "first_visit_google_invite",
        journeyType: "GOOGLE_INVITE",
        language: "en",
        body: "Hi {{name}}, thank you for choosing {{branch}} for your first visit! We'd love if you shared your experience on Google: {{googleReviewUrl}}",
        approvalStatus: "APPROVED",
      },
      {
        businessId: luxeGlow.id,
        name: "service_due_reminder",
        journeyType: "REMINDER",
        language: "en",
        body: "Hi {{name}}, it's been {{days}} days since your {{service}} with {{staff}}! Ready to book your refresh at {{branch}}?",
        approvalStatus: "APPROVED",
      },
      {
        businessId: luxeGlow.id,
        name: "birthday_treat_offer",
        journeyType: "BIRTHDAY",
        language: "en",
        body: "Happy Birthday {{name}}! Celebrate with 20% off any service at LuxeGlow this week using code BDAY20.",
        approvalStatus: "APPROVED",
      },
      {
        businessId: luxeGlow.id,
        name: "seasonal_vip_offer",
        journeyType: "OFFER",
        language: "en",
        body: "Exclusive VIP Offer for {{name}}: Enjoy a complimentary Gloss upgrade on your next visit to {{branch}}!",
        approvalStatus: "APPROVED",
      },
      {
        businessId: luxeGlow.id,
        name: "complaint_service_recovery",
        journeyType: "COMPLAINT_RECOVERY",
        language: "en",
        body: "Hi {{name}}, we sincerely apologize for the inconvenience during your visit to {{branch}}. Please accept code {{code}} for 20% off your next service.",
        approvalStatus: "APPROVED",
      },
      {
        businessId: luxeGlow.id,
        name: "feedback_thank_you_reply",
        journeyType: "FEEDBACK_REPLY",
        language: "en",
        body: "Thank you {{name}} for sharing your feedback on {{service}} with {{staff}} at {{branch}}!",
        approvalStatus: "APPROVED",
      },
    ],
  });

  await prisma.whatsAppMessage.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custAmina.id,
        visitId: visit2.id,
        templateName: "visit_bill_and_feedback",
        journeyType: "BILL_FEEDBACK",
        direction: "OUTBOUND",
        body: "Hi Amina, thank you for visiting Downtown Flagship! Your bill POS-DT-8845 (AED 390) is ready. Share quick private feedback: /f/fb-amina-002",
        status: "READ",
        sentAt: daysAgo(4),
        deliveredAt: daysAgo(4),
        readAt: daysAgo(4),
        customerReply: "Thank you, everything was great!",
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custLayla.id,
        visitId: visit3.id,
        templateName: "visit_bill_and_feedback",
        journeyType: "BILL_FEEDBACK",
        direction: "OUTBOUND",
        body: "Hi Layla, thank you for visiting Downtown Flagship! Your bill POS-DT-8890 (AED 350) is ready. Share quick private feedback: /f/fb-layla-003",
        status: "READ",
        sentAt: daysAgo(2),
        deliveredAt: daysAgo(2),
        readAt: daysAgo(2),
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custDaniel.id,
        visitId: visit5.id,
        templateName: "first_visit_google_invite",
        journeyType: "GOOGLE_INVITE",
        direction: "OUTBOUND",
        body: "Hi Daniel, thank you for choosing Downtown Flagship for your first visit! We'd love to hear your public review on Google.",
        status: "DELIVERED",
        sentAt: daysAgo(0),
        deliveredAt: daysAgo(0),
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custAmina.id,
        visitId: visit1.id,
        templateName: "first_visit_google_invite",
        journeyType: "GOOGLE_INVITE",
        direction: "OUTBOUND",
        body: "Hi Amina, thank you for choosing Downtown Flagship for your first visit! Share your experience on Google.",
        status: "READ",
        sentAt: daysAgo(35),
        deliveredAt: daysAgo(35),
        readAt: daysAgo(35),
        customerReply: "Left you a 5 star review!",
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custAmina.id,
        visitId: visit1.id,
        templateName: "service_due_reminder",
        journeyType: "REMINDER",
        direction: "OUTBOUND",
        body: "Hi Amina, it's been 30 days since your Signature Haircut & Blowout with Maya Lin! Ready to book your refresh at Downtown Flagship?",
        status: "READ",
        sentAt: daysAgo(5),
        deliveredAt: daysAgo(5),
        readAt: daysAgo(5),
        customerReply: "Yes please, booked for Friday!",
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: marinaBranch.id,
        customerId: custNoor.id,
        visitId: visit6.id,
        templateName: "service_due_reminder",
        journeyType: "REMINDER",
        direction: "OUTBOUND",
        body: "Reminder attempted prior to opt-out",
        status: "FAILED",
        failureReason: "Recipient number unreachable on WhatsApp (131026)",
        sentAt: daysAgo(15),
        isBillable: false,
        costUnits: 0,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custAmina.id,
        templateName: "birthday_treat_offer",
        journeyType: "BIRTHDAY",
        direction: "OUTBOUND",
        body: "Happy Birthday Amina Al-Zahra! Celebrate with 20% off any service at Downtown Flagship this week using code BDAY20.",
        status: "READ",
        sentAt: daysAgo(0),
        deliveredAt: daysAgo(0),
        readAt: daysAgo(0),
        customerReply: "Aww thank you LuxeGlow! Can I book Saturday at 2pm?",
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custDaniel.id,
        templateName: "birthday_treat_offer",
        journeyType: "BIRTHDAY",
        direction: "OUTBOUND",
        body: "Happy Birthday Daniel Mercer! Celebrate with 20% off any service at Downtown Flagship this week using code BDAY20.",
        status: "DELIVERED",
        sentAt: daysAgo(1),
        deliveredAt: daysAgo(1),
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custAmina.id,
        templateName: "seasonal_vip_offer",
        journeyType: "OFFER",
        direction: "OUTBOUND",
        body: "Exclusive VIP Offer for Amina Al-Zahra: Enjoy a complimentary Gloss upgrade on your next visit to Downtown Flagship!",
        status: "READ",
        sentAt: daysAgo(8),
        deliveredAt: daysAgo(8),
        readAt: daysAgo(8),
        customerReply: "Love this! Applying it on my next balayage.",
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custLayla.id,
        templateName: "seasonal_vip_offer",
        journeyType: "OFFER",
        direction: "OUTBOUND",
        body: "Exclusive VIP Offer for Layla Hassan: Enjoy a complimentary Gloss upgrade on your next visit to Downtown Flagship!",
        status: "DELIVERED",
        sentAt: daysAgo(9),
        deliveredAt: daysAgo(9),
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custDaniel.id,
        templateName: "seasonal_vip_offer",
        journeyType: "OFFER",
        direction: "OUTBOUND",
        body: "Exclusive VIP Offer for Daniel Mercer: Enjoy 15% off your second Signature Haircut at Downtown Flagship with code VIP15.",
        status: "SENT",
        sentAt: daysAgo(3),
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: marinaBranch.id,
        customerId: custNoor.id,
        visitId: visit6.id,
        templateName: "complaint_service_recovery",
        journeyType: "COMPLAINT_RECOVERY",
        direction: "OUTBOUND",
        body: "Hi Noor, we apologize for the billing discount oversight during your Keratin visit. Here is your 20% goodwill voucher: CARE20-NOOR.",
        status: "READ",
        sentAt: daysAgo(2),
        deliveredAt: daysAgo(2),
        readAt: daysAgo(2),
        customerReply: "Thank you for sorting this quickly!",
        isBillable: true,
        costUnits: 1,
      },
      {
        businessId: luxeGlow.id,
        branchId: marinaBranch.id,
        customerId: custSara.id,
        visitId: visit4.id,
        templateName: "feedback_thank_you_reply",
        journeyType: "FEEDBACK_REPLY",
        direction: "OUTBOUND",
        body: "Thank you Sara! Tariq and our Marina Walk team are delighted you love your new balayage!",
        status: "DELIVERED",
        sentAt: daysAgo(0),
        deliveredAt: daysAgo(0),
        isBillable: true,
        costUnits: 1,
      },
    ],
  });

  // 11. Google Reviews (Public & strictly separate from Private Feedback)
  await prisma.googleReview.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        externalReviewId: "g_rev_dt_1",
        reviewerName: "Sophia Jenkins",
        rating: 5,
        comment: "Stunning salon right in Downtown! Best blowout I have had all year.",
        reviewDate: daysAgo(3),
        replyText: "Thank you Sophia! Hope to welcome you back to Downtown Flagship soon.",
        repliedAt: daysAgo(2),
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        externalReviewId: "g_rev_dt_2",
        reviewerName: "Reem Al-Suwaidi",
        rating: 4,
        comment: "Great ambiance and friendly staff. Parking validation was helpful.",
        reviewDate: daysAgo(7),
      },
      {
        businessId: luxeGlow.id,
        branchId: marinaBranch.id,
        externalReviewId: "g_rev_mw_1",
        reviewerName: "Chloe Vance",
        rating: 5,
        comment: "Marina Walk Studio has amazing views and Tariq is a color genius.",
        reviewDate: daysAgo(5),
      },
    ],
  });

  // 12. Social Posts & Comments (Facebook & Instagram)
  const igPost = await prisma.socialPost.create({
    data: {
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      platform: "INSTAGRAM",
      externalPostId: "ig_post_1001",
      caption: "Dimensional Honey Balayage transformation by our creative team ✨",
      mediaType: "REEL",
      publishedAt: daysAgo(6),
      viewsCount: 14820,
      likesCount: 942,
      commentsCount: 2,
    },
  });

  const fbPost = await prisma.socialPost.create({
    data: {
      businessId: luxeGlow.id,
      branchId: marinaBranch.id,
      platform: "FACEBOOK",
      externalPostId: "fb_post_2001",
      caption: "HydraGlow Express Facial — 45 minutes to luminous skin before the weekend!",
      mediaType: "IMAGE",
      publishedAt: daysAgo(9),
      viewsCount: 5410,
      likesCount: 218,
      commentsCount: 1,
    },
  });

  await prisma.socialComment.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        postId: igPost.id,
        platform: "INSTAGRAM",
        authorName: "@mariam.style",
        commentText: "How much is the balayage package and do you have slots this Friday?",
        commentDate: daysAgo(5),
        canReply: true,
      },
      {
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        postId: igPost.id,
        platform: "INSTAGRAM",
        authorName: "@hana_dubai",
        commentText: "Obsessed with this shade!!",
        commentDate: daysAgo(4),
        replyText: "Thank you Hana! DM us anytime to book your consultation.",
        repliedAt: daysAgo(4),
        canReply: true,
      },
      {
        businessId: luxeGlow.id,
        branchId: marinaBranch.id,
        postId: fbPost.id,
        platform: "FACEBOOK",
        authorName: "Fatima Al-Hashimi",
        commentText: "Is this facial safe for sensitive skin?",
        commentDate: daysAgo(8),
        canReply: true,
      },
    ],
  });

  // 13. Campaigns
  await prisma.campaign.create({
    data: {
      businessId: luxeGlow.id,
      branchId: downtownBranch.id,
      name: "November VIP Color Refresh",
      segmentType: "HIGH_VALUE",
      templateName: "seasonal_vip_offer",
      messageBody: "Exclusive VIP Offer: Enjoy a complimentary Gloss upgrade on your next visit!",
      status: "SENT",
      targetCount: 4,
      eligibleCount: 2,
      skippedOptOutCount: 1,
      skippedFrequencyCount: 1,
      sentCount: 2,
      sentAt: daysAgo(12),
    },
  });

  // 14. Phase 3 Extensions: Coupons, Bookings, Loyalty
  await prisma.coupon.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        code: "VIP50",
        type: "FIXED",
        value: 50,
        reason: "CAMPAIGN",
        maxUses: 50,
        usedCount: 1,
        expiresAt: daysFromNow(30),
      },
      {
        businessId: luxeGlow.id,
        code: "CARE20-NOOR",
        type: "PERCENT",
        value: 20,
        reason: "GOODWILL",
        customerId: custNoor.id,
        maxUses: 1,
        usedCount: 0,
        expiresAt: daysFromNow(45),
      },
      {
        businessId: luxeGlow.id,
        code: "BDAY20",
        type: "PERCENT",
        value: 20,
        reason: "CAMPAIGN",
        maxUses: 100,
        usedCount: 0,
        expiresAt: daysFromNow(60),
      },
    ],
  });

  await prisma.booking.createMany({
    data: [
      {
        bookingCode: "BK-2026-301",
        businessId: luxeGlow.id,
        branchId: downtownBranch.id,
        customerId: custAmina.id,
        serviceId: svcHaircut.id,
        staffId: staffMaya.id,
        scheduledAt: daysFromNow(1),
        status: "CONFIRMED",
        reminderSent: true,
        notes: "Birthday refresh booking",
        source: "CRM",
      },
      {
        bookingCode: "BK-2026-302",
        businessId: luxeGlow.id,
        branchId: marinaBranch.id,
        customerId: custSara.id,
        serviceId: svcKeratin.id,
        staffId: staffTariq.id,
        scheduledAt: daysFromNow(3),
        status: "CONFIRMED",
        reminderSent: false,
        source: "ONLINE",
      },
    ],
  });

  await prisma.loyaltyTransaction.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        customerId: custAmina.id,
        visitId: visit1.id,
        points: 220,
        type: "EARN",
        description: "Earned 1 pt per AED on POS-DT-8801",
        createdAt: daysAgo(35),
      },
      {
        businessId: luxeGlow.id,
        customerId: custAmina.id,
        visitId: visit2.id,
        points: 420,
        type: "EARN",
        description: "Earned on POS-DT-8845 + Gold bonus",
        createdAt: daysAgo(4),
      },
      {
        businessId: luxeGlow.id,
        customerId: custSara.id,
        visitId: visit4.id,
        points: 630,
        type: "EARN",
        description: "Earned on Balayage POS-MW-4410",
        createdAt: daysAgo(1),
      },
    ],
  });

  // 15. Notifications
  await prisma.notification.createMany({
    data: [
      {
        businessId: luxeGlow.id,
        userId: branchManager.id,
        title: "AI Draft Ready & High-Severity Complaint",
        message: "Layla Hassan submitted 2/5 service feedback. AI prepared an Arabic reply draft awaiting approval.",
        type: "ALERT",
        linkUrl: "/feedback",
      },
      {
        businessId: luxeGlow.id,
        userId: ownerGm.id,
        title: "Overdue Service-Due Follow-Up",
        message: "Amina Al-Zahra is due for Signature Haircut & Blowout (35 days since last visit).",
        type: "WARNING",
        linkUrl: "/follow-ups",
      },
    ],
  });

  console.log("Seed completed successfully!");
  console.log("Demo accounts (password: demo123):");
  console.log(" - Ighna Admin:    admin@ighna.io");
  console.log(" - Owner / GM:     owner@luxeglow.ae");
  console.log(" - Branch Manager: manager.downtown@luxeglow.ae");
  console.log(" - Staff:          maya@luxeglow.ae");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

