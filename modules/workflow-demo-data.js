(function () {
  const marker = "estateERP_workflowDemoSeeded_v5";
  const read = (key, fallback = []) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value === null ? fallback : value;
    } catch (error) {
      return fallback;
    }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const accountingDimensionsMarker = "estateERP_accountingDimensionsMigrated_v1";
  if (!localStorage.getItem(accountingDimensionsMarker)) {
    const roundAccountingAmount = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
    const invoices = read("estateERP_vendorInvoices", []);
    const bills = read("estateERP_apBills", []);
    const invoice = Array.isArray(invoices) ? invoices.find(item => item.id === "INV-DEMO-001") : null;
    const bill = Array.isArray(bills) ? bills.find(item => item.id === "AP-DEMO-001") : null;
    [
      ["estateERP_vendorInvoices", "INV-DEMO-001"],
      ["estateERP_apBills", "AP-DEMO-001"],
      ["estateERP_financialLog", "FL-DEMO-AP-001"]
    ].forEach(([key, id]) => {
      const rows = read(key, null);
      if (!Array.isArray(rows)) return;
      const entry = rows.find(item => String(item.id || item._id || "") === id);
      if (!entry) return;
      let changed = false;
      [["tower", "Tower A"], ["phase", "Structure"], ["budgetHead", "Construction Materials"]].forEach(([field, value]) => {
        if (!entry[field]) {
          entry[field] = value;
          changed = true;
        }
      });
      if (id === "FL-DEMO-AP-001") {
        if (entry.sourceModule !== "Accounts Payable") {
          entry.sourceModule = "Accounts Payable";
          changed = true;
        }
        const legacyPayable = (entry.lines || []).some(line =>
          line.accountName === "Accounts Payable" && line.accountCode !== "2001"
        );
        if (legacyPayable && invoice && bill) {
          const subtotal = roundAccountingAmount(invoice.subtotal ?? bill.amount);
          const vat = roundAccountingAmount(invoice.vatAmount || 0);
          const ait = roundAccountingAmount(invoice.aitAmount || 0);
          const tds = roundAccountingAmount(invoice.tdsAmount || 0);
          const adjustment = roundAccountingAmount(invoice.adjustment || 0);
          const payable = roundAccountingAmount(bill.amount ?? invoice.netPayable);
          const lines = [
            { accountCode: "5201", accountName: "Construction Materials Expense", debit: subtotal + Math.max(adjustment, 0), credit: Math.max(-adjustment, 0) }
          ];
          if (vat > 0) lines.push({ accountCode: "1301", accountName: "Input VAT Receivable", debit: vat, credit: 0 });
          if (ait > 0) lines.push({ accountCode: "2201", accountName: "AIT Payable", debit: 0, credit: ait });
          if (tds > 0) lines.push({ accountCode: "2202", accountName: "TDS Payable", debit: 0, credit: tds });
          lines.push({ accountCode: "2001", accountName: "Accounts Payable", debit: 0, credit: payable });
          const debit = roundAccountingAmount(lines.reduce((sum, line) => sum + line.debit, 0));
          const credit = roundAccountingAmount(lines.reduce((sum, line) => sum + line.credit, 0));
          if (Math.abs(debit - credit) <= 0.01) {
            entry.lines = lines;
            entry.debit = debit;
            entry.credit = credit;
            changed = true;
          }
        }
      }
      if (changed) write(key, rows);
    });
    localStorage.setItem(accountingDimensionsMarker, "1");
  }
  if (localStorage.getItem(marker)) return;

  const seedArray = (key, values) => {
    const current = read(key, null);
    if (!Array.isArray(current) || current.length === 0) write(key, values);
  };
  const appendUnique = (key, records) => {
    const current = read(key, []);
    const rows = Array.isArray(current) ? current : [];
    records.forEach(record => {
      if (!rows.some(item => String(item.id || item._id || "") === String(record.id))) rows.push(record);
    });
    write(key, rows);
  };
  const today = new Date();
  const date = offset => {
    const value = new Date(today);
    value.setDate(value.getDate() + offset);
    return value.toISOString().slice(0, 10);
  };
  const stamp = offset => new Date(today.getTime() + offset * 86400000).toISOString();
  const projects = read("estateERP_projects", []);
  const project = Array.isArray(projects) ? projects[0] : null;
  const projectId = project?.id || "PRJ-2026-001";
  const projectName = project?.name || project?.projectName || "Green Valley Residency";
  const vendors = read("estateERP_vendors", []);
  if (!Array.isArray(vendors) || !vendors.length) {
    seedArray("estateERP_vendors", [
      { id: "VEN-001", code: "VEN-001", name: "Dhaka Construction Materials Ltd.", vendorName: "Dhaka Construction Materials Ltd.", category: "Material Supplier", contact: "Rahim Uddin", phone: "01712345678", email: "sales@dhakacm.example", vat: "BIN-001234567", tin: "TIN-123456789", paymentTerms: "30 Days", status: "Active" },
      { id: "VEN-002", code: "VEN-002", name: "Metro Steel & Rebar", vendorName: "Metro Steel & Rebar", category: "Steel Supplier", contact: "Sadia Akter", phone: "01812345678", email: "quotes@metrosteel.example", paymentTerms: "45 Days", status: "Active" }
    ]);
  }

  let items = read("estateERP_inventoryItems", []);
  if (!Array.isArray(items)) items = [];
  const demoItems = [
    { id: "INV-CEM-001", itemCode: "CEM-001", code: "CEM-001", sku: "CEM-001", itemName: "OPC Cement (50 kg)", name: "OPC Cement (50 kg)", itemType: "Material", category: "Cement", unit: "Bag", uom: "Bag", standardRate: 560, currentStock: 420, reorderLevel: 100, minimumStock: 50, status: "Active", budgetHead: "Structural Work" },
    { id: "INV-STEEL-001", itemCode: "STL-001", code: "STL-001", sku: "STL-001", itemName: "Reinforcement Steel", name: "Reinforcement Steel", itemType: "Material", category: "Steel", unit: "Kg", uom: "Kg", standardRate: 98, currentStock: 3800, reorderLevel: 600, minimumStock: 300, status: "Active", budgetHead: "Structural Work" }
  ];
  demoItems.forEach(demo => {
    const existing = items.find(item => String(item.id || item._id) === demo.id);
    if (existing) Object.assign(existing, { standardRate: existing.standardRate || demo.standardRate, itemName: existing.itemName || demo.itemName, itemCode: existing.itemCode || demo.itemCode, sku: existing.sku || demo.sku, unit: existing.unit || demo.unit });
    else items.push(demo);
  });
  write("estateERP_inventoryItems", items);

  if (localStorage.getItem("estateERP_warehouses") === null) {
    write("estateERP_warehouses", [
      { id: "WH-DEMO-001", name: "Main Project Store", code: "WH-001", project: projectName, location: "Dhaka", keeper: "Rahim Ahmed", storekeeper: "Rahim Ahmed", type: "Main Warehouse", status: "Active", isActive: true },
      { id: "WH-DEMO-002", name: "Green Valley Site Store", code: "WH-002", project: projectName, location: "Project Site", keeper: "Sabbir Hossain", storekeeper: "Sabbir Hossain", type: "Site Store", status: "Active", isActive: true }
    ]);
  }
  const warehouses = read("estateERP_warehouses", []);
  if (Array.isArray(warehouses)) {
    warehouses.forEach((store, index) => {
      if (!store.status) store.status = store.isActive === false ? "Inactive" : "Active";
      if (!store.name) store.name = store.storeName || store.warehouseName || "Project Store " + (index + 1);
      if (!store.project) store.project = projectName;
      if (!store.keeper && store.storekeeper) store.keeper = store.storekeeper;
    });
    write("estateERP_warehouses", warehouses);
  }
  appendUnique("estateERP_warehouses", [
    { id: "WH-DEMO-001", name: "Main Project Store", code: "WH-001", project: projectName, location: "Dhaka", keeper: "Rahim Ahmed", storekeeper: "Rahim Ahmed", type: "Main Warehouse", status: "Active", isActive: true },
    { id: "WH-DEMO-002", name: "Green Valley Site Store", code: "WH-002", project: projectName, location: "Project Site", keeper: "Sabbir Hossain", storekeeper: "Sabbir Hossain", type: "Site Store", status: "Active", isActive: true }
  ]);
  const currentWarehouses = read("estateERP_warehouses", []);
  const warehouse = Array.isArray(currentWarehouses) && currentWarehouses.length ? currentWarehouses[0] : { id: "WH-DEMO-001", name: "Main Project Store" };
  const warehouseId = String(warehouse.id || warehouse.warehouseId || "WH-DEMO-001");

  seedArray("estateERP_crmLeads", [
    { id: "LD-1001", type: "Buyer", name: "Arif Hossain", phone: "01712345678", email: "arif@example.demo", source: "Website", project: projectName, projectId, agent: "Maliha Chowdhury", stage: "New", budget: 12500000, followup: date(1), notes: "Interested in a three-bedroom apartment.", createdAt: date(-10), history: [{ stage: "New", date: date(-10), note: "Website inquiry captured." }] },
    { id: "LD-1002", type: "Buyer", name: "Nabila Karim", phone: "01812345678", email: "nabila@example.demo", source: "Referral", project: projectName, projectId, agent: "Sakib Hasan", stage: "Visit Scheduled", budget: 14500000, followup: date(2), notes: "Requested a south-facing unit and parking.", createdAt: date(-7), history: [{ stage: "New", date: date(-7) }, { stage: "Visit Scheduled", date: date(-2) }] },
    { id: "LD-1003", type: "Buyer", name: "Fahim Rahman", phone: "01912345678", email: "fahim@example.demo", source: "Property Fair", project: projectName, projectId, agent: "Maliha Chowdhury", stage: "Negotiation", budget: 11800000, followup: date(1), notes: "Reviewing the payment plan.", createdAt: date(-14), history: [{ stage: "New", date: date(-14) }, { stage: "Negotiation", date: date(-3) }] },
    { id: "LD-1004", type: "Buyer", name: "Tania Sultana", phone: "01612345678", email: "tania@example.demo", source: "Social Media", project: projectName, projectId, agent: "Sakib Hasan", stage: "Contacted", budget: 9500000, followup: date(3), notes: "Prefers a two-bedroom unit.", createdAt: date(-5), history: [{ stage: "New", date: date(-5) }, { stage: "Contacted", date: date(-4) }] },
    { id: "LD-1005", type: "Seller", name: "Abdul Karim", phone: "01512345678", email: "abdul@example.demo", source: "Website", project: projectName, projectId, agent: "Nadia Karim", stage: "New", budget: 45000000, followup: date(2), notes: "Seller listing intake for a Gulshan land parcel.", createdAt: date(-3), history: [{ stage: "New", date: date(-3), note: "Seller intake received." }] }
  ]);
  const leads = read("estateERP_crmLeads", []);
  const buyer = (Array.isArray(leads) ? leads : []).find(lead => lead.id === "LD-1001") || {};
  const buyerName = buyer.name || "Arif Hossain";
  const buyerPhone = buyer.phone || "01712345678";

  seedArray("estateERP_units", [
    { id: "UNIT-001", project: projectName, projectId, tower: "Tower A", unitNumber: "A-1001", floor: "10", unitType: "Apartment", size: 1450, sizeUnit: "sqft", facing: "South", basePrice: 12500000, status: "Available", notes: "Corner-facing family apartment." },
    { id: "UNIT-002", project: projectName, projectId, tower: "Tower A", unitNumber: "A-1002", floor: "10", unitType: "Apartment", size: 1450, sizeUnit: "sqft", facing: "East", basePrice: 12800000, status: "Available", notes: "Sample available unit." },
    { id: "UNIT-003", project: projectName, projectId, tower: "Tower B", unitNumber: "B-0802", floor: "8", unitType: "Apartment", size: 1320, sizeUnit: "sqft", facing: "West", basePrice: 11200000, status: "Available", notes: "Sample available unit." },
    { id: "UNIT-004", project: projectName, projectId, tower: "Tower B", unitNumber: "B-0901", floor: "9", unitType: "Apartment", size: 1560, sizeUnit: "sqft", facing: "North", basePrice: 13900000, status: "Available", notes: "Sample available unit." }
  ]);
  const units = read("estateERP_units", []);
  const sampleUnits = Array.isArray(units) ? units : [];
  ["UNIT-001", "UNIT-002", "UNIT-003", "UNIT-004"].forEach((id, index) => {
    if (!sampleUnits.some(unit => String(unit.id || unit._id) === id)) sampleUnits.push([
      { id: "UNIT-001", project: projectName, projectId, tower: "Tower A", unitNumber: "A-1001", floor: "10", unitType: "Apartment", size: 1450, sizeUnit: "sqft", facing: "South", basePrice: 12500000, status: "Available", notes: "Corner-facing family apartment." },
      { id: "UNIT-002", project: projectName, projectId, tower: "Tower A", unitNumber: "A-1002", floor: "10", unitType: "Apartment", size: 1450, sizeUnit: "sqft", facing: "East", basePrice: 12800000, status: "Available", notes: "Sample available unit." },
      { id: "UNIT-003", project: projectName, projectId, tower: "Tower B", unitNumber: "B-0802", floor: "8", unitType: "Apartment", size: 1320, sizeUnit: "sqft", facing: "West", basePrice: 11200000, status: "Available", notes: "Sample available unit." },
      { id: "UNIT-004", project: projectName, projectId, tower: "Tower B", unitNumber: "B-0901", floor: "9", unitType: "Apartment", size: 1560, sizeUnit: "sqft", facing: "North", basePrice: 13900000, status: "Available", notes: "Sample available unit." }
    ][index]);
  });
  write("estateERP_units", sampleUnits);
  const existingBookings = read("estateERP_bookings", []);
  const bookingUnit = sampleUnits.find(unit =>
    String(unit.status || "").toLowerCase() === "available" &&
    !(Array.isArray(existingBookings) && existingBookings.some(booking => String(booking.unitId) === String(unit.id || unit._id)))
  ) || sampleUnits.find(unit => String(unit.id || unit._id) === "UNIT-001") || sampleUnits[0];
  const bookingUnitId = String(bookingUnit.id || bookingUnit._id);
  const bookingUnitName = bookingUnit.unitNumber || bookingUnit.unitName || bookingUnit.name || "A-1001";
  const bookingPrice = Number(bookingUnit.basePrice || bookingUnit.price || 12500000);
  const bookingDownPayment = Math.round(bookingPrice * 0.2 * 100) / 100;
  const installmentAmount = Math.round((bookingPrice - bookingDownPayment) / 6 * 100) / 100;

  seedArray("estateERP_priceBooks", [
    { id: "PB-DEMO-001", name: "Green Valley 2026 Price Book", project: projectName, projectId, basePrice: bookingPrice, maxDiscount: 5, status: "Active", validFrom: date(-90), validTo: date(180), notes: "Standard residential price list." }
  ]);
  const priceBooks = read("estateERP_priceBooks", []);
  if (Array.isArray(priceBooks)) {
    const demoPriceBook = priceBooks.find(item => item.id === "PB-DEMO-001");
    if (demoPriceBook) Object.assign(demoPriceBook, { project: projectName, projectId, basePrice: bookingPrice });
    write("estateERP_priceBooks", priceBooks);
  }
  seedArray("estateERP_installmentPlans", [
    { id: "PLAN-DEMO-001", name: "20% Down + 6 Quarterly Installments", type: "Quarterly", down: 20, downPayment: 20, count: 6, interval: 3, status: "Active", notes: "Demo plan used by Sales and Accounts Receivable." }
  ]);
  if (localStorage.getItem("estateERP_discountRules") === null) write("estateERP_discountRules", { auto: 1, manager: 3, director: 7 });

  const quoteVersion = {
    version: 1, docType: "Residential Unit Offer", project: projectName, projectId,
    unit: bookingUnitName, unitType: bookingUnit.unitType || "Apartment", area: bookingUnit.size || 1450, basePrice: bookingPrice,
    charges: 0, discountType: "Fixed", discountValue: 0, discount: 0, discountPercent: 0,
    net: bookingPrice, validUntil: date(30), paymentPlan: "20% Down + 6 Quarterly Installments",
    bookingAmount: bookingDownPayment, installments: 6, terms: "Price valid until the stated date. Unit availability is subject to confirmation.",
    status: "Accepted", createdAt: stamp(-4)
  };
  appendUnique("estateERP_crmQuotes", [
    { id: "QTN-DEMO-001", reference: "QTN-2026-0001", leadId: "LD-1001", leadName: buyerName, leadPhone: buyerPhone, versions: [quoteVersion], currentVersion: 1, createdAt: stamp(-4), updatedAt: stamp(-4), history: [{ action: "Quotation created and accepted", version: 1, at: stamp(-3), by: "Maliha Chowdhury" }] }
  ]);
  const crmQuotes = read("estateERP_crmQuotes", []);
  if (Array.isArray(crmQuotes)) {
    const demoQuote = crmQuotes.find(item => item.id === "QTN-DEMO-001");
    if (demoQuote) Object.assign(demoQuote, { leadId: "LD-1001", leadName: buyerName, leadPhone: buyerPhone, versions: [quoteVersion], currentVersion: 1 });
    write("estateERP_crmQuotes", crmQuotes);
  }

  const schedule = [
    { id: "INS-DEMO-001", title: "Booking / Down Payment", dueDate: date(-20), amount: bookingDownPayment, status: "Paid", paidAmount: bookingDownPayment, paidDate: date(-20) },
    { id: "INS-DEMO-002", title: "Installment 1", dueDate: date(40), amount: installmentAmount, status: "Pending", paidAmount: 0 },
    { id: "INS-DEMO-003", title: "Installment 2", dueDate: date(130), amount: installmentAmount, status: "Pending", paidAmount: 0 },
    { id: "INS-DEMO-004", title: "Installment 3", dueDate: date(220), amount: installmentAmount, status: "Pending", paidAmount: 0 }
  ];
  appendUnique("estateERP_bookings", [
    { id: "BK-DEMO-001", reference: "BK-2026-0001", recordType: "Booking", status: "Booked", customerId: "LD-1001", customerName: buyerName, customerPhone: buyerPhone, leadId: "LD-1001", leadName: buyerName, unitId: bookingUnitId, unitName: bookingUnitName, project: projectName, projectId, priceBookId: "PB-DEMO-001", priceBookName: "Green Valley 2026 Price Book", installmentPlanId: "PLAN-DEMO-001", installmentPlanName: "20% Down + 6 Quarterly Installments", basePrice: bookingPrice, additionalCharges: 0, discount: 0, discountPercent: 0, net: bookingPrice, totalPrice: bookingPrice, bookingMoney: bookingDownPayment, paymentStatus: "Partially Paid", bookingDate: date(-35), statusHistory: [], installmentSchedule: schedule, activity: [{ action: "Booking confirmed", actor: "Sales Admin", date: stamp(-35) }], createdAt: stamp(-35) }
  ]);
  const bookings = read("estateERP_bookings", []);
  const demoBooking = Array.isArray(bookings) ? bookings.find(item => item.id === "BK-DEMO-001") : null;
  if (demoBooking) {
    Object.assign(demoBooking, { customerId: "LD-1001", customerName: buyerName, customerPhone: buyerPhone, leadId: "LD-1001", leadName: buyerName, unitId: bookingUnitId, unitName: bookingUnitName, project: projectName, projectId, basePrice: bookingPrice, net: bookingPrice, totalPrice: bookingPrice, bookingMoney: bookingDownPayment, installmentSchedule: schedule });
    const unitRows = read("estateERP_units", []);
    const bookedUnit = unitRows.find(item => String(item.id || item._id) === bookingUnitId);
    if (bookedUnit) Object.assign(bookedUnit, { status: "Booked", bookingId: "BK-DEMO-001" });
    write("estateERP_bookings", bookings);
    write("estateERP_units", unitRows);
  }

  const vendor = (Array.isArray(read("estateERP_vendors", [])) ? read("estateERP_vendors", []) : []).find(item => String(item.id || item._id) === "VEN-001") || {};
  const vendorName = vendor.name || vendor.vendorName || "Dhaka Construction Materials Ltd.";
  const cement = demoItems[0];
  const steel = demoItems[1];
  const prLines = [
    { itemId: cement.id, itemCode: cement.itemCode, itemName: cement.name, itemType: "Material", unit: cement.unit, quantity: 80, rate: 560, amount: 44800 },
    { itemId: steel.id, itemCode: steel.itemCode, itemName: steel.name, itemType: "Material", unit: steel.unit, quantity: 100, rate: 98, amount: 9800 }
  ];
  const prTotal = prLines.reduce((sum, line) => sum + line.amount, 0);
  seedArray("estateERP_purchaseRequisitions", [
    { id: "PR-DEMO-001", prNumber: "PR-2026-0001", projectId, projectName, budgetHead: "Structural Work", deadline: date(14), requestedBy: "Rafiq Ahmed", justification: "Replenish approved structural material requirements.", items: prLines, estimatedTotal: prTotal, notes: "Linked to the sample RFQ, PO, GRN and invoice.", status: "Approved", createdAt: stamp(-12), updatedAt: stamp(-10), approvedBy: "Samira Rahman", history: [{ action: "Draft Created", actor: "Rafiq Ahmed", at: stamp(-12) }, { action: "Submitted for Approval", actor: "Rafiq Ahmed", at: stamp(-11) }, { action: "Approved", actor: "Samira Rahman", at: stamp(-10) }] },
    { id: "PR-DEMO-002", prNumber: "PR-2026-0002", projectId, projectName, budgetHead: "MEP Materials", deadline: date(21), requestedBy: "Nusrat Jahan", justification: "Prepare materials for the next MEP work package.", items: [{ itemId: steel.id, itemCode: steel.itemCode, itemName: steel.name, itemType: "Material", unit: steel.unit, quantity: 45, rate: 98, amount: 4410 }], estimatedTotal: 4410, notes: "Approved request with an open RFQ awaiting vendor quotations.", status: "Approved", createdAt: stamp(-5), updatedAt: stamp(-3), history: [{ action: "Submitted for Approval", actor: "Nusrat Jahan", at: stamp(-5) }, { action: "Approved", actor: "Samira Rahman", at: stamp(-3) }] },
    { id: "PR-DEMO-003", prNumber: "PR-2026-0003", projectId, projectName, budgetHead: "Finishing Materials", deadline: date(28), requestedBy: "Rafiq Ahmed", justification: "Reserve materials for the upcoming finishing phase.", items: [{ itemId: cement.id, itemCode: cement.itemCode, itemName: cement.name, itemType: "Material", unit: cement.unit, quantity: 24, rate: 560, amount: 13440 }], estimatedTotal: 13440, notes: "Waiting for Project Manager approval.", status: "Pending Approval", createdAt: stamp(-1), updatedAt: stamp(-1), history: [{ action: "Submitted for Approval", actor: "Rafiq Ahmed", at: stamp(-1) }] },
    { id: "PR-DEMO-004", prNumber: "PR-2026-0004", projectId, projectName, budgetHead: "Structural Work", deadline: date(18), requestedBy: "Nusrat Jahan", justification: "Purchase remaining reinforcement steel for Tower B.", items: [{ itemId: steel.id, itemCode: steel.itemCode, itemName: steel.name, itemType: "Material", unit: steel.unit, quantity: 45, rate: 98, amount: 4410 }], estimatedTotal: 4410, notes: "Approved and ready for vendor comparison.", status: "Approved", createdAt: stamp(-4), updatedAt: stamp(-2), history: [{ action: "Submitted for Approval", actor: "Nusrat Jahan", at: stamp(-4) }, { action: "Approved", actor: "Samira Rahman", at: stamp(-2) }] }
  ]);

  const quoteItems = prLines.map(line => ({ ...line, rate: line.itemId === cement.id ? 550 : 96, amount: line.quantity * (line.itemId === cement.id ? 550 : 96) }));
  const quoteTotal = quoteItems.reduce((sum, line) => sum + line.amount, 0);
  const rfqRecord = {
    id: "RFQ-DEMO-001", rfqNumber: "RFQ-2026-0001", prId: "PR-DEMO-001", prNumber: "PR-2026-0001",
    projectName, vendorIds: ["VEN-001", "VEN-002"],
    quotes: [
      { id: "QUOTE-DEMO-001", vendorId: "VEN-001", vendorName, quoteReference: "DMC-Q-2601", quoteDate: date(-9), validity: date(30), leadTime: "7 days", warranty: "12 months", terms: "30 days credit after verified invoice", notes: "Preferred approved supplier.", items: quoteItems, total: quoteTotal, status: "Received", receivedAt: stamp(-9) },
      { id: "QUOTE-DEMO-002", vendorId: "VEN-002", vendorName: "Metro Steel & Rebar", quoteReference: "MSR-Q-2602", quoteDate: date(-9), validity: date(30), leadTime: "10 days", warranty: "18 months", terms: "40% advance, balance on delivery", notes: "Alternative quotation.", items: quoteItems.map(line => ({ ...line, rate: Number(line.rate) + 10, amount: Number(line.amount) + Number(line.quantity) * 10 })), total: quoteTotal + prLines.reduce((sum, line) => sum + Number(line.quantity) * 10, 0), status: "Received", receivedAt: stamp(-9) }
    ],
    submissionDeadline: date(-5), preparedBy: "Fatima Ahmed", instructions: "Quote each requested line and include delivery terms.",
    status: "Comparison Complete", selectedQuoteId: "QUOTE-DEMO-001", selectionReason: "Best evaluated price and confirmed delivery schedule.",
    convertedToPOId: "PO-DEMO-001", selectedBy: "Fatima Ahmed", selectedAt: stamp(-8),
    createdAt: stamp(-10), updatedAt: stamp(-8), history: [{ action: "RFQ Created", actor: "Fatima Ahmed", at: stamp(-10) }, { action: "Vendor Quotation Selected", actor: "Fatima Ahmed", at: stamp(-8) }]
  };
  const rfqOpen = {
    id: "RFQ-DEMO-002", rfqNumber: "RFQ-2026-0002", prId: "PR-DEMO-002", prNumber: "PR-2026-0002",
    projectName, vendorIds: ["VEN-001", "VEN-002"], quotes: [], submissionDeadline: date(10),
    preparedBy: "Fatima Ahmed", instructions: "Submit MEP material quotations with warranty and lead time.",
    status: "Open", selectedQuoteId: "", selectionReason: "", createdAt: stamp(-1), updatedAt: stamp(-1),
    history: [{ action: "RFQ Created", actor: "Fatima Ahmed", at: stamp(-1) }]
  };
  const readyItems = [{ itemId: steel.id, itemCode: steel.itemCode, itemName: steel.name, itemType: "Material", unit: steel.unit, quantity: 45, rate: 96, amount: 4320 }];
  const rfqReady = {
    id: "RFQ-DEMO-003", rfqNumber: "RFQ-2026-0003", prId: "PR-DEMO-004", prNumber: "PR-2026-0004",
    projectName, vendorIds: ["VEN-001", "VEN-002"],
    quotes: [{ id: "QUOTE-DEMO-003", vendorId: "VEN-001", vendorName, quoteReference: "DMC-Q-2603", quoteDate: date(-1), validity: date(30), leadTime: "5 days", warranty: "12 months", terms: "30 days credit after verified invoice", notes: "Selected demo quotation.", items: readyItems, total: 4320, status: "Received", receivedAt: stamp(-1) }],
    submissionDeadline: date(12), preparedBy: "Fatima Ahmed", instructions: "Compare quotations before issuing the PO.",
    status: "Comparison Complete", selectedQuoteId: "QUOTE-DEMO-003", selectionReason: "Competitive rate and reliable delivery.",
    selectedBy: "Fatima Ahmed", selectedAt: stamp(0), createdAt: stamp(-2), updatedAt: stamp(0),
    history: [{ action: "RFQ Created", actor: "Fatima Ahmed", at: stamp(-2) }, { action: "Vendor Quotation Selected", actor: "Fatima Ahmed", at: stamp(0) }]
  };
  seedArray("estateERP_rfqs", [rfqRecord, rfqOpen, rfqReady]);
  const poItems = prLines.map(line => ({ ...line, rate: line.itemId === cement.id ? 550 : 96, amount: line.quantity * (line.itemId === cement.id ? 550 : 96) }));
  const poSubtotal = poItems.reduce((sum, line) => sum + line.amount, 0);
  seedArray("estateERP_purchaseOrders", [
    { id: "PO-DEMO-001", poNumber: "PO-2026-0001", rfqId: "RFQ-DEMO-001", rfqNumber: "RFQ-2026-0001", prId: "PR-DEMO-001", prNumber: "PR-2026-0001", projectName, vendorId: "VEN-001", vendorName, quoteId: "QUOTE-DEMO-001", quoteReference: "DMC-Q-2601", items: poItems, subtotal: poSubtotal, total: poSubtotal, currency: "BDT", issueDate: date(-8), expectedDeliveryDate: date(-1), deliverySchedule: "Two staged deliveries to the Green Valley site store.", deliveryAddress: "Green Valley Residency, Dhaka", paymentTerms: "30 days after verified invoice", terms: "Quality inspection required at receipt.", internalNotes: "Demo PO linked to PR-2026-0001 and RFQ-2026-0001.", status: "Issued", createdAt: stamp(-8), updatedAt: stamp(-7), createdBy: "Fatima Ahmed", history: [{ action: "Purchase Order Issued", by: "Fatima Ahmed", at: stamp(-7) }] }
  ]);
  const po = (read("estateERP_purchaseOrders", []) || []).find(item => item.id === "PO-DEMO-001");
  const receiptItems = poItems.map(line => ({ itemId: line.itemId, itemName: line.itemName, itemCode: line.itemCode, unit: line.unit, budgetHead: line.budgetHead || "Construction Materials", orderedQty: line.quantity, previouslyReceived: 0, receivedQty: line.itemId === cement.id ? 60 : 80, acceptedQty: line.itemId === cement.id ? 58 : 78, damagedQty: line.itemId === cement.id ? 2 : 2, rejectedQty: 0, rate: line.rate, qualityStatus: "Accepted with minor damage" }));
  const acceptedQty = receiptItems.reduce((sum, line) => sum + line.acceptedQty, 0);
  const damagedQty = receiptItems.reduce((sum, line) => sum + line.damagedQty, 0);
  seedArray("estateERP_goodsReceipts", [
    { id: "GRN-DEMO-001", grnNumber: "GRN-2026-0001", poId: "PO-DEMO-001", poNumber: "PO-2026-0001", prId: "PR-DEMO-001", prNumber: "PR-2026-0001", rfqId: "RFQ-DEMO-001", vendorId: "VEN-001", vendorName, projectName, warehouseId, warehouseName: warehouse.name || warehouse.warehouseName || "Main Project Store", receiptDate: date(-5), challanNo: "CH-2601-05", receivedBy: "Rahim Ahmed", supplierRep: "Rahim Uddin", items: receiptItems, receivedQty: receiptItems.reduce((sum, line) => sum + line.receivedQty, 0), acceptedQty, damagedQty, rejectedQty: 0, qualityNotes: "Accepted quantity inspected and posted to stock.", remarks: "Sample partial delivery; balance remains open on the PO.", status: "Received", inventoryPosted: true, createdAt: stamp(-5), updatedAt: stamp(-5), createdBy: "Rahim Ahmed", history: [{ action: "Goods Receipt Confirmed", by: "Rahim Ahmed", at: stamp(-5) }] }
  ]);
  seedArray("estateERP_grns", [
    { id: "GRN-DEMO-001", grnNumber: "GRN-2026-0001", poId: "PO-DEMO-001", poNumber: "PO-2026-0001", vendorId: "VEN-001", vendorName, projectName, warehouseId, warehouseName: warehouse.name || "Main Project Store", receiptDate: date(-5), status: "Received", acceptedQty, items: receiptItems.map(line => ({ ...line, quantity: line.acceptedQty, receivedQuantity: line.receivedQty })) }
  ]);

  const invoiceItems = receiptItems.map(line => ({ itemId: line.itemId, itemName: line.itemName, itemCode: line.itemCode, unit: line.unit, invoiceQty: line.acceptedQty, acceptedQty: line.acceptedQty, availableQty: line.acceptedQty, rate: line.rate, amount: line.acceptedQty * line.rate }));
  const invoiceSubtotal = invoiceItems.reduce((sum, line) => sum + line.amount, 0);
  const vatAmount = invoiceSubtotal * 0.15;
  const aitAmount = invoiceSubtotal * 0.05;
  const tdsAmount = invoiceSubtotal * 0.05;
  const invoiceNet = invoiceSubtotal + vatAmount - aitAmount - tdsAmount;
  seedArray("estateERP_vendorInvoices", [
    { id: "INV-DEMO-001", internalReference: "VIN-2026-0001", invoiceNumber: "DMC-INV-2601", vendorReference: "DMC-2601", poId: "PO-DEMO-001", poNumber: "PO-2026-0001", grnId: "GRN-DEMO-001", grnNumber: "GRN-2026-0001", prId: "PR-DEMO-001", prNumber: "PR-2026-0001", rfqId: "RFQ-DEMO-001", vendorId: "VEN-001", vendorName, projectName, tower: "Tower A", phase: "Structure", budgetHead: "Construction Materials", invoiceDate: date(-4), dueDate: date(26), attachmentName: "DMC-INV-2601-demo.pdf", items: invoiceItems, subtotal: invoiceSubtotal, vatRate: 15, vatAmount, aitRate: 5, aitAmount, tdsRate: 5, tdsAmount, adjustment: 0, netPayable: invoiceNet, taxNotes: "Demo VAT, AIT and TDS calculation.", remarks: "Verified against accepted GRN quantities.", status: "Verified", paidAmount: 0, createdAt: stamp(-4), updatedAt: stamp(-3), createdBy: "Fatima Ahmed", history: [{ action: "Invoice Captured", status: "Draft", by: "Fatima Ahmed", at: stamp(-4) }, { action: "Invoice Verified", status: "Verified", by: "Accounts", at: stamp(-3) }] }
  ]);
  const invoice = (read("estateERP_vendorInvoices", []) || []).find(item => item.id === "INV-DEMO-001");
  const apBill = { id: "AP-DEMO-001", reference: "AP-2026-0001", invoiceId: "INV-DEMO-001", invoiceNumber: "DMC-INV-2601", vendorId: "VEN-001", vendorName, poId: "PO-DEMO-001", poNumber: "PO-2026-0001", grnId: "GRN-DEMO-001", grnNumber: "GRN-2026-0001", prId: "PR-DEMO-001", prNumber: "PR-2026-0001", projectName, tower: "Tower A", phase: "Structure", budgetHead: "Construction Materials", invoiceDate: date(-4), dueDate: date(26), amount: invoice?.netPayable || invoiceNet, currency: "BDT", status: "Approved", sourceStatus: "Verified", createdAt: stamp(-3), updatedAt: stamp(-2), history: [{ action: "Imported from Vendor Invoice", by: "System", at: stamp(-3) }, { action: "Approved", by: "Accounts", at: stamp(-2), remarks: "Matched to PO and accepted GRN." }] };
  appendUnique("estateERP_apBills", [apBill]);
  seedArray("estateERP_paymentRequests", [
    { id: "PAYREQ-DEMO-001", requestNumber: "PAY-2026-0001", invoiceId: "INV-DEMO-001", vendorInvoiceId: "INV-DEMO-001", invoiceNumber: "DMC-INV-2601", vendorId: "VEN-001", vendorName, amount: Math.round(invoiceNet / 2 * 100) / 100, status: "Pending Approval", requestedBy: "Fatima Ahmed", requestDate: date(-1), dueDate: date(26), purpose: "First partial payment against verified materials invoice.", payments: [], history: [{ action: "Submitted for Approval", by: "Fatima Ahmed", date: stamp(-1), remarks: "Payment request linked to verified invoice." }], createdAt: stamp(-1), updatedAt: stamp(-1) }
  ]);
  seedArray("estateERP_paymentVouchers", []);
  seedArray("estateERP_vendorLedgerEntries", [
    { id: "VL-DEMO-001", vendorId: "VEN-001", vendorName, sourceModule: "Accounts Payable", sourceId: "AP-DEMO-001", reference: "DMC-INV-2601", billReference: "AP-2026-0001", date: date(-3), description: "Verified vendor invoice", debit: 0, credit: invoiceNet, balanceEffect: invoiceNet, transactionType: "Bill", createdAt: stamp(-3) }
  ]);

  const bookedSchedule = schedule.map(item => ({ ...item }));
  seedArray("estateERP_arInstallments", bookedSchedule.slice(0, 3).map((item, index) => ({
    id: "AR-DEMO-00" + (index + 1), reference: "AR-2026-000" + (index + 1), sourceInstallmentId: item.id,
    bookingId: "BK-DEMO-001", bookingReference: "BK-2026-0001", customerName: buyerName, customerPhone: buyerPhone,
    projectName, unit: bookingUnitName, name: item.title, dueDate: item.dueDate, amount: item.amount,
    remarks: "Imported from the unit booking schedule.", createdAt: stamp(-30),
    history: [{ action: "Imported from Sales Installment Plan", by: "System", at: stamp(-30) }]
  })));
  const arInstallments = read("estateERP_arInstallments", []);
  if (Array.isArray(arInstallments)) {
    arInstallments.filter(item => String(item.id || "").startsWith("AR-DEMO-")).forEach((item, index) => {
      const sourceInstallment = bookedSchedule[index];
      if (!sourceInstallment) return;
      Object.assign(item, { bookingId: "BK-DEMO-001", bookingReference: "BK-2026-0001", customerName: buyerName, customerPhone: buyerPhone, projectName, unit: bookingUnitName, name: sourceInstallment.title, dueDate: sourceInstallment.dueDate, amount: sourceInstallment.amount });
    });
    write("estateERP_arInstallments", arInstallments);
  }
  seedArray("estateERP_arReceipts", [
    { id: "RCT-DEMO-001", receiptNo: "RCT-2026-0001", installmentId: "AR-DEMO-001", installmentReference: "AR-2026-0001", bookingId: "BK-DEMO-001", bookingReference: "BK-2026-0001", customerName: buyerName, customerPhone: buyerPhone, projectName, unit: bookingUnitName, paymentDate: date(-20), amount: bookingDownPayment, method: "Bank Transfer", account: "Bank Account", transactionReference: "BANK-DEMO-2601", remarks: "Booking down payment received.", status: "Posted", createdBy: "Accounts", createdAt: stamp(-20), history: [{ action: "Receipt Posted", by: "Accounts", at: stamp(-20) }] }
  ]);
  const arReceipts = read("estateERP_arReceipts", []);
  if (Array.isArray(arReceipts)) {
    const demoReceipt = arReceipts.find(item => item.id === "RCT-DEMO-001");
    if (demoReceipt) Object.assign(demoReceipt, { bookingId: "BK-DEMO-001", bookingReference: "BK-2026-0001", customerName: buyerName, customerPhone: buyerPhone, projectName, unit: bookingUnitName, amount: bookingDownPayment });
    write("estateERP_arReceipts", arReceipts);
  }
  seedArray("estateERP_arAdjustments", []);

  const financialLog = read("estateERP_financialLog", []);
  if (Array.isArray(financialLog)) {
    [
      { id: "FL-DEMO-AR-001", sourceModule: "Accounts Receivable", sourceId: "RCT-DEMO-001", reference: "RCT-2026-0001", date: date(-20), type: "Customer Receipt", narration: "Booking down payment from " + buyerName, project: projectName, customerName: buyerName, bookingReference: "BK-2026-0001", unit: bookingUnitName, debit: bookingDownPayment, credit: bookingDownPayment, lines: [{ accountCode: "1002", accountName: "Bank Account", debit: bookingDownPayment, credit: 0 }, { accountCode: "1101", accountName: "Accounts Receivable", debit: 0, credit: bookingDownPayment }], status: "Posted", immutable: true, createdAt: stamp(-20) },
      { id: "FL-DEMO-AP-001", sourceModule: "Accounts Payable", sourceId: "AP-DEMO-001", reference: "AP-2026-0001", date: date(-3), type: "Vendor Bill", narration: "Verified materials invoice payable", project: projectName, tower: "Tower A", phase: "Structure", budgetHead: "Construction Materials", vendorName, debit: invoiceSubtotal + vatAmount, credit: invoiceSubtotal + vatAmount, lines: [{ accountCode: "5201", accountName: "Construction Materials Expense", debit: invoiceSubtotal, credit: 0 }, { accountCode: "1301", accountName: "Input VAT Receivable", debit: vatAmount, credit: 0 }, { accountCode: "2201", accountName: "AIT Payable", debit: 0, credit: aitAmount }, { accountCode: "2202", accountName: "TDS Payable", debit: 0, credit: tdsAmount }, { accountCode: "2001", accountName: "Accounts Payable", debit: 0, credit: invoiceNet }], status: "Posted", immutable: true, createdAt: stamp(-3) }
    ].forEach(entry => {
      const existing = financialLog.find(item => item.id === entry.id);
      if (existing) Object.assign(existing, entry);
      else financialLog.push(entry);
    });
    write("estateERP_financialLog", financialLog);
  }

  const employees = read("estateERP_employees", null);
  if (!Array.isArray(employees) || !employees.length) {
    seedArray("estateERP_employees", [
      { id: "EMP-001", name: "Rahim Ahmed", email: "rahim@estateerp.com", phone: "01712345678", department: "Management", designation: "General Manager", joiningDate: "2023-01-15", status: "Active", salary: 85000, contractType: "Permanent", address: "Dhaka, Bangladesh", documents: [], employmentHistory: [], paymentMethod: "Bank Transfer" },
      { id: "EMP-002", name: "Nusrat Jahan", email: "nusrat@estateerp.com", phone: "01812345678", department: "HR", designation: "HR Executive", joiningDate: "2023-04-10", status: "Active", salary: 42000, contractType: "Permanent", address: "Dhaka, Bangladesh", documents: [], employmentHistory: [], paymentMethod: "Bank Transfer" },
      { id: "EMP-003", name: "Sakib Hasan", email: "sakib@estateerp.com", phone: "01912345678", department: "Sales", designation: "Sales Executive", joiningDate: "2024-02-20", status: "Active", salary: 35000, contractType: "Permanent", address: "Dhaka, Bangladesh", documents: [], employmentHistory: [], paymentMethod: "Bank Transfer" },
      { id: "EMP-004", name: "Farzana Islam", email: "farzana@estateerp.com", phone: "01612345678", department: "Accounts", designation: "Accountant", joiningDate: "2023-08-05", status: "Active", salary: 48000, contractType: "Permanent", address: "Dhaka, Bangladesh", documents: [], employmentHistory: [], paymentMethod: "Bank Transfer" },
      { id: "EMP-005", name: "Tanvir Hossain", email: "tanvir@estateerp.com", phone: "01512345678", department: "Projects", designation: "Project Coordinator", joiningDate: "2022-11-12", status: "Inactive", salary: 50000, contractType: "Contract", address: "Dhaka, Bangladesh", documents: [], employmentHistory: [], paymentMethod: "Bank Transfer" },
      { id: "EMP-006", name: "Maliha Chowdhury", email: "maliha@estateerp.com", phone: "01798765432", department: "Architecture", designation: "Junior Architect", joiningDate: "2024-06-01", status: "Active", salary: 45000, contractType: "Probation", address: "Dhaka, Bangladesh", documents: [], employmentHistory: [], paymentMethod: "Bank Transfer" }
    ]);
  }
  const employeeRows = read("estateERP_employees", []);
  seedArray("estateERP_leave_policies", [
    { id: "POL-01", name: "Annual Leave", days: 18, carry: 5, paid: true },
    { id: "POL-02", name: "Casual Leave", days: 10, carry: 0, paid: true },
    { id: "POL-03", name: "Sick Leave", days: 14, carry: 0, paid: true },
    { id: "POL-04", name: "Unpaid Leave", days: 0, carry: 0, paid: false }
  ]);
  seedArray("estateERP_leaves", [
    { id: "LEV-DEMO-001", employeeId: "EMP-002", policyId: "POL-01", startDate: date(8), endDate: date(9), days: 2, reason: "Family event", supportingDocument: "", appliedDate: date(-1), createdAt: Date.now() - 86400000, status: "Pending Manager", managerApprovedAt: null, hrApprovedAt: null },
    { id: "LEV-DEMO-002", employeeId: "EMP-006", policyId: "POL-03", startDate: date(-10), endDate: date(-9), days: 2, reason: "Medical recovery", supportingDocument: "", appliedDate: date(-12), createdAt: Date.now() - 12 * 86400000, status: "Approved", managerApprovedAt: Date.now() - 11 * 86400000, hrApprovedAt: Date.now() - 10 * 86400000 }
  ]);
  seedArray("estateERP_attendance", (Array.isArray(employeeRows) ? employeeRows : []).filter(employee => employee.status === "Active").map((employee, index) => ({
    id: "ATT-DEMO-" + employee.id, employeeId: employee.id, date: date(0), shiftId: "SHIFT-01",
    checkIn: index === 2 ? "09:18" : "08:55", checkOut: "18:05", status: index === 2 ? "Late" : "Present", method: "Manual", notes: "Demo daily attendance."
  })));
  if (localStorage.getItem("estateERP_currentEmployeeId") === null) localStorage.setItem("estateERP_currentEmployeeId", "EMP-001");
  const payrollMonth = date(0).slice(0, 7);
  const payrollRows = (Array.isArray(employeeRows) ? employeeRows : []).filter(employee => employee.status === "Active").map((employee, index) => {
    const basic = Number(employee.salary || 0);
    const house = Math.round(basic * 0.2);
    const medical = 1500;
    const transport = 1000;
    const absenceDeduction = index === 2 ? Math.round(basic / 30) : 0;
    const allowances = house + medical + transport;
    const deductions = absenceDeduction;
    return { id: "PAY-" + employee.id + "-" + payrollMonth, employeeId: employee.id, month: payrollMonth, basic, house, medical, transport, overtime: 0, bonus: 0, allowances, absenceDeduction, tax: 0, advance: 0, deductions, net: Math.max(0, basic + allowances - deductions), absentDays: index === 2 ? 1 : 0, leaveDays: 0, attendanceDays: 20, status: index === 0 ? "Processed" : "Draft", note: "Sample monthly payroll run.", createdAt: stamp(-1) };
  });
  seedArray("estateERP_payroll", payrollRows);
  if (!localStorage.getItem("estateERP_leaveBalances")) {
    write("estateERP_leaveBalances", (Array.isArray(employeeRows) ? employeeRows : []).map(employee => ({ employeeId: employee.id, balances: [{ policyId: "POL-01", entitled: 18, used: employee.id === "EMP-006" ? 2 : 0 }, { policyId: "POL-02", entitled: 10, used: 0 }, { policyId: "POL-03", entitled: 14, used: employee.id === "EMP-006" ? 2 : 0 }] })));
  }

  seedArray("estateERP_crmCommunications", [
    { id: "COM-DEMO-001", leadId: "LD-1001", leadName: buyerName, type: "Call", channel: "Phone", subject: "Initial apartment enquiry", notes: "Discussed budget and project availability.", date: date(-3), createdAt: stamp(-3), loggedBy: "Maliha Chowdhury" },
    { id: "COM-DEMO-002", leadId: "LD-1003", leadName: "Fahim Rahman", type: "Meeting", channel: "In Person", subject: "Payment plan review", notes: "Shared the quarterly installment plan.", date: date(-1), createdAt: stamp(-1), loggedBy: "Sakib Hasan" }
  ]);
  seedArray("estateERP_crmFollowups", [
    { id: "FU-DEMO-001", leadId: "LD-1001", leadName: buyerName, type: "Call", subject: "Confirm site visit", date: date(1), time: "10:00", priority: "High", status: "Pending", notes: "Confirm preferred unit and parking.", createdAt: stamp(-1) },
    { id: "FU-DEMO-002", leadId: "LD-1003", leadName: "Fahim Rahman", type: "Meeting", subject: "Review revised offer", date: date(2), time: "14:30", priority: "Medium", status: "Pending", notes: "Discuss the payment schedule.", createdAt: stamp(-1) }
  ]);
  seedArray("estateERP_customerProfiles", [
    { id: "CUS-DEMO-001", leadId: "LD-1001", customerId: "LD-1001", name: buyerName, email: buyer.email || "arif@example.demo", phone: buyerPhone, address: "Dhaka, Bangladesh", status: "Active", notes: "Customer with one active residential booking." }
  ]);
  const customerProfiles = read("estateERP_customerProfiles", []);
  if (Array.isArray(customerProfiles)) {
    const demoProfile = customerProfiles.find(item => item.id === "CUS-DEMO-001");
    if (demoProfile) Object.assign(demoProfile, { leadId: "LD-1001", customerId: "LD-1001", name: buyerName, email: buyer.email || "arif@example.demo", phone: buyerPhone, notes: "Customer with one active residential booking." });
    write("estateERP_customerProfiles", customerProfiles);
  }
  seedArray("estateERP_customerTickets", [
    { id: "TKT-DEMO-001", customerId: "LD-1002", customerName: "Nabila Karim", subject: "Parking allocation confirmation", category: "Booking", status: "Open", priority: "Normal", description: "Please confirm the parking bay included with the booking.", createdAt: stamp(-2) }
  ]);

  const storeLots = [];
  demoItems.forEach((item, index) => storeLots.push({
    id: "LOT-DEMO-OPEN-" + index, itemId: item.id, warehouseId, batch: "OPEN-" + item.itemCode,
    receivedQty: index === 0 ? 200 : 1000, remainingQty: index === 0 ? 200 : 1000,
    unitCost: item.standardRate, receivedDate: date(-60), source: "Opening Balance"
  }));
  receiptItems.forEach((line, index) => storeLots.push({
    id: "LOT-DEMO-GRN-" + index, itemId: line.itemId, warehouseId, batch: "CH-2601-05",
    receivedQty: line.acceptedQty, remainingQty: line.acceptedQty, unitCost: line.rate,
    receivedDate: date(-5), source: "GRN-2026-0001", grnId: "GRN-DEMO-001", poId: "PO-DEMO-001"
  }));
  appendUnique("estateERP_stockLots", storeLots);
  const balanceRows = [];
  demoItems.forEach((item, index) => {
    balanceRows.push({
      id: "BAL-DEMO-" + index, itemId: item.id, itemName: item.name, warehouseId,
      quantity: (index === 0 ? 200 : 1000) + receiptItems[index].acceptedQty,
      currentStock: (index === 0 ? 200 : 1000) + receiptItems[index].acceptedQty,
      averageRate: item.standardRate, lots: []
    });
  });
  const stockBalances = read("estateERP_stockBalances", []);
  if (Array.isArray(stockBalances)) {
    balanceRows.forEach(balance => {
      if (!stockBalances.some(item => item.itemId === balance.itemId && item.warehouseId === balance.warehouseId)) stockBalances.push(balance);
    });
    write("estateERP_stockBalances", stockBalances);
  }
  appendUnique("estateERP_stockMovements", [
    ...demoItems.map((item, index) => ({ id: "MOV-DEMO-OPEN-" + index, date: stamp(-60), itemId: item.id, itemName: item.name, warehouseId, type: "Opening", movementType: "Opening", reference: "DEMO-OPENING", quantity: index === 0 ? 200 : 1000, rate: item.standardRate, remarks: "Opening stock for demo inventory." })),
    ...receiptItems.map((line, index) => ({ id: "MOV-DEMO-GRN-" + index, date: stamp(-5), itemId: line.itemId, itemName: line.itemName, warehouseId, type: "IN", movementType: "Stock In", reference: "GRN-2026-0001", referenceType: "GRN", referenceId: "GRN-DEMO-001", quantity: line.acceptedQty, rate: line.rate, remarks: "Accepted quantities received from vendor." }))
  ]);
  const importedGRNs = read("estateERP_importedGRNs", []);
  if (Array.isArray(importedGRNs) && !importedGRNs.includes("GRN-DEMO-001")) {
    importedGRNs.push("GRN-DEMO-001");
    write("estateERP_importedGRNs", importedGRNs);
  }
  const grnImports = read("estateERP_grnImports", []);
  if (Array.isArray(grnImports)) {
    receiptItems.forEach((line, index) => {
      const lineKey = "GRN-DEMO-001:" + line.itemId + ":" + index;
      if (!grnImports.some(entry => entry.lineKey === lineKey)) {
        grnImports.push({ lineKey, grnId: "GRN-DEMO-001", itemId: line.itemId, warehouseId, quantity: line.acceptedQty, importedAt: stamp(-5) });
      }
    });
    write("estateERP_grnImports", grnImports);
  }
  seedArray("estateERP_approvalWorkflows", [
    { id: "WF-PR", name: "Purchase Requisition", module: "procurement", thresholds: [{ maxAmount: 100000, steps: ["Project Manager", "Accounts"] }, { maxAmount: null, steps: ["Project Manager", "Management", "Accounts"] }], active: true },
    { id: "WF-LEAVE", name: "Employee Leave", module: "hrms", thresholds: [{ maxAmount: null, steps: ["Manager", "HR"] }], active: true },
    { id: "WF-DISCOUNT", name: "Sales Discount", module: "sales", thresholds: [{ maxAmount: 300000, steps: ["Sales Manager"] }, { maxAmount: null, steps: ["Sales Manager", "Management"] }], active: true },
    { id: "WF-LEGAL", name: "Seller Listing Verification", module: "legal", thresholds: [{ maxAmount: null, steps: ["Legal", "Compliance", "Management"] }], active: true },
    { id: "WF-MILESTONE", name: "Construction Milestone", module: "projects", thresholds: [{ maxAmount: null, steps: ["Architect", "Project Manager", "Management"] }], active: true },
    { id: "WF-PAYMENT", name: "Vendor Payment", module: "accounting", thresholds: [{ maxAmount: 50000, steps: ["Accounts"] }, { maxAmount: null, steps: ["Accounts", "Management"] }], active: true }
  ]);
  seedArray("estateERP_companies", [
    { id: "COMP-DEMO-001", name: "Estate ERP Developments Ltd.", registrationNo: "DEMO-COMP-001", taxId: "DEMO-TIN-001", currency: "BDT", country: "Bangladesh", status: "Active" }
  ]);
  seedArray("estateERP_branches", [
    { id: "BR-DEMO-001", companyId: "COMP-DEMO-001", name: "Head Office", code: "HO-001", location: "Dhaka", status: "Active" },
    { id: "BR-DEMO-002", companyId: "COMP-DEMO-001", name: "Green Valley Site Office", code: "GVR-SITE", location: "Uttara, Dhaka", status: "Active" }
  ]);
  seedArray("estateERP_locations", [
    { id: "LOC-DEMO-001", companyId: "COMP-DEMO-001", branchId: "BR-DEMO-001", name: "Head Office, Dhaka", type: "Office", status: "Active" },
    { id: "LOC-DEMO-002", companyId: "COMP-DEMO-001", branchId: "BR-DEMO-002", name: "Green Valley Project Site", type: "Project Site", status: "Active" }
  ]);
  seedArray("estateERP_businessUnits", [
    { id: "BU-DEMO-001", companyId: "COMP-DEMO-001", name: "Residential Development", code: "RES", status: "Active" },
    { id: "BU-DEMO-002", companyId: "COMP-DEMO-001", name: "Commercial Development", code: "COM", status: "Active" }
  ]);
  if (localStorage.getItem("estateERP_permissionMatrix") === null) {
    const roleNames = ["Admin", "HR", "Sales", "Procurement", "Accounts", "Legal", "Architect", "Project Manager", "Management"];
    const modules = ["hrms", "crm", "legal", "procurement", "accounting", "projects", "inventory", "sales", "analytics", "notifications", "documents", "esign", "admin"];
    const matrix = {};
    roleNames.forEach(role => {
      matrix[role] = {};
      modules.forEach(module => {
        const roleRecord = (read("estateERP_roles", []) || []).find(entry => entry.name === role);
        const allowed = role === "Admin" || roleRecord?.modules?.includes(module);
        matrix[role][module] = allowed ? ["view", "create", "edit", "approve", "export"] : [];
      });
    });
    write("estateERP_permissionMatrix", matrix);
  }
  seedArray("estateERP_templates", [
    { id: "TPL-DEMO-001", name: "Purchase Order", category: "Procurement", type: "Purchase Order", status: "Active", mergeFields: ["vendorName", "poNumber", "projectName", "items", "total"] },
    { id: "TPL-DEMO-002", name: "Vendor Invoice", category: "Finance", type: "Invoice", status: "Active", mergeFields: ["vendorName", "invoiceNumber", "subtotal", "tax", "netPayable"] },
    { id: "TPL-DEMO-003", name: "Sales Offer", category: "Sales", type: "Offer Letter", status: "Active", mergeFields: ["customerName", "projectName", "unitName", "netPrice", "validUntil"] }
  ]);

  seedArray("estateERP_auditTrail", [
    { id: "AUD-DEMO-001", module: "Procurement", recordId: "PR-DEMO-001", reference: "PR-2026-0001", action: "Approved", remarks: "Project materials request approved.", user: "Samira Rahman", createdAt: stamp(-10) },
    { id: "AUD-DEMO-002", module: "Procurement", recordId: "RFQ-DEMO-001", reference: "RFQ-2026-0001", action: "Quotation Selected", remarks: "Dhaka Construction Materials Ltd. selected.", user: "Fatima Ahmed", createdAt: stamp(-8) },
    { id: "AUD-DEMO-003", module: "Inventory", recordId: "GRN-DEMO-001", reference: "GRN-2026-0001", action: "Stock Received", remarks: "Accepted materials posted to the project store.", user: "Rahim Ahmed", createdAt: stamp(-5) },
    { id: "AUD-DEMO-004", module: "Sales", recordId: "BK-DEMO-001", reference: "BK-2026-0001", action: "Booking Confirmed", remarks: "Unit " + bookingUnitName + " booked with installment plan.", user: "Sales Admin", createdAt: stamp(-35) }
  ]);

  const organizationScopedKeys = [
    "estateERP_projects", "estateERP_milestones", "estateERP_workOrders", "estateERP_dailySiteUpdates",
    "estateERP_contractors", "estateERP_issuesRisks", "estateERP_boqItems", "estateERP_materialIssues",
    "estateERP_purchaseRequisitions", "estateERP_rfqs", "estateERP_purchaseOrders", "estateERP_goodsReceipts",
    "estateERP_grns", "estateERP_vendorInvoices", "estateERP_apBills", "estateERP_paymentRequests",
    "estateERP_paymentVouchers", "estateERP_vendorLedgerEntries", "estateERP_financialLog", "estateERP_units",
    "estateERP_bookings", "estateERP_arInstallments", "estateERP_arReceipts", "estateERP_crmLeads",
    "estateERP_crmQuotes", "estateERP_employees", "estateERP_attendance", "estateERP_leaves",
    "estateERP_payroll", "estateERP_inventoryItems", "estateERP_stockBalances", "estateERP_stockLots",
    "estateERP_stockMovements"
  ];
  const projectScopedKeys = new Set([
    "estateERP_projects", "estateERP_milestones", "estateERP_workOrders", "estateERP_dailySiteUpdates",
    "estateERP_contractors", "estateERP_issuesRisks", "estateERP_boqItems", "estateERP_materialIssues",
    "estateERP_purchaseRequisitions", "estateERP_rfqs", "estateERP_purchaseOrders", "estateERP_goodsReceipts",
    "estateERP_grns", "estateERP_vendorInvoices", "estateERP_apBills", "estateERP_paymentRequests",
    "estateERP_paymentVouchers", "estateERP_vendorLedgerEntries", "estateERP_financialLog", "estateERP_units",
    "estateERP_bookings", "estateERP_arInstallments", "estateERP_arReceipts", "estateERP_crmLeads",
    "estateERP_crmQuotes", "estateERP_inventoryItems", "estateERP_stockBalances", "estateERP_stockLots",
    "estateERP_stockMovements"
  ]);
  organizationScopedKeys.forEach(key => {
    const records = read(key, []);
    if (!Array.isArray(records)) return;
    records.forEach(record => {
      if (!record.companyId) record.companyId = "COMP-DEMO-001";
      if (!record.branchId) record.branchId = record.warehouseId || record.projectId || record.projectName || record.project || projectScopedKeys.has(key) ? "BR-DEMO-002" : "BR-DEMO-001";
    });
    write(key, records);
  });

  localStorage.setItem("estateERP_workflowSeedVersion", "5");
  localStorage.setItem(marker, "1");
})();
