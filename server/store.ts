import type {
  AuditEvent,
  BookingSource,
  CashierShift,
  Folio,
  FolioCharge,
  FolioPayment,
  GuestServiceRequest,
  GuestServiceStatus,
  HousekeepingTask,
  HousekeepingTaskStatus,
  InventoryStatus,
  MaintenanceWorkOrder,
  PaymentMethod,
  PlatformSnapshot,
  PlatformTenantControl,
  Property,
  PropertyKPI,
  Reservation,
  Room,
  RoomType,
  ServiceCatalogItem,
  WorkOrderSeverity,
  WorkOrderStatus,
} from '../src/types/domain';

function addDaysIso(baseDate: Date, days: number): string {
  const dt = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

function nightsBetween(checkIn: string, checkOut: string): number {
  const a = new Date(`${checkIn}T00:00:00Z`).getTime();
  const b = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 0;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function datesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

class HotelPlatformStore {
  private tenantControl: PlatformTenantControl;
  private properties: Property[];
  private roomTypes: RoomType[];
  private rooms: Room[];
  private reservations: Reservation[];
  private folios: Folio[];
  private cashierShifts: CashierShift[];
  private housekeepingTasks: HousekeepingTask[];
  private maintenanceOrders: MaintenanceWorkOrder[];
  private serviceCatalog: ServiceCatalogItem[];
  private guestRequests: GuestServiceRequest[];
  private auditLog: AuditEvent[];
  private seq = 1000;

  constructor() {
    const today = new Date();
    const d0 = addDaysIso(today, 0);
    const dMinus1 = addDaysIso(today, -1);
    const dPlus1 = addDaysIso(today, 1);
    const dPlus2 = addDaysIso(today, 2);
    const dPlus3 = addDaysIso(today, 3);
    const dPlus4 = addDaysIso(today, 4);
    const nowIso = today.toISOString();

    this.tenantControl = {
      companyNameEn: 'Al-Mawada Hospitality Group',
      companyNameAr: 'مجموعة المودة للضيافة',
      trialDays: 14,
      graceDays: 7,
      trialStatus: 'waived_rollout',
      trialEndsAt: addDaysIso(today, 21),
      maxProperties: 12,
      maxRooms: 500,
      overrideReason: 'Pilot property rollout active — commercial enforcement waived during Phase 1 onboarding.',
      lastUpdatedBy: 'Platform Super Admin',
    };

    this.properties = [
      {
        id: 'prop-riyadh',
        code: 'RUH-01',
        nameEn: 'Al-Nakheel Residence Riyadh',
        nameAr: 'فندق النخيل ريزيدنس الرياض',
        cityEn: 'Riyadh',
        cityAr: 'الرياض',
        category: 'hotel',
        currency: 'SAR',
        timezone: 'Asia/Riyadh',
        vatRateBps: 1500,
        municipalityFeeBps: 250,
        holdMinutes: 10,
        status: 'active',
        heroImage: 'riyadh_exterior',
        descriptionEn:
          'Flagship limestone boutique hotel in Al-Olaya featuring courtyard suites, executive lounges, and Arabic-first digital concierge.',
        descriptionAr:
          'فندق بوتيك رئيسي من الحجر الجيري في حي العليا بالرياض يضم أجنحة فاخرة وخدمات ضيافة رقمية ثنائية اللغة.',
        checkInTime: '15:00',
        checkOutTime: '12:00',
      },
      {
        id: 'prop-jeddah',
        code: 'JED-02',
        nameEn: 'Corniche Suites Jeddah',
        nameAr: 'أجنحة الكورنيش جدة',
        cityEn: 'Jeddah',
        cityAr: 'جدة',
        category: 'serviced_apartment',
        currency: 'SAR',
        timezone: 'Asia/Riyadh',
        vatRateBps: 1500,
        municipalityFeeBps: 250,
        holdMinutes: 10,
        status: 'active',
        heroImage: 'serviced_living',
        descriptionEn:
          'Sea-facing serviced residences designed for extended corporate and family stays along the North Corniche.',
        descriptionAr:
          'شقق فندقية مخدومة بإطلالة بحرية مصممة لإقامات العائلات والشركات على كورنيش جدة الشمالي.',
        checkInTime: '15:00',
        checkOutTime: '12:00',
      },
      {
        id: 'prop-alula',
        code: 'ULH-03',
        nameEn: 'Wadi AlUla Desert Chalets',
        nameAr: 'شاليهات وادي العلا الصحراوية',
        cityEn: 'AlUla',
        cityAr: 'العلا',
        category: 'chalet',
        currency: 'SAR',
        timezone: 'Asia/Riyadh',
        vatRateBps: 1500,
        municipalityFeeBps: 250,
        holdMinutes: 10,
        status: 'active',
        heroImage: 'desert_chalet',
        descriptionEn:
          'Carved sandstone private chalets with canyon plunge terraces and dedicated buggy concierge.',
        descriptionAr:
          'شاليهات خاصة منحوتة في الصخر الرملي مع مسابح مطلة على الوادي وخدمة ضيافة مخصصة.',
        checkInTime: '16:00',
        checkOutTime: '12:00',
      },
    ];

    this.roomTypes = [
      {
        id: 'rt-ruh-deluxe',
        propertyId: 'prop-riyadh',
        code: 'DLX-K',
        nameEn: 'Deluxe King Room',
        nameAr: 'غرفة ديلوكس كينج',
        maxAdults: 2,
        maxChildren: 1,
        bedConfigEn: '1 King Bed',
        bedConfigAr: 'سرير كينج كبير',
        baseRateMinor: 72000,
        weekendRateMinor: 85000,
        sizeSqm: 38,
        image: 'deluxe_king',
        amenitiesEn: ['Courtyard View', 'Espresso Machine', 'Rain Shower', 'Fiber Wi-Fi'],
        amenitiesAr: ['إطلالة على الفناء', 'آلة إسبريسو', 'دش مطري', 'إنترنت فايبر'],
      },
      {
        id: 'rt-ruh-suite',
        propertyId: 'prop-riyadh',
        code: 'EXE-S',
        nameEn: 'Executive Courtyard Suite',
        nameAr: 'جناح تنفيذي مطل على الفناء',
        maxAdults: 3,
        maxChildren: 2,
        bedConfigEn: '1 King Bed + Lounge Sofa',
        bedConfigAr: 'سرير كينج + صالة معيشة',
        baseRateMinor: 118000,
        weekendRateMinor: 135000,
        sizeSqm: 62,
        image: 'riyadh_exterior',
        amenitiesEn: ['Private Majlis', 'Walk-in Wardrobe', 'Late Check-out Priority', 'Soaking Tub'],
        amenitiesAr: ['مجلس خاص', 'غرفة ملابس', 'أولوية مغادرة متأخرة', 'حوض استحمام'],
      },
      {
        id: 'rt-jed-2br',
        propertyId: 'prop-jeddah',
        code: 'RES-2B',
        nameEn: 'Red Sea Two-Bedroom Residence',
        nameAr: 'شقة غرفتين مطلة على البحر الأحمر',
        maxAdults: 4,
        maxChildren: 2,
        bedConfigEn: '1 King + 2 Twin Beds',
        bedConfigAr: 'سرير كينج + سريرين مفردين',
        baseRateMinor: 145000,
        weekendRateMinor: 165000,
        sizeSqm: 110,
        image: 'serviced_living',
        amenitiesEn: ['Full Kitchen', 'Sea Balcony', 'Washer & Dryer', 'Dining Area'],
        amenitiesAr: ['مطبخ متكامل', 'شرفة بحرية', 'غسالة ومجفف', 'منطقة طعام'],
      },
      {
        id: 'rt-ulh-chalet',
        propertyId: 'prop-alula',
        code: 'CH-PL',
        nameEn: 'Sandstone Plunge Chalet',
        nameAr: 'شاليه صخري بمسبح خاص',
        maxAdults: 2,
        maxChildren: 2,
        bedConfigEn: '1 King Canopy Bed',
        bedConfigAr: 'سرير كينج فندقي',
        baseRateMinor: 210000,
        weekendRateMinor: 245000,
        sizeSqm: 95,
        image: 'desert_chalet',
        amenitiesEn: ['Heated Plunge Pool', 'Fire Pit Terrace', 'Stargazing Deck', 'Private Buggy'],
        amenitiesAr: ['مسبح خاص مدفأ', 'جلسة نار خارجية', 'تراس للنجوم', 'عربة جولف خاصة'],
      },
    ];

    this.rooms = [
      // Riyadh (8 rooms)
      { id: 'rm-101', propertyId: 'prop-riyadh', roomTypeId: 'rt-ruh-deluxe', roomNumber: '101', floor: 1, buildingEn: 'Main Wing', buildingAr: 'الجناح الرئيسي', inventoryStatus: 'active', occupancyStatus: 'occupied', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-102', propertyId: 'prop-riyadh', roomTypeId: 'rt-ruh-deluxe', roomNumber: '102', floor: 1, buildingEn: 'Main Wing', buildingAr: 'الجناح الرئيسي', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-103', propertyId: 'prop-riyadh', roomTypeId: 'rt-ruh-deluxe', roomNumber: '103', floor: 1, buildingEn: 'Main Wing', buildingAr: 'الجناح الرئيسي', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'dirty', maintenanceStatus: 'clear' },
      { id: 'rm-104', propertyId: 'prop-riyadh', roomTypeId: 'rt-ruh-deluxe', roomNumber: '104', floor: 1, buildingEn: 'Main Wing', buildingAr: 'الجناح الرئيسي', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-201', propertyId: 'prop-riyadh', roomTypeId: 'rt-ruh-suite', roomNumber: '201', floor: 2, buildingEn: 'Main Wing', buildingAr: 'الجناح الرئيسي', inventoryStatus: 'active', occupancyStatus: 'occupied', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-202', propertyId: 'prop-riyadh', roomTypeId: 'rt-ruh-suite', roomNumber: '202', floor: 2, buildingEn: 'Main Wing', buildingAr: 'الجناح الرئيسي', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'inspection', maintenanceStatus: 'clear' },
      { id: 'rm-203', propertyId: 'prop-riyadh', roomTypeId: 'rt-ruh-suite', roomNumber: '203', floor: 2, buildingEn: 'Main Wing', buildingAr: 'الجناح الرئيسي', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'clean', maintenanceStatus: 'reported' },
      { id: 'rm-204', propertyId: 'prop-riyadh', roomTypeId: 'rt-ruh-deluxe', roomNumber: '204', floor: 2, buildingEn: 'Main Wing', buildingAr: 'الجناح الرئيسي', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      // Jeddah (4 units)
      { id: 'rm-j301', propertyId: 'prop-jeddah', roomTypeId: 'rt-jed-2br', roomNumber: '301', floor: 3, buildingEn: 'Sea Tower', buildingAr: 'برج البحر', inventoryStatus: 'active', occupancyStatus: 'occupied', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-j302', propertyId: 'prop-jeddah', roomTypeId: 'rt-jed-2br', roomNumber: '302', floor: 3, buildingEn: 'Sea Tower', buildingAr: 'برج البحر', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-j401', propertyId: 'prop-jeddah', roomTypeId: 'rt-jed-2br', roomNumber: '401', floor: 4, buildingEn: 'Sea Tower', buildingAr: 'برج البحر', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'dirty', maintenanceStatus: 'clear' },
      { id: 'rm-j402', propertyId: 'prop-jeddah', roomTypeId: 'rt-jed-2br', roomNumber: '402', floor: 4, buildingEn: 'Sea Tower', buildingAr: 'برج البحر', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      // AlUla (4 chalets)
      { id: 'rm-a01', propertyId: 'prop-alula', roomTypeId: 'rt-ulh-chalet', roomNumber: 'V01', floor: 1, buildingEn: 'Canyon Ridge', buildingAr: 'حافة الوادي', inventoryStatus: 'active', occupancyStatus: 'occupied', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-a02', propertyId: 'prop-alula', roomTypeId: 'rt-ulh-chalet', roomNumber: 'V02', floor: 1, buildingEn: 'Canyon Ridge', buildingAr: 'حافة الوادي', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-a03', propertyId: 'prop-alula', roomTypeId: 'rt-ulh-chalet', roomNumber: 'V03', floor: 1, buildingEn: 'Canyon Ridge', buildingAr: 'حافة الوادي', inventoryStatus: 'active', occupancyStatus: 'vacant', housekeepingStatus: 'clean', maintenanceStatus: 'clear' },
      { id: 'rm-a04', propertyId: 'prop-alula', roomTypeId: 'rt-ulh-chalet', roomNumber: 'V04', floor: 1, buildingEn: 'Oasis Bend', buildingAr: 'منعطف الواحة', inventoryStatus: 'out_of_service', occupancyStatus: 'vacant', housekeepingStatus: 'dirty', maintenanceStatus: 'in_progress' },
    ];

    this.reservations = [
      {
        id: 'res-1',
        reference: 'DYF-RUH-8410',
        propertyId: 'prop-riyadh',
        roomTypeId: 'rt-ruh-deluxe',
        roomId: 'rm-101',
        guestNameEn: 'Tariq Al-Qahtani',
        guestNameAr: 'طارق القحطاني',
        guestPhone: '+966 50 000 1122',
        guestEmail: 'tariq.demo@example.sa',
        guestIdLast4: '4821',
        adults: 2,
        children: 0,
        checkInDate: dMinus1,
        checkOutDate: dPlus2,
        nights: 3,
        status: 'checked_in',
        source: 'direct_web',
        ratePerNightMinor: 72000,
        roomSubtotalMinor: 216000,
        taxMinor: 37800,
        totalMinor: 253800,
        currency: 'SAR',
        holdExpiresAt: null,
        folioId: 'fol-1',
        specialRequests: 'High floor preference, late evening coffee service',
        createdAt: nowIso,
        roomHistory: [{ roomId: 'rm-101', roomNumber: '101', movedAt: nowIso, reason: 'Initial check-in', actor: 'Front Desk' }],
      },
      {
        id: 'res-2',
        reference: 'DYF-RUH-8411',
        propertyId: 'prop-riyadh',
        roomTypeId: 'rt-ruh-suite',
        roomId: 'rm-201',
        guestNameEn: 'Noura Al-Subaie',
        guestNameAr: 'نورة السبيعي',
        guestPhone: '+966 55 000 3344',
        guestEmail: 'noura.demo@example.sa',
        guestIdLast4: '9104',
        adults: 2,
        children: 1,
        checkInDate: dMinus1,
        checkOutDate: dPlus1,
        nights: 2,
        status: 'checked_in',
        source: 'corporate',
        ratePerNightMinor: 118000,
        roomSubtotalMinor: 236000,
        taxMinor: 41300,
        totalMinor: 277300,
        currency: 'SAR',
        holdExpiresAt: null,
        folioId: 'fol-2',
        specialRequests: 'Corporate account — Riyadh Investment Forum',
        createdAt: nowIso,
        roomHistory: [{ roomId: 'rm-201', roomNumber: '201', movedAt: nowIso, reason: 'Initial check-in', actor: 'Front Desk' }],
      },
      {
        id: 'res-3',
        reference: 'DYF-RUH-8412',
        propertyId: 'prop-riyadh',
        roomTypeId: 'rt-ruh-deluxe',
        roomId: 'rm-102',
        guestNameEn: 'Faisal Al-Harbi',
        guestNameAr: 'فيصل الحربي',
        guestPhone: '+966 54 000 7788',
        guestEmail: 'faisal.demo@example.sa',
        guestIdLast4: '7310',
        adults: 1,
        children: 0,
        checkInDate: d0,
        checkOutDate: dPlus3,
        nights: 3,
        status: 'confirmed',
        source: 'phone',
        ratePerNightMinor: 72000,
        roomSubtotalMinor: 216000,
        taxMinor: 37800,
        totalMinor: 253800,
        currency: 'SAR',
        holdExpiresAt: null,
        folioId: 'fol-3',
        specialRequests: 'Arriving 17:00 from King Khalid Airport',
        createdAt: nowIso,
        roomHistory: [],
      },
      {
        id: 'res-4',
        reference: 'DYF-JED-3204',
        propertyId: 'prop-jeddah',
        roomTypeId: 'rt-jed-2br',
        roomId: 'rm-j301',
        guestNameEn: 'Lama Al-Ghamdi',
        guestNameAr: 'لمى الغامدي',
        guestPhone: '+966 56 000 9900',
        guestEmail: 'lama.demo@example.sa',
        guestIdLast4: '5519',
        adults: 3,
        children: 2,
        checkInDate: dMinus1,
        checkOutDate: dPlus4,
        nights: 5,
        status: 'checked_in',
        source: 'direct_web',
        ratePerNightMinor: 145000,
        roomSubtotalMinor: 725000,
        taxMinor: 126875,
        totalMinor: 851875,
        currency: 'SAR',
        holdExpiresAt: null,
        folioId: 'fol-4',
        specialRequests: 'Baby crib requested upon arrival',
        createdAt: nowIso,
        roomHistory: [{ roomId: 'rm-j301', roomNumber: '301', movedAt: nowIso, reason: 'Initial check-in', actor: 'Front Desk' }],
      },
      {
        id: 'res-5',
        reference: 'DYF-ULH-9102',
        propertyId: 'prop-alula',
        roomTypeId: 'rt-ulh-chalet',
        roomId: 'rm-a01',
        guestNameEn: 'Omar Al-Zahrani',
        guestNameAr: 'عمر الزهراني',
        guestPhone: '+966 53 000 4411',
        guestEmail: 'omar.demo@example.sa',
        guestIdLast4: '2048',
        adults: 2,
        children: 0,
        checkInDate: d0,
        checkOutDate: dPlus2,
        nights: 2,
        status: 'checked_in',
        source: 'direct_web',
        ratePerNightMinor: 210000,
        roomSubtotalMinor: 420000,
        taxMinor: 73500,
        totalMinor: 493500,
        currency: 'SAR',
        holdExpiresAt: null,
        folioId: 'fol-5',
        specialRequests: 'Sunset stargazing setup',
        createdAt: nowIso,
        roomHistory: [{ roomId: 'rm-a01', roomNumber: 'V01', movedAt: nowIso, reason: 'Initial check-in', actor: 'Front Desk' }],
      },
    ];

    this.folios = [
      {
        id: 'fol-1',
        propertyId: 'prop-riyadh',
        reservationId: 'res-1',
        reservationRef: 'DYF-RUH-8410',
        currency: 'SAR',
        status: 'open',
        charges: [
          {
            id: 'chg-101',
            folioId: 'fol-1',
            type: 'room_night',
            descriptionEn: 'Deluxe King Room — 3 Nights (Room 101)',
            descriptionAr: 'غرفة ديلوكس كينج — ٣ ليالٍ (غرفة ١٠١)',
            amountMinor: 216000,
            sourceReference: 'room-nights:res-1',
            createdAt: nowIso,
            createdBy: 'Night Audit System',
            reversedLineId: null,
          },
          {
            id: 'chg-102',
            folioId: 'fol-1',
            type: 'tax',
            descriptionEn: 'VAT (15%) & Municipality Fee (2.5%)',
            descriptionAr: 'ضريبة القيمة المضافة ١٥٪ ورسوم البلدية ٢.٥٪',
            amountMinor: 37800,
            sourceReference: 'tax:res-1',
            createdAt: nowIso,
            createdBy: 'Tax Engine',
            reversedLineId: null,
          },
        ],
        payments: [
          {
            id: 'pay-101',
            folioId: 'fol-1',
            method: 'pos_card',
            amountMinor: 150000,
            payerName: 'Tariq Al-Qahtani',
            referenceNumber: 'MADA-992014',
            status: 'collected',
            createdAt: nowIso,
            createdBy: 'Reception Shift #1',
          },
        ],
      },
      {
        id: 'fol-2',
        propertyId: 'prop-riyadh',
        reservationId: 'res-2',
        reservationRef: 'DYF-RUH-8411',
        currency: 'SAR',
        status: 'open',
        charges: [
          {
            id: 'chg-201',
            folioId: 'fol-2',
            type: 'room_night',
            descriptionEn: 'Executive Suite — 2 Nights (Room 201)',
            descriptionAr: 'جناح تنفيذي — ليلتان (غرفة ٢٠١)',
            amountMinor: 236000,
            sourceReference: 'room-nights:res-2',
            createdAt: nowIso,
            createdBy: 'Night Audit System',
            reversedLineId: null,
          },
          {
            id: 'chg-202',
            folioId: 'fol-2',
            type: 'tax',
            descriptionEn: 'VAT (15%) & Municipality Fee (2.5%)',
            descriptionAr: 'ضريبة القيمة المضافة ١٥٪ ورسوم البلدية ٢.٥٪',
            amountMinor: 41300,
            sourceReference: 'tax:res-2',
            createdAt: nowIso,
            createdBy: 'Tax Engine',
            reversedLineId: null,
          },
        ],
        payments: [
          {
            id: 'pay-201',
            folioId: 'fol-2',
            method: 'bank_transfer',
            amountMinor: 277300,
            payerName: 'Riyadh Investment Forum Corp',
            referenceNumber: 'IBAN-TRF-5521',
            status: 'pending_verification',
            createdAt: nowIso,
            createdBy: 'Corporate Billing',
          },
        ],
      },
      {
        id: 'fol-3',
        propertyId: 'prop-riyadh',
        reservationId: 'res-3',
        reservationRef: 'DYF-RUH-8412',
        currency: 'SAR',
        status: 'open',
        charges: [
          {
            id: 'chg-301',
            folioId: 'fol-3',
            type: 'room_night',
            descriptionEn: 'Deluxe King Room — 3 Nights (Room 102)',
            descriptionAr: 'غرفة ديلوكس كينج — ٣ ليالٍ (غرفة ١٠٢)',
            amountMinor: 216000,
            sourceReference: 'room-nights:res-3',
            createdAt: nowIso,
            createdBy: 'Reservations',
            reversedLineId: null,
          },
          {
            id: 'chg-302',
            folioId: 'fol-3',
            type: 'tax',
            descriptionEn: 'VAT (15%) & Municipality Fee (2.5%)',
            descriptionAr: 'ضريبة القيمة المضافة ١٥٪ ورسوم البلدية ٢.٥٪',
            amountMinor: 37800,
            sourceReference: 'tax:res-3',
            createdAt: nowIso,
            createdBy: 'Tax Engine',
            reversedLineId: null,
          },
        ],
        payments: [],
      },
      {
        id: 'fol-4',
        propertyId: 'prop-jeddah',
        reservationId: 'res-4',
        reservationRef: 'DYF-JED-3204',
        currency: 'SAR',
        status: 'settled',
        charges: [
          {
            id: 'chg-401',
            folioId: 'fol-4',
            type: 'room_night',
            descriptionEn: 'Red Sea 2BR Residence — 5 Nights (Unit 301)',
            descriptionAr: 'شقة غرفتين — ٥ ليالٍ (وحدة ٣٠١)',
            amountMinor: 725000,
            sourceReference: 'room-nights:res-4',
            createdAt: nowIso,
            createdBy: 'Reservations',
            reversedLineId: null,
          },
          {
            id: 'chg-402',
            folioId: 'fol-4',
            type: 'tax',
            descriptionEn: 'VAT (15%) & Municipality Fee (2.5%)',
            descriptionAr: 'ضريبة القيمة المضافة ١٥٪ ورسوم البلدية ٢.٥٪',
            amountMinor: 126875,
            sourceReference: 'tax:res-4',
            createdAt: nowIso,
            createdBy: 'Tax Engine',
            reversedLineId: null,
          },
        ],
        payments: [
          {
            id: 'pay-401',
            folioId: 'fol-4',
            method: 'pos_card',
            amountMinor: 851875,
            payerName: 'Lama Al-Ghamdi',
            referenceNumber: 'VISA-441209',
            status: 'collected',
            createdAt: nowIso,
            createdBy: 'Jeddah Front Desk',
          },
        ],
      },
      {
        id: 'fol-5',
        propertyId: 'prop-alula',
        reservationId: 'res-5',
        reservationRef: 'DYF-ULH-9102',
        currency: 'SAR',
        status: 'open',
        charges: [
          {
            id: 'chg-501',
            folioId: 'fol-5',
            type: 'room_night',
            descriptionEn: 'Sandstone Plunge Chalet — 2 Nights (V01)',
            descriptionAr: 'شاليه صخري بمسبح خاص — ليلتان (V01)',
            amountMinor: 420000,
            sourceReference: 'room-nights:res-5',
            createdAt: nowIso,
            createdBy: 'Reservations',
            reversedLineId: null,
          },
          {
            id: 'chg-502',
            folioId: 'fol-5',
            type: 'tax',
            descriptionEn: 'VAT (15%) & Municipality Fee (2.5%)',
            descriptionAr: 'ضريبة القيمة المضافة ١٥٪ ورسوم البلدية ٢.٥٪',
            amountMinor: 73500,
            sourceReference: 'tax:res-5',
            createdAt: nowIso,
            createdBy: 'Tax Engine',
            reversedLineId: null,
          },
        ],
        payments: [
          {
            id: 'pay-501',
            folioId: 'fol-5',
            method: 'cash',
            amountMinor: 250000,
            payerName: 'Omar Al-Zahrani',
            referenceNumber: 'CSH-8812',
            status: 'collected',
            createdAt: nowIso,
            createdBy: 'AlUla Reception',
          },
        ],
      },
    ];

    this.cashierShifts = [
      {
        id: 'shf-ruh-1',
        propertyId: 'prop-riyadh',
        cashierName: 'Khalid Al-Otaibi',
        outletEn: 'Main Reception Desk',
        outletAr: 'مكتب الاستقبال الرئيسي',
        openedAt: nowIso,
        closedAt: null,
        openingFloatMinor: 200000,
        expectedCashMinor: 200000,
        countedCashMinor: null,
        varianceMinor: null,
        varianceNote: '',
        status: 'open',
      },
      {
        id: 'shf-jed-1',
        propertyId: 'prop-jeddah',
        cashierName: 'Sara Al-Dosari',
        outletEn: 'Jeddah Front Desk',
        outletAr: 'استقبال أجنحة الكورنيش',
        openedAt: nowIso,
        closedAt: null,
        openingFloatMinor: 150000,
        expectedCashMinor: 150000,
        countedCashMinor: null,
        varianceMinor: null,
        varianceNote: '',
        status: 'open',
      },
      {
        id: 'shf-ulh-1',
        propertyId: 'prop-alula',
        cashierName: 'Majed Al-Anazi',
        outletEn: 'AlUla Pavilion Desk',
        outletAr: 'استقبال شاليهات العلا',
        openedAt: nowIso,
        closedAt: null,
        openingFloatMinor: 100000,
        expectedCashMinor: 350000,
        countedCashMinor: null,
        varianceMinor: null,
        varianceNote: '',
        status: 'open',
      },
    ];

    this.housekeepingTasks = [
      {
        id: 'hk-1',
        propertyId: 'prop-riyadh',
        roomId: 'rm-103',
        roomNumber: '103',
        taskType: 'turnover',
        status: 'pending',
        assigneeName: 'Amina Hassan',
        priority: 'high',
        notes: 'Departure turnover — deep sanitize bath & replenish espresso pods',
        updatedAt: nowIso,
      },
      {
        id: 'hk-2',
        propertyId: 'prop-riyadh',
        roomId: 'rm-202',
        roomNumber: '202',
        taskType: 'inspection',
        status: 'inspection',
        assigneeName: 'Fatima Al-Malki',
        priority: 'vip',
        notes: 'Supervisor sign-off required before afternoon VIP arrival',
        updatedAt: nowIso,
      },
      {
        id: 'hk-3',
        propertyId: 'prop-jeddah',
        roomId: 'rm-j401',
        roomNumber: '401',
        taskType: 'turnover',
        status: 'in_progress',
        assigneeName: 'Mona Ibrahim',
        priority: 'normal',
        notes: 'Two-bedroom residence linen refresh',
        updatedAt: nowIso,
      },
    ];

    this.maintenanceOrders = [
      {
        id: 'wo-1',
        propertyId: 'prop-riyadh',
        roomId: 'rm-203',
        roomNumber: '203',
        locationLabel: 'Suite 203 — Living HVAC',
        titleEn: 'Thermostat calibration & filter replacement',
        titleAr: 'معايرة منظم الحرارة وتبديل الفلتر',
        severity: 'medium',
        status: 'reported',
        assigneeName: 'Yasser Engineering',
        originTaskId: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'wo-2',
        propertyId: 'prop-alula',
        roomId: 'rm-a04',
        roomNumber: 'V04',
        locationLabel: 'Chalet V04 — Plunge Heater',
        titleEn: 'Pool heat pump sensor replacement',
        titleAr: 'استبدال حساس مضخة تسخين المسبح',
        severity: 'high',
        status: 'in_progress',
        assigneeName: 'Bader MEP Team',
        originTaskId: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];

    this.serviceCatalog = [
      { id: 'svc-1', propertyId: 'prop-riyadh', category: 'housekeeping', nameEn: 'Extra Feather Pillows & Prayer Mat', nameAr: 'وسائد إضافية وسجادة صلاة', billingType: 'complimentary', priceMinor: 0, slaMinutes: 15 },
      { id: 'svc-2', propertyId: 'prop-riyadh', category: 'dining', nameEn: 'Saudi Qahwa & Medjool Dates Tray', nameAr: 'دلة قهوة سعودية وتمر مجدول', billingType: 'paid', priceMinor: 8500, slaMinutes: 25 },
      { id: 'svc-3', propertyId: 'prop-riyadh', category: 'concierge', nameEn: 'Executive Airport Chauffeur (RUH)', nameAr: 'سيارة بسائق لمطار الملك خالد', billingType: 'paid', priceMinor: 28000, slaMinutes: 45 },
      { id: 'svc-4', propertyId: 'prop-riyadh', category: 'housekeeping', nameEn: 'Express Steam Press (2 Garments)', nameAr: 'كي بالبخار مستعجل (قطعتان)', billingType: 'paid', priceMinor: 6000, slaMinutes: 30 },
      { id: 'svc-5', propertyId: 'prop-jeddah', category: 'housekeeping', nameEn: 'Kitchenette Groceries Welcome Kit', nameAr: 'سلة تموين ترحيبية للمطبخ', billingType: 'paid', priceMinor: 16500, slaMinutes: 40 },
      { id: 'svc-6', propertyId: 'prop-jeddah', category: 'concierge', nameEn: 'Baby Crib & Sterilizer Setup', nameAr: 'تجهيز سرير طفل ومعقم', billingType: 'complimentary', priceMinor: 0, slaMinutes: 20 },
      { id: 'svc-7', propertyId: 'prop-alula', category: 'concierge', nameEn: 'Private Stargazing Telescope & Lanterns', nameAr: 'تلسكوب وفوانيس لمراقبة النجوم', billingType: 'complimentary', priceMinor: 0, slaMinutes: 25 },
      { id: 'svc-8', propertyId: 'prop-alula', category: 'dining', nameEn: 'Desert Sunset Grill Basket (2 Guests)', nameAr: 'سلة شواء غروب الصحراء (شخصان)', billingType: 'paid', priceMinor: 42000, slaMinutes: 60 },
    ];

    this.guestRequests = [
      {
        id: 'gsr-1',
        propertyId: 'prop-riyadh',
        reservationId: 'res-1',
        reservationRef: 'DYF-RUH-8410',
        roomId: 'rm-101',
        roomNumber: '101',
        serviceItemId: 'svc-2',
        serviceNameEn: 'Saudi Qahwa & Medjool Dates Tray',
        serviceNameAr: 'دلة قهوة سعودية وتمر مجدول',
        billingType: 'paid',
        priceMinor: 8500,
        notes: 'Please serve at 18:30',
        status: 'accepted',
        assignedDepartment: 'In-Room Dining',
        postedToFolio: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'gsr-2',
        propertyId: 'prop-riyadh',
        reservationId: 'res-2',
        reservationRef: 'DYF-RUH-8411',
        roomId: 'rm-201',
        roomNumber: '201',
        serviceItemId: 'svc-1',
        serviceNameEn: 'Extra Feather Pillows & Prayer Mat',
        serviceNameAr: 'وسائد إضافية وسجادة صلاة',
        billingType: 'complimentary',
        priceMinor: 0,
        notes: '2 extra firm pillows',
        status: 'new',
        assignedDepartment: 'Housekeeping',
        postedToFolio: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];

    this.auditLog = [
      {
        id: 'aud-1',
        timestamp: nowIso,
        actor: 'Platform Super Admin',
        role: 'platform_admin',
        propertyId: 'prop-riyadh',
        action: 'TRIAL_OVERRIDE',
        target: 'Al-Mawada Hospitality Group',
        summaryEn: 'Rollout continuity enabled: 14-day trial enforcement waived for pilot onboarding.',
        summaryAr: 'تم تفعيل استمرارية الإطلاق التجريبي وإعفاء القيود التلقائية للمجموعة.',
      },
      {
        id: 'aud-2',
        timestamp: nowIso,
        actor: 'Reception Shift #1',
        role: 'front_desk',
        propertyId: 'prop-riyadh',
        action: 'PAYMENT_RECORDED',
        target: 'DYF-RUH-8410',
        summaryEn: 'Recorded POS Mada partial settlement of 1,500.00 SAR on folio fol-1.',
        summaryAr: 'تسجيل دفعة جزئية عبر شبكة مدى بقيمة ١٬٥٠٠٫٠٠ ر.س على فاتورة fol-1.',
      },
    ];
  }

  private nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}-${this.seq}`;
  }

  private expireStaleHolds(): void {
    const now = Date.now();
    for (const res of this.reservations) {
      if (res.status === 'hold' && res.holdExpiresAt) {
        if (new Date(res.holdExpiresAt).getTime() <= now) {
          res.status = 'expired';
          res.holdExpiresAt = null;
          this.appendAudit({
            actor: 'Inventory Expiry Guard',
            role: 'system',
            propertyId: res.propertyId,
            action: 'HOLD_EXPIRED',
            target: res.reference,
            summaryEn: `10-minute hold expired for ${res.reference}; room inventory released.`,
            summaryAr: `انتهت مهلة الحجز المبدئي للطلب ${res.reference} وتم تحرير المخزون.`,
          });
        }
      }
    }
  }

  private appendAudit(entry: Omit<AuditEvent, 'id' | 'timestamp'>): void {
    this.auditLog.unshift({
      id: this.nextId('aud'),
      timestamp: new Date().toISOString(),
      ...entry,
    });
    if (this.auditLog.length > 150) {
      this.auditLog.length = 150;
    }
  }

  private computeKpis(): Record<string, PropertyKPI> {
    const result: Record<string, PropertyKPI> = {};
    for (const prop of this.properties) {
      const propRooms = this.rooms.filter((r) => r.propertyId === prop.id);
      const sellable = propRooms.filter((r) => r.inventoryStatus === 'active');
      const occupied = propRooms.filter((r) => r.occupancyStatus === 'occupied');
      const propFolios = this.folios.filter((f) => f.propertyId === prop.id);

      let totalCharges = 0;
      let totalCollected = 0;
      for (const f of propFolios) {
        for (const c of f.charges) totalCharges += c.amountMinor;
        for (const p of f.payments) {
          if (p.status === 'collected') totalCollected += p.amountMinor;
        }
      }

      const activeRes = this.reservations.filter(
        (r) => r.propertyId === prop.id && (r.status === 'checked_in' || r.status === 'confirmed')
      );
      const adrMinor =
        activeRes.length > 0
          ? Math.round(activeRes.reduce((acc, r) => acc + r.ratePerNightMinor, 0) / activeRes.length)
          : 0;
      const occPct = sellable.length > 0 ? Math.round((occupied.length / sellable.length) * 100) : 0;
      const revParMinor = Math.round((adrMinor * occPct) / 100);

      result[prop.id] = {
        propertyId: prop.id,
        totalRooms: propRooms.length,
        sellableRooms: sellable.length,
        occupiedRooms: occupied.length,
        occupancyPct: occPct,
        adrMinor,
        revParMinor,
        collectedRevenueMinor: totalCollected,
        outstandingBalanceMinor: Math.max(0, totalCharges - totalCollected),
        openHousekeepingCount: this.housekeepingTasks.filter(
          (t) => t.propertyId === prop.id && t.status !== 'clean'
        ).length,
        openMaintenanceCount: this.maintenanceOrders.filter(
          (w) => w.propertyId === prop.id && w.status !== 'resolved' && w.status !== 'cancelled'
        ).length,
        activeGuestRequestsCount: this.guestRequests.filter(
          (g) => g.propertyId === prop.id && (g.status === 'new' || g.status === 'accepted' || g.status === 'in_progress')
        ).length,
      };
    }
    return result;
  }

  public getSnapshot(): PlatformSnapshot {
    this.expireStaleHolds();
    return {
      tenantControl: this.tenantControl,
      properties: this.properties,
      roomTypes: this.roomTypes,
      rooms: this.rooms,
      reservations: this.reservations,
      folios: this.folios,
      cashierShifts: this.cashierShifts,
      housekeepingTasks: this.housekeepingTasks,
      maintenanceOrders: this.maintenanceOrders,
      serviceCatalog: this.serviceCatalog,
      guestRequests: this.guestRequests,
      auditLog: this.auditLog,
      kpisByProperty: this.computeKpis(),
    };
  }

  private findAvailableRooms(
    propertyId: string,
    roomTypeId: string,
    checkInDate: string,
    checkOutDate: string,
    excludeResId?: string
  ): Room[] {
    this.expireStaleHolds();
    const candidates = this.rooms.filter(
      (r) =>
        r.propertyId === propertyId &&
        r.roomTypeId === roomTypeId &&
        r.inventoryStatus === 'active'
    );

    return candidates.filter((room) => {
      const conflict = this.reservations.some(
        (res) =>
          res.id !== excludeResId &&
          res.propertyId === propertyId &&
          res.roomId === room.id &&
          (res.status === 'hold' || res.status === 'confirmed' || res.status === 'checked_in') &&
          datesOverlap(res.checkInDate, res.checkOutDate, checkInDate, checkOutDate)
      );
      return !conflict;
    });
  }

  public checkAvailability(propertyId: string, checkInDate: string, checkOutDate: string, adults: number, children: number) {
    this.expireStaleHolds();
    const nights = nightsBetween(checkInDate, checkOutDate);
    if (nights <= 0) {
      throw new Error('Check-out date must be after check-in date.');
    }
    const prop = this.properties.find((p) => p.id === propertyId);
    if (!prop) throw new Error('Property not found.');

    const types = this.roomTypes.filter((rt) => rt.propertyId === propertyId);
    return types.map((rt) => {
      const capacityOk = adults <= rt.maxAdults && adults + children <= rt.maxAdults + rt.maxChildren;
      const availableRooms = capacityOk ? this.findAvailableRooms(propertyId, rt.id, checkInDate, checkOutDate) : [];
      const roomSubtotalMinor = rt.baseRateMinor * nights;
      const taxMinor = Math.round((roomSubtotalMinor * (prop.vatRateBps + prop.municipalityFeeBps)) / 10000);
      return {
        roomType: rt,
        nights,
        capacityOk,
        availableCount: availableRooms.length,
        ratePerNightMinor: rt.baseRateMinor,
        roomSubtotalMinor,
        taxMinor,
        totalMinor: roomSubtotalMinor + taxMinor,
        currency: prop.currency,
      };
    });
  }

  public createHold(input: {
    propertyId: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    children: number;
    guestNameEn: string;
    guestNameAr?: string;
    guestPhone: string;
    guestEmail: string;
    specialRequests?: string;
    source?: BookingSource;
  }): Reservation {
    this.expireStaleHolds();
    const nights = nightsBetween(input.checkInDate, input.checkOutDate);
    if (nights <= 0) throw new Error('Invalid stay dates.');

    const prop = this.properties.find((p) => p.id === input.propertyId);
    const rt = this.roomTypes.find((r) => r.id === input.roomTypeId && r.propertyId === input.propertyId);
    if (!prop || !rt) throw new Error('Invalid property or room category.');

    if (input.adults > rt.maxAdults || input.adults + input.children > rt.maxAdults + rt.maxChildren) {
      throw new Error('Guest count exceeds room category capacity.');
    }

    const available = this.findAvailableRooms(input.propertyId, input.roomTypeId, input.checkInDate, input.checkOutDate);
    if (available.length === 0) {
      throw Object.assign(new Error('No sellable units available for selected dates (overbooking prevented).'), {
        statusCode: 409,
      });
    }

    // Prefer clean + maintenance-clear unit first
    const chosenRoom =
      available.find((r) => r.housekeepingStatus === 'clean' && r.maintenanceStatus === 'clear') ?? available[0];

    const roomSubtotalMinor = rt.baseRateMinor * nights;
    const taxMinor = Math.round((roomSubtotalMinor * (prop.vatRateBps + prop.municipalityFeeBps)) / 10000);
    const totalMinor = roomSubtotalMinor + taxMinor;
    const holdExpiresAt = new Date(Date.now() + prop.holdMinutes * 60 * 1000).toISOString();
    const id = this.nextId('res');
    const reference = `DYF-${prop.code.split('-')[0]}-${Math.floor(1000 + Math.random() * 8999)}`;

    const reservation: Reservation = {
      id,
      reference,
      propertyId: prop.id,
      roomTypeId: rt.id,
      roomId: chosenRoom.id,
      guestNameEn: input.guestNameEn.trim(),
      guestNameAr: (input.guestNameAr || input.guestNameEn).trim(),
      guestPhone: input.guestPhone.trim(),
      guestEmail: input.guestEmail.trim(),
      guestIdLast4: '0000',
      adults: input.adults,
      children: input.children,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      nights,
      status: 'hold',
      source: input.source ?? 'direct_web',
      ratePerNightMinor: rt.baseRateMinor,
      roomSubtotalMinor,
      taxMinor,
      totalMinor,
      currency: prop.currency,
      holdExpiresAt,
      folioId: null,
      specialRequests: input.specialRequests ?? '',
      createdAt: new Date().toISOString(),
      roomHistory: [],
    };

    this.reservations.unshift(reservation);
    this.appendAudit({
      actor: input.guestNameEn,
      role: 'guest',
      propertyId: prop.id,
      action: 'INVENTORY_HOLD_CREATED',
      target: reference,
      summaryEn: `Created ${prop.holdMinutes}-min transactional hold ${reference} for Unit ${chosenRoom.roomNumber}.`,
      summaryAr: `إنشاء حجز مبدئي لمدة ${prop.holdMinutes} دقائق (${reference}) للوحدة ${chosenRoom.roomNumber}.`,
    });

    return reservation;
  }

  public confirmReservation(reservationId: string, actor = 'Booking Engine'): Reservation {
    this.expireStaleHolds();
    const res = this.reservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found.');

    if (res.status === 'confirmed' || res.status === 'checked_in') {
      return res; // Idempotent confirmation
    }
    if (res.status !== 'hold') {
      throw Object.assign(new Error(`Cannot confirm reservation in status "${res.status}". Hold may have expired.`), {
        statusCode: 409,
      });
    }

    const folioId = this.nextId('fol');
    const nowIso = new Date().toISOString();
    const rt = this.roomTypes.find((t) => t.id === res.roomTypeId);
    const room = this.rooms.find((r) => r.id === res.roomId);

    const folio: Folio = {
      id: folioId,
      propertyId: res.propertyId,
      reservationId: res.id,
      reservationRef: res.reference,
      currency: res.currency,
      status: 'open',
      charges: [
        {
          id: this.nextId('chg'),
          folioId,
          type: 'room_night',
          descriptionEn: `${rt?.nameEn ?? 'Room'} — ${res.nights} Nights (Unit ${room?.roomNumber ?? 'TBD'})`,
          descriptionAr: `${rt?.nameAr ?? 'غرفة'} — ${res.nights} ليالٍ (وحدة ${room?.roomNumber ?? 'قيد التخصيص'})`,
          amountMinor: res.roomSubtotalMinor,
          sourceReference: `room-nights:${res.id}`,
          createdAt: nowIso,
          createdBy: actor,
          reversedLineId: null,
        },
        {
          id: this.nextId('chg'),
          folioId,
          type: 'tax',
          descriptionEn: 'VAT (15%) & Municipality Fee (2.5%)',
          descriptionAr: 'ضريبة القيمة المضافة ١٥٪ ورسوم البلدية ٢.٥٪',
          amountMinor: res.taxMinor,
          sourceReference: `tax:${res.id}`,
          createdAt: nowIso,
          createdBy: 'Tax Engine',
          reversedLineId: null,
        },
      ],
      payments: [],
    };

    this.folios.unshift(folio);
    res.status = 'confirmed';
    res.holdExpiresAt = null;
    res.folioId = folioId;

    this.appendAudit({
      actor,
      role: 'reservations',
      propertyId: res.propertyId,
      action: 'RESERVATION_CONFIRMED',
      target: res.reference,
      summaryEn: `Confirmed reservation ${res.reference} and initialized linked guest folio ${folioId}.`,
      summaryAr: `تأكيد الحجز ${res.reference} وإنشاء الفاتورة المرتبطة ${folioId}.`,
    });

    return res;
  }

  public cancelReservation(reservationId: string, actor = 'Front Desk'): Reservation {
    const res = this.reservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found.');
    if (res.status === 'checked_in' || res.status === 'checked_out') {
      throw new Error('Cannot cancel an active or completed stay.');
    }
    res.status = 'cancelled';
    res.holdExpiresAt = null;
    this.appendAudit({
      actor,
      role: 'front_desk',
      propertyId: res.propertyId,
      action: 'RESERVATION_CANCELLED',
      target: res.reference,
      summaryEn: `Cancelled reservation ${res.reference} and released unit allocation.`,
      summaryAr: `إلغاء الحجز ${res.reference} وتحرير الوحدة المخصصة.`,
    });
    return res;
  }

  public createWalkIn(input: {
    propertyId: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    children: number;
    guestNameEn: string;
    guestPhone: string;
    guestEmail: string;
    guestIdLast4: string;
    checkInImmediately?: boolean;
  }): Reservation {
    const held = this.createHold({
      ...input,
      source: 'walk_in',
    });
    held.guestIdLast4 = input.guestIdLast4 || '0000';
    const confirmed = this.confirmReservation(held.id, 'Front Desk Walk-In');
    if (input.checkInImmediately) {
      const room = this.rooms.find((r) => r.id === confirmed.roomId);
      if (room && room.housekeepingStatus === 'clean' && room.maintenanceStatus === 'clear') {
        return this.checkIn(confirmed.id, { guestIdLast4: held.guestIdLast4, actor: 'Front Desk' });
      }
    }
    return confirmed;
  }

  public checkIn(
    reservationId: string,
    opts: { guestIdLast4?: string; managerOverride?: boolean; overrideReason?: string; actor?: string }
  ): Reservation {
    const res = this.reservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found.');
    if (res.status !== 'confirmed') {
      throw new Error('Only confirmed reservations can be checked in.');
    }
    const room = this.rooms.find((r) => r.id === res.roomId);
    if (!room) throw new Error('No physical unit assigned to reservation.');
    if (room.occupancyStatus === 'occupied') {
      throw Object.assign(new Error(`Unit ${room.roomNumber} is currently occupied.`), { statusCode: 409 });
    }
    if (room.inventoryStatus !== 'active') {
      throw Object.assign(new Error(`Unit ${room.roomNumber} is not sellable (${room.inventoryStatus}).`), { statusCode: 409 });
    }

    const needsOverride = room.housekeepingStatus !== 'clean' || room.maintenanceStatus !== 'clear';
    if (needsOverride && (!opts.managerOverride || !opts.overrideReason?.trim())) {
      throw Object.assign(
        new Error(
          `Unit ${room.roomNumber} is ${room.housekeepingStatus} / maintenance ${room.maintenanceStatus}. Manager override with reason is required.`
        ),
        { statusCode: 409 }
      );
    }

    if (opts.guestIdLast4) res.guestIdLast4 = opts.guestIdLast4;
    res.status = 'checked_in';
    room.occupancyStatus = 'occupied';
    const nowIso = new Date().toISOString();
    res.roomHistory.push({
      roomId: room.id,
      roomNumber: room.roomNumber,
      movedAt: nowIso,
      reason: needsOverride ? `Check-in override: ${opts.overrideReason}` : 'Standard check-in',
      actor: opts.actor ?? 'Front Desk',
    });

    this.appendAudit({
      actor: opts.actor ?? 'Front Desk',
      role: 'front_desk',
      propertyId: res.propertyId,
      action: needsOverride ? 'CHECK_IN_OVERRIDE' : 'CHECK_IN',
      target: res.reference,
      summaryEn: `Checked in ${res.guestNameEn} into Unit ${room.roomNumber}${needsOverride ? ` (Override: ${opts.overrideReason})` : ''}.`,
      summaryAr: `تسجيل دخول ${res.guestNameAr} إلى الوحدة ${room.roomNumber}.`,
    });

    return res;
  }

  public moveRoom(reservationId: string, targetRoomId: string, reason: string, actor = 'Front Desk'): Reservation {
    if (!reason.trim()) throw new Error('Room move reason is required.');
    const res = this.reservations.find((r) => r.id === reservationId);
    if (!res || res.status !== 'checked_in') {
      throw new Error('Room moves are only allowed for in-house stays.');
    }
    const oldRoom = this.rooms.find((r) => r.id === res.roomId);
    const newRoom = this.rooms.find((r) => r.id === targetRoomId && r.propertyId === res.propertyId);
    if (!oldRoom || !newRoom) throw new Error('Room not found in property.');
    if (
      newRoom.inventoryStatus !== 'active' ||
      newRoom.occupancyStatus !== 'vacant' ||
      newRoom.housekeepingStatus !== 'clean' ||
      newRoom.maintenanceStatus !== 'clear'
    ) {
      throw Object.assign(new Error(`Unit ${newRoom.roomNumber} is not ready for move-in.`), { statusCode: 409 });
    }

    oldRoom.occupancyStatus = 'vacant';
    oldRoom.housekeepingStatus = 'dirty';
    newRoom.occupancyStatus = 'occupied';
    res.roomId = newRoom.id;
    const nowIso = new Date().toISOString();
    res.roomHistory.push({
      roomId: newRoom.id,
      roomNumber: newRoom.roomNumber,
      movedAt: nowIso,
      reason: reason.trim(),
      actor,
    });

    this.housekeepingTasks.unshift({
      id: this.nextId('hk'),
      propertyId: res.propertyId,
      roomId: oldRoom.id,
      roomNumber: oldRoom.roomNumber,
      taskType: 'turnover',
      status: 'pending',
      assigneeName: 'Unassigned Queue',
      priority: 'high',
      notes: `Post-room-move cleaning (moved to ${newRoom.roomNumber})`,
      updatedAt: nowIso,
    });

    this.appendAudit({
      actor,
      role: 'front_desk',
      propertyId: res.propertyId,
      action: 'ROOM_MOVE',
      target: res.reference,
      summaryEn: `Moved ${res.reference} from Unit ${oldRoom.roomNumber} to Unit ${newRoom.roomNumber} (${reason}).`,
      summaryAr: `نقل الإقامة ${res.reference} من وحدة ${oldRoom.roomNumber} إلى وحدة ${newRoom.roomNumber}.`,
    });
    return res;
  }

  public checkOut(
    reservationId: string,
    opts: { managerOverride?: boolean; overrideReason?: string; actor?: string }
  ): Reservation {
    const res = this.reservations.find((r) => r.id === reservationId);
    if (!res || res.status !== 'checked_in') {
      throw new Error('Only in-house stays can be checked out.');
    }
    const folio = this.folios.find((f) => f.id === res.folioId);
    const chargesSum = folio ? folio.charges.reduce((s, c) => s + c.amountMinor, 0) : 0;
    const paymentsSum = folio
      ? folio.payments.filter((p) => p.status === 'collected').reduce((s, p) => s + p.amountMinor, 0)
      : 0;
    const openBalance = chargesSum - paymentsSum;

    const openRequests = this.guestRequests.filter(
      (g) => g.reservationId === res.id && (g.status === 'new' || g.status === 'accepted' || g.status === 'in_progress')
    );

    if ((openBalance > 0 || openRequests.length > 0) && (!opts.managerOverride || !opts.overrideReason?.trim())) {
      throw Object.assign(
        new Error(
          `Cannot check out with open folio balance (${(openBalance / 100).toFixed(2)} ${res.currency}) or ${openRequests.length} open service request(s). Settle folio or provide Manager Override.`
        ),
        { statusCode: 409 }
      );
    }

    const room = this.rooms.find((r) => r.id === res.roomId);
    if (room) {
      room.occupancyStatus = 'vacant';
      room.housekeepingStatus = 'dirty';
      this.housekeepingTasks.unshift({
        id: this.nextId('hk'),
        propertyId: res.propertyId,
        roomId: room.id,
        roomNumber: room.roomNumber,
        taskType: 'turnover',
        status: 'pending',
        assigneeName: 'Unassigned Queue',
        priority: 'normal',
        notes: `Departure cleaning for ${res.reference}`,
        updatedAt: new Date().toISOString(),
      });
    }

    res.status = 'checked_out';
    if (folio && openBalance <= 0) {
      folio.status = 'closed';
    }

    this.appendAudit({
      actor: opts.actor ?? 'Front Desk',
      role: 'front_desk',
      propertyId: res.propertyId,
      action: opts.managerOverride ? 'CHECK_OUT_OVERRIDE' : 'CHECK_OUT',
      target: res.reference,
      summaryEn: `Checked out ${res.reference} (Unit ${room?.roomNumber ?? ''})${opts.managerOverride ? ` — Override: ${opts.overrideReason}` : ''}.`,
      summaryAr: `تسجيل مغادرة ${res.reference} (وحدة ${room?.roomNumber ?? ''}).`,
    });

    return res;
  }

  public addFolioCharge(
    folioId: string,
    input: { descriptionEn: string; descriptionAr?: string; amountMinor: number; type?: FolioCharge['type']; actor?: string }
  ): Folio {
    const folio = this.folios.find((f) => f.id === folioId);
    if (!folio) throw new Error('Folio not found.');
    if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
      throw new Error('Charge amount must be a positive integer in minor units.');
    }
    const id = this.nextId('chg');
    const charge: FolioCharge = {
      id,
      folioId,
      type: input.type ?? 'adjustment',
      descriptionEn: input.descriptionEn.trim(),
      descriptionAr: (input.descriptionAr || input.descriptionEn).trim(),
      amountMinor: input.amountMinor,
      sourceReference: `manual:${folioId}:${id}`,
      createdAt: new Date().toISOString(),
      createdBy: input.actor ?? 'Front Desk Cashier',
      reversedLineId: null,
    };
    folio.charges.push(charge);
    folio.status = 'open';
    this.appendAudit({
      actor: charge.createdBy,
      role: 'finance',
      propertyId: folio.propertyId,
      action: 'FOLIO_CHARGE_POSTED',
      target: folio.reservationRef,
      summaryEn: `Posted ${charge.descriptionEn} (${(charge.amountMinor / 100).toFixed(2)} ${folio.currency}) to ${folio.id}.`,
      summaryAr: `ترحيل رسم ${charge.descriptionAr} بقيمة ${(charge.amountMinor / 100).toFixed(2)} ${folio.currency}.`,
    });
    return folio;
  }

  public reverseFolioCharge(folioId: string, chargeId: string, reason: string, actor = 'Property Manager'): Folio {
    if (!reason.trim()) throw new Error('Reversal reason is required.');
    const folio = this.folios.find((f) => f.id === folioId);
    if (!folio) throw new Error('Folio not found.');
    const original = folio.charges.find((c) => c.id === chargeId);
    if (!original) throw new Error('Charge line not found.');
    const alreadyReversed = folio.charges.some((c) => c.reversedLineId === chargeId);
    if (alreadyReversed || original.amountMinor < 0) {
      throw Object.assign(new Error('Charge line has already been reversed.'), { statusCode: 409 });
    }

    const revId = this.nextId('chg');
    folio.charges.push({
      id: revId,
      folioId,
      type: 'reversal',
      descriptionEn: `Reversal (${original.id}): ${reason.trim()}`,
      descriptionAr: `عكس قيد (${original.id}): ${reason.trim()}`,
      amountMinor: -original.amountMinor,
      sourceReference: `reversal:${original.id}`,
      createdAt: new Date().toISOString(),
      createdBy: actor,
      reversedLineId: original.id,
    });

    this.appendAudit({
      actor,
      role: 'property_manager',
      propertyId: folio.propertyId,
      action: 'FOLIO_CHARGE_REVERSED',
      target: folio.reservationRef,
      summaryEn: `Reversed charge ${original.id} via adjustment ${revId}: ${reason}`,
      summaryAr: `عكس قيد الرسوم ${original.id} عبر قيد تسوية ${revId}.`,
    });
    return folio;
  }

  public recordPayment(
    folioId: string,
    input: { method: PaymentMethod; amountMinor: number; payerName: string; referenceNumber: string; actor?: string }
  ): Folio {
    const folio = this.folios.find((f) => f.id === folioId);
    if (!folio) throw new Error('Folio not found.');
    if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
      throw new Error('Payment amount must be a positive integer in minor units.');
    }

    const status = input.method === 'bank_transfer' ? 'pending_verification' : 'collected';
    const payment: FolioPayment = {
      id: this.nextId('pay'),
      folioId,
      method: input.method,
      amountMinor: input.amountMinor,
      payerName: input.payerName.trim(),
      referenceNumber: input.referenceNumber.trim() || `REF-${Math.floor(10000 + Math.random() * 89999)}`,
      status,
      createdAt: new Date().toISOString(),
      createdBy: input.actor ?? 'Reception Cashier',
    };
    folio.payments.push(payment);

    if (status === 'collected' && input.method === 'cash') {
      const openShift = this.cashierShifts.find((s) => s.propertyId === folio.propertyId && s.status === 'open');
      if (openShift) {
        openShift.expectedCashMinor += input.amountMinor;
      }
    }

    const totalCharges = folio.charges.reduce((s, c) => s + c.amountMinor, 0);
    const totalCollected = folio.payments
      .filter((p) => p.status === 'collected')
      .reduce((s, p) => s + p.amountMinor, 0);
    if (totalCharges - totalCollected <= 0) {
      folio.status = 'settled';
    }

    this.appendAudit({
      actor: payment.createdBy,
      role: 'finance',
      propertyId: folio.propertyId,
      action: 'PAYMENT_RECORDED',
      target: folio.reservationRef,
      summaryEn: `Recorded ${input.method} payment of ${(input.amountMinor / 100).toFixed(2)} ${folio.currency} (${status}).`,
      summaryAr: `تسجيل دفعة (${input.method}) بقيمة ${(input.amountMinor / 100).toFixed(2)} ${folio.currency}.`,
    });

    return folio;
  }

  public verifyTransfer(folioId: string, paymentId: string, actor = 'Finance Reviewer'): Folio {
    const folio = this.folios.find((f) => f.id === folioId);
    if (!folio) throw new Error('Folio not found.');
    const payment = folio.payments.find((p) => p.id === paymentId);
    if (!payment || payment.status !== 'pending_verification') {
      throw new Error('Pending transfer payment not found.');
    }
    payment.status = 'collected';
    const totalCharges = folio.charges.reduce((s, c) => s + c.amountMinor, 0);
    const totalCollected = folio.payments
      .filter((p) => p.status === 'collected')
      .reduce((s, p) => s + p.amountMinor, 0);
    if (totalCharges - totalCollected <= 0) {
      folio.status = 'settled';
    }
    this.appendAudit({
      actor,
      role: 'finance',
      propertyId: folio.propertyId,
      action: 'BANK_TRANSFER_VERIFIED',
      target: folio.reservationRef,
      summaryEn: `Verified bank transfer ${payment.referenceNumber} for ${(payment.amountMinor / 100).toFixed(2)} ${folio.currency}.`,
      summaryAr: `التحقق من الحوالة البنكية ${payment.referenceNumber}.`,
    });
    return folio;
  }

  public closeCashierShift(shiftId: string, countedCashMinor: number, varianceNote: string, actor = 'Cashier'): CashierShift {
    const shift = this.cashierShifts.find((s) => s.id === shiftId);
    if (!shift || shift.status !== 'open') throw new Error('Open cashier shift not found.');
    const variance = countedCashMinor - shift.expectedCashMinor;
    if (variance !== 0 && !varianceNote.trim()) {
      throw new Error('Variance explanation is required when counted cash differs from expected cash.');
    }
    shift.countedCashMinor = countedCashMinor;
    shift.varianceMinor = variance;
    shift.varianceNote = varianceNote.trim();
    shift.closedAt = new Date().toISOString();
    shift.status = 'closed';

    this.appendAudit({
      actor,
      role: 'finance',
      propertyId: shift.propertyId,
      action: 'CASHIER_SHIFT_CLOSED',
      target: shift.id,
      summaryEn: `Closed shift ${shift.id}: expected ${(shift.expectedCashMinor / 100).toFixed(2)}, counted ${(countedCashMinor / 100).toFixed(2)}, variance ${(variance / 100).toFixed(2)}.`,
      summaryAr: `إغلاق وردية الصندوق ${shift.id} بفرق ${(variance / 100).toFixed(2)} ر.س.`,
    });
    return shift;
  }

  public openCashierShift(propertyId: string, cashierName: string, openingFloatMinor: number): CashierShift {
    const existing = this.cashierShifts.find((s) => s.propertyId === propertyId && s.status === 'open');
    if (existing) throw Object.assign(new Error('An open cashier shift already exists for this property.'), { statusCode: 409 });
    const shift: CashierShift = {
      id: this.nextId('shf'),
      propertyId,
      cashierName: cashierName.trim() || 'Reception Cashier',
      outletEn: 'Main Reception Desk',
      outletAr: 'مكتب الاستقبال الرئيسي',
      openedAt: new Date().toISOString(),
      closedAt: null,
      openingFloatMinor,
      expectedCashMinor: openingFloatMinor,
      countedCashMinor: null,
      varianceMinor: null,
      varianceNote: '',
      status: 'open',
    };
    this.cashierShifts.unshift(shift);
    return shift;
  }

  public updateHousekeepingTask(taskId: string, status: HousekeepingTaskStatus, assigneeName?: string): HousekeepingTask {
    const task = this.housekeepingTasks.find((t) => t.id === taskId);
    if (!task) throw new Error('Housekeeping task not found.');
    task.status = status;
    if (assigneeName) task.assigneeName = assigneeName;
    task.updatedAt = new Date().toISOString();

    const room = this.rooms.find((r) => r.id === task.roomId);
    if (room) {
      if (status === 'in_progress') room.housekeepingStatus = 'in_progress';
      else if (status === 'inspection') room.housekeepingStatus = 'inspection';
      else if (status === 'clean') room.housekeepingStatus = 'clean';
      else if (status === 'reclean_required' || status === 'pending') room.housekeepingStatus = 'dirty';
    }

    this.appendAudit({
      actor: task.assigneeName,
      role: 'housekeeping',
      propertyId: task.propertyId,
      action: 'HOUSEKEEPING_TRANSITION',
      target: `Room ${task.roomNumber}`,
      summaryEn: `Housekeeping task ${task.id} moved to ${status}; Room ${task.roomNumber} synced.`,
      summaryAr: `تحديث مهمة تدبير الغرفة ${task.roomNumber} إلى ${status}.`,
    });
    return task;
  }

  public createMaintenanceOrder(input: {
    propertyId: string;
    roomId: string | null;
    titleEn: string;
    titleAr?: string;
    severity: WorkOrderSeverity;
    assigneeName?: string;
    originTaskId?: string | null;
  }): MaintenanceWorkOrder {
    if (input.originTaskId) {
      const duplicate = this.maintenanceOrders.find((w) => w.originTaskId === input.originTaskId);
      if (duplicate) return duplicate;
    }

    const room = input.roomId ? this.rooms.find((r) => r.id === input.roomId && r.propertyId === input.propertyId) : null;
    const nowIso = new Date().toISOString();
    const wo: MaintenanceWorkOrder = {
      id: this.nextId('wo'),
      propertyId: input.propertyId,
      roomId: room?.id ?? null,
      roomNumber: room?.roomNumber ?? null,
      locationLabel: room ? `Unit ${room.roomNumber}` : 'Common Area / MEP',
      titleEn: input.titleEn.trim(),
      titleAr: (input.titleAr || input.titleEn).trim(),
      severity: input.severity,
      status: 'reported',
      assigneeName: input.assigneeName?.trim() || 'Property Engineering',
      originTaskId: input.originTaskId ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    this.maintenanceOrders.unshift(wo);

    if (room) {
      room.maintenanceStatus = 'reported';
    }

    this.appendAudit({
      actor: wo.assigneeName,
      role: 'maintenance',
      propertyId: wo.propertyId,
      action: 'MAINTENANCE_CREATED',
      target: wo.locationLabel,
      summaryEn: `Created work order ${wo.id} (${wo.severity}) for ${wo.locationLabel}: ${wo.titleEn}.`,
      summaryAr: `إنشاء أمر صيانة ${wo.id} لـ ${wo.locationLabel}: ${wo.titleAr}.`,
    });
    return wo;
  }

  public updateMaintenanceOrder(workOrderId: string, status: WorkOrderStatus): MaintenanceWorkOrder {
    const wo = this.maintenanceOrders.find((w) => w.id === workOrderId);
    if (!wo) throw new Error('Work order not found.');
    wo.status = status;
    wo.updatedAt = new Date().toISOString();

    if (wo.roomId) {
      const room = this.rooms.find((r) => r.id === wo.roomId);
      if (room) {
        const openForRoom = this.maintenanceOrders.filter(
          (o) => o.roomId === room.id && (o.status === 'reported' || o.status === 'in_progress')
        );
        if (openForRoom.length === 0) {
          room.maintenanceStatus = 'clear';
        } else if (openForRoom.some((o) => o.status === 'in_progress')) {
          room.maintenanceStatus = 'in_progress';
        } else {
          room.maintenanceStatus = 'reported';
        }
      }
    }

    this.appendAudit({
      actor: wo.assigneeName,
      role: 'maintenance',
      propertyId: wo.propertyId,
      action: 'MAINTENANCE_TRANSITION',
      target: wo.id,
      summaryEn: `Work order ${wo.id} updated to ${status}.`,
      summaryAr: `تحديث أمر الصيانة ${wo.id} إلى ${status}.`,
    });
    return wo;
  }

  public updateRoomInventory(roomId: string, inventoryStatus: InventoryStatus, reason: string, actor = 'Property Manager'): Room {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) throw new Error('Room not found.');
    room.inventoryStatus = inventoryStatus;
    this.appendAudit({
      actor,
      role: 'property_manager',
      propertyId: room.propertyId,
      action: 'ROOM_INVENTORY_STATUS',
      target: `Unit ${room.roomNumber}`,
      summaryEn: `Unit ${room.roomNumber} inventory marked ${inventoryStatus} (${reason || 'Manual update'}).`,
      summaryAr: `تحديث حالة بيع الوحدة ${room.roomNumber} إلى ${inventoryStatus}.`,
    });
    return room;
  }

  public createGuestServiceRequest(input: {
    reservationId: string;
    serviceItemId: string;
    notes: string;
  }): GuestServiceRequest {
    const res = this.reservations.find((r) => r.id === input.reservationId && r.status === 'checked_in');
    if (!res || !res.roomId) throw new Error('Active in-house stay required for QR service requests.');
    const room = this.rooms.find((r) => r.id === res.roomId);
    const svc = this.serviceCatalog.find((s) => s.id === input.serviceItemId && s.propertyId === res.propertyId);
    if (!room || !svc) throw new Error('Service item or unit not found.');

    const deptMap: Record<ServiceCatalogItem['category'], string> = {
      housekeeping: 'Housekeeping',
      dining: 'In-Room Dining',
      concierge: 'Concierge',
      maintenance: 'Maintenance',
    };

    const nowIso = new Date().toISOString();
    const req: GuestServiceRequest = {
      id: this.nextId('gsr'),
      propertyId: res.propertyId,
      reservationId: res.id,
      reservationRef: res.reference,
      roomId: room.id,
      roomNumber: room.roomNumber,
      serviceItemId: svc.id,
      serviceNameEn: svc.nameEn,
      serviceNameAr: svc.nameAr,
      billingType: svc.billingType,
      priceMinor: svc.priceMinor,
      notes: input.notes.trim(),
      status: 'new',
      assignedDepartment: deptMap[svc.category],
      postedToFolio: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.guestRequests.unshift(req);
    this.appendAudit({
      actor: res.guestNameEn,
      role: 'guest',
      propertyId: res.propertyId,
      action: 'QR_SERVICE_REQUESTED',
      target: `Unit ${room.roomNumber}`,
      summaryEn: `Guest QR request ${req.id}: ${svc.nameEn} for Unit ${room.roomNumber}.`,
      summaryAr: `طلب ضيف عبر QR (${req.id}): ${svc.nameAr} للوحدة ${room.roomNumber}.`,
    });
    return req;
  }

  public updateGuestServiceRequest(
    requestId: string,
    status: GuestServiceStatus,
    postToFolio = false,
    actor = 'Service Coordinator'
  ): GuestServiceRequest {
    const req = this.guestRequests.find((g) => g.id === requestId);
    if (!req) throw new Error('Guest service request not found.');
    req.status = status;
    req.updatedAt = new Date().toISOString();

    if (status === 'completed' && postToFolio && req.billingType === 'paid' && req.priceMinor > 0 && !req.postedToFolio) {
      const res = this.reservations.find((r) => r.id === req.reservationId);
      const folio = res?.folioId ? this.folios.find((f) => f.id === res.folioId) : null;
      if (folio) {
        const sourceRef = `guest-service:${req.id}`;
        const exists = folio.charges.some((c) => c.sourceReference === sourceRef);
        if (!exists) {
          folio.charges.push({
            id: this.nextId('chg'),
            folioId: folio.id,
            type: 'service_charge',
            descriptionEn: `${req.serviceNameEn} (QR Service ${req.id})`,
            descriptionAr: `${req.serviceNameAr} (طلب خدمة ${req.id})`,
            amountMinor: req.priceMinor,
            sourceReference: sourceRef,
            createdAt: new Date().toISOString(),
            createdBy: actor,
            reversedLineId: null,
          });
          folio.status = 'open';
          req.postedToFolio = true;
        }
      }
    }

    this.appendAudit({
      actor,
      role: 'guest_services',
      propertyId: req.propertyId,
      action: 'SERVICE_REQUEST_UPDATED',
      target: req.id,
      summaryEn: `Service request ${req.id} updated to ${status}${req.postedToFolio ? ' & posted to folio' : ''}.`,
      summaryAr: `تحديث طلب الضيف ${req.id} إلى ${status}.`,
    });

    return req;
  }

  public updatePlatformControl(input: {
    trialStatus: PlatformTenantControl['trialStatus'];
    maxProperties: number;
    maxRooms: number;
    overrideReason: string;
  }): PlatformTenantControl {
    if (!input.overrideReason.trim()) throw new Error('Audit override reason is required.');
    this.tenantControl = {
      ...this.tenantControl,
      trialStatus: input.trialStatus,
      maxProperties: input.maxProperties,
      maxRooms: input.maxRooms,
      overrideReason: input.overrideReason.trim(),
      lastUpdatedBy: 'Platform Super Admin',
    };
    this.appendAudit({
      actor: 'Platform Super Admin',
      role: 'platform_admin',
      propertyId: 'prop-riyadh',
      action: 'PLATFORM_ENTITLEMENT_OVERRIDE',
      target: this.tenantControl.companyNameEn,
      summaryEn: `Updated rollout status to ${input.trialStatus} (${input.maxProperties} props / ${input.maxRooms} units): ${input.overrideReason}`,
      summaryAr: `تحديث حالة صلاحيات المنصة إلى ${input.trialStatus}.`,
    });
    return this.tenantControl;
  }
}

export const store = new HotelPlatformStore();
