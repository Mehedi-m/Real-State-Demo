(function () {
  const LOG_KEY = "estateERP_financialLog";
  const POLICY_KEY = "estateERP_revenueRecognitionPolicy";
  const readArray = key => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  };
  const amount = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const makeLine = (accountCode, accountName, debit, credit) => ({
    accountCode: String(accountCode),
    accountName: String(accountName),
    debit: amount(debit || 0),
    credit: amount(credit || 0)
  });
  const makeId = prefix => prefix + "-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();

  function post(entry) {
    if (!entry || !entry.sourceModule || !entry.sourceId || !entry.type) {
      throw new Error("A posted accounting entry requires a source module, source ID and type.");
    }
    const log = readArray(LOG_KEY);
    const existing = log.find(item =>
      item.sourceModule === entry.sourceModule &&
      String(item.sourceId) === String(entry.sourceId) &&
      item.type === entry.type
    );
    if (existing) return existing;

    if (!Array.isArray(entry.lines) || !entry.lines.length) {
      throw new Error("A posted accounting entry must contain double-entry lines.");
    }
    const lines = entry.lines.map(line => ({
      ...line,
      accountCode: String(line.accountCode || ""),
      accountName: String(line.accountName || ""),
      debit: amount(line.debit || 0),
      credit: amount(line.credit || 0)
    }));
    if (lines.some(line =>
      !line.accountCode ||
      !line.accountName ||
      !Number.isFinite(line.debit) ||
      !Number.isFinite(line.credit) ||
      line.debit < 0 ||
      line.credit < 0 ||
      (line.debit > 0 && line.credit > 0)
    )) {
      throw new Error("Accounting lines require a valid account and one non-negative debit or credit amount.");
    }
    const debit = amount(lines.reduce((sum, line) => sum + line.debit, 0));
    const credit = amount(lines.reduce((sum, line) => sum + line.credit, 0));
    if (debit <= 0 || Math.abs(debit - credit) > 0.01) {
      throw new Error("The accounting entry is not balanced.");
    }

    const record = {
      ...entry,
      id: entry.id || makeId("FL"),
      debit,
      credit,
      lines,
      status: "Posted",
      immutable: true,
      createdAt: entry.createdAt || new Date().toISOString()
    };
    log.push(record);
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
    const audit = readArray("estateERP_auditTrail");
    audit.push({
      id: makeId("AUD"),
      module: entry.sourceModule,
      recordId: record.id,
      reference: entry.reference || record.id,
      action: "Financial Entry Posted",
      remarks: entry.type,
      user: "Accounting System",
      createdAt: record.createdAt
    });
    localStorage.setItem("estateERP_auditTrail", JSON.stringify(audit));
    return record;
  }

  function recognizeBooking(booking, installments = []) {
    if (!booking || !booking.id) return [];
    const status = String(booking.status || "").toLowerCase();
    if (!["booked", "sold", "handed over", "handedover", "complete", "completed"].includes(status)) return [];

    const total = amount(booking.net ?? booking.totalPrice ?? booking.salePrice ?? 0);
    if (total <= 0) return [];
    const bookingId = String(booking.id);
    const reference = booking.reference || booking.bookingNumber || bookingId;
    const project = booking.project || booking.projectName || "";
    const customerName = booking.customerName || booking.buyerName || booking.leadName || "";
    const unit = booking.unitName || booking.unit || booking.unitNo || "";
    const posted = [];

    posted.push(post({
      sourceModule: "Sales",
      sourceId: bookingId,
      reference,
      date: String(booking.bookingDate || booking.createdAt || new Date().toISOString()).slice(0, 10),
      type: "Contract Receivable",
      narration: "Contract receivable and deferred revenue for " + reference,
      project,
      unit,
      customerName,
      bookingId,
      lines: [
        makeLine("1101", "Accounts Receivable", total, 0),
        makeLine("2301", "Deferred Revenue", 0, total)
      ]
    }));

    const log = readArray(LOG_KEY);
    const recognized = amount(log
      .filter(entry => entry.type === "Sales Revenue Recognition" && String(entry.bookingId || "") === bookingId)
      .reduce((sum, entry) => sum + (entry.lines || []).reduce((lineSum, line) =>
        lineSum + (String(line.accountCode) === "4001" ? Number(line.credit || 0) - Number(line.debit || 0) : 0), 0), 0));
    let remaining = Math.max(0, amount(total - recognized));
    const policy = localStorage.getItem(POLICY_KEY) || "handover";

    if (policy === "booking" && remaining > 0) {
      posted.push(post({
        sourceModule: "Revenue Recognition",
        sourceId: bookingId + ":booking",
        reference,
        date: String(booking.bookingDate || booking.createdAt || new Date().toISOString()).slice(0, 10),
        type: "Sales Revenue Recognition",
        narration: "Revenue recognized at booking for " + reference,
        project,
        unit,
        customerName,
        bookingId,
        lines: [
          makeLine("2301", "Deferred Revenue", remaining, 0),
          makeLine("4001", "Sales Revenue", 0, remaining)
        ]
      }));
      remaining = 0;
    }

    if (policy === "handover" && remaining > 0 &&
      (["handed over", "handedover", "complete", "completed"].includes(status) ||
       String(booking.handoverStatus || "").toLowerCase() === "approved")) {
      posted.push(post({
        sourceModule: "Revenue Recognition",
        sourceId: bookingId + ":handover",
        reference,
        date: String(booking.handoverDate || booking.updatedAt || new Date().toISOString()).slice(0, 10),
        type: "Sales Revenue Recognition",
        narration: "Revenue recognized after approved handover for " + reference,
        project,
        unit,
        customerName,
        bookingId,
        lines: [
          makeLine("2301", "Deferred Revenue", remaining, 0),
          makeLine("4001", "Sales Revenue", 0, remaining)
        ]
      }));
      remaining = 0;
    }

    if (policy === "installment" && remaining > 0) {
      const schedule = installments.length ? installments : booking.installmentSchedule || [];
      const due = schedule
        .filter(item => String(item.dueDate || "") <= new Date().toISOString().slice(0, 10))
        .sort((a, b) => String(a.dueDate || "").localeCompare(String(b.dueDate || "")));
      for (const installment of due) {
        if (remaining <= 0) break;
        const installmentId = String(installment.id || installment.sourceInstallmentId || "");
        const exists = log.some(entry =>
          entry.type === "Sales Revenue Recognition" &&
          entry.sourceId === installmentId + ":installment"
        );
        if (!installmentId || exists) continue;
        const recognizedAmount = Math.min(remaining, amount(installment.amount || 0));
        if (recognizedAmount <= 0) continue;
        posted.push(post({
          sourceModule: "Revenue Recognition",
          sourceId: installmentId + ":installment",
          reference: installment.reference || reference,
          date: installment.dueDate,
          type: "Sales Revenue Recognition",
          narration: "Revenue recognized for due installment " + (installment.reference || installment.name || installmentId),
          project,
          unit,
          customerName,
          bookingId,
          lines: [
            makeLine("2301", "Deferred Revenue", recognizedAmount, 0),
            makeLine("4001", "Sales Revenue", 0, recognizedAmount)
          ]
        }));
        remaining = amount(remaining - recognizedAmount);
      }
    }
    return posted;
  }

  function syncBookings() {
    const bookings = readArray("estateERP_bookings");
    const installments = readArray("estateERP_arInstallments");
    return bookings.flatMap(booking =>
      recognizeBooking(booking, installments.filter(item =>
        String(item.bookingId || "") === String(booking.id || booking._id || "")
      ))
    );
  }

  window.ERPAccounting = { makeLine, post, recognizeBooking, syncBookings };
})();
