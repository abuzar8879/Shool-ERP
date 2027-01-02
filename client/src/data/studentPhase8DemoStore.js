/**
 * Student Login – Phase 8: Fees & Payments (FRONTEND UI ONLY demo store).
 * Reuses existing Admin Login field names, statuses, and rules from:
 *  - FeeHeadPage.jsx (code, name, description, defaultAmount, isActive)
 *  - FeeStructurePage.jsx (academicYearId, classId, excludes LATE from structure lines)
 *  - LateFeeSetupPage.jsx (one-time late fee per academic year + class: amount, applicableFrom, isActive)
 *  - StudentFeeCollectionPage.jsx (PAID, PARTIALLY_PAID, UNPAID, PENDING; Full Payment / Installment; oldest first)
 *  - FeeReceiptManagementPage.jsx (receiptNumber, receiptDate, paymentModeLabel, amount, status: SUCCESS/PENDING/FAILED)
 *
 * No backend, API, database, payment gateway, or Admin Login modifications.
 */

const STORAGE_KEY = "ps_student_phase8_fees_demo_v1";
const CHANGE_EVENT = "ps:student-phase8-fees-change";

export const PHASE8_DEFAULT_STUDENT = Object.freeze({
  username: "STU2026001",
  studentName: "Rahul Sharma",
  admissionNo: "ADM-2026-001",
  academicYear: "2026–27",
  className: "5",
  section: "A",
  schoolName: "Greenwood Public School",
  branchName: "Main Campus",
});

export function resolvePhase8Student(selectedApp = null, studentSession = null) {
  return {
    ...PHASE8_DEFAULT_STUDENT,
    username: studentSession?.username || selectedApp?.studentUsername || PHASE8_DEFAULT_STUDENT.username,
    studentName: selectedApp?.applicantName || studentSession?.fullName || PHASE8_DEFAULT_STUDENT.studentName,
    admissionNo: selectedApp?.applicationNo || selectedApp?.admissionNo || PHASE8_DEFAULT_STUDENT.admissionNo,
    academicYear: selectedApp?.academicYear || PHASE8_DEFAULT_STUDENT.academicYear,
    className: selectedApp?.className || PHASE8_DEFAULT_STUDENT.className,
    section: selectedApp?.section || PHASE8_DEFAULT_STUDENT.section,
  };
}

export const FEE_STATUS_LABELS = Object.freeze({
  PAID: "Paid",
  PARTIALLY_PAID: "Partially Paid",
  UNPAID: "Unpaid",
  PENDING: "Payment Pending",
  SUCCESS: "Success",
  FAILED: "Failed",
});

export const ADMIN_FEE_HEADS = Object.freeze([
  { id: "fh-tui", code: "TUI", name: "Tuition Fee", description: "Annual classroom tuition and instruction", defaultAmount: 8000, isActive: true },
  { id: "fh-lab", code: "LAB", name: "Computer & Lab Fee", description: "Computer lab and science practical resources", defaultAmount: 2000, isActive: true },
  { id: "fh-lib", code: "LIB", name: "Library Fee", description: "Annual library access and reading materials", defaultAmount: 1000, isActive: true },
  { id: "fh-spt", code: "SPT", name: "Sports & Activity Fee", description: "Sports equipment and co-curricular activities", defaultAmount: 1000, isActive: true },
]);

export const TOTAL_STRUCTURE_FEES = ADMIN_FEE_HEADS.reduce((sum, h) => sum + h.defaultAmount, 0); // 12000

// Admin LateFeeSetupPage.jsx rule: one-time late fee per academic year & class (excluded from Fee Structure)
export const ADMIN_LATE_FEE_RULE = Object.freeze({
  code: "LATE",
  name: "Late Fees",
  academicYear: "2026–27",
  className: "5",
  amount: 250,
  applicableFrom: "2026-10-15",
  isActive: true,
});

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function formatFeeDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}

function buildQuarterlyInstallments() {
  return [
    { id: "inst-q1", number: 1, label: "Quarter 1 (Apr–Jun)", dueDate: "2026-04-15", amount: 3000, paidAmount: 3000, status: "PAID", paidDate: "2026-04-12", receiptNumber: "RCP-2026-0001" },
    { id: "inst-q2", number: 2, label: "Quarter 2 (Jul–Sep)", dueDate: "2026-07-15", amount: 3000, paidAmount: 0, status: "UNPAID", paidDate: "", receiptNumber: "" },
    { id: "inst-q3", number: 3, label: "Quarter 3 (Oct–Dec)", dueDate: "2026-10-15", amount: 3000, paidAmount: 0, status: "UNPAID", paidDate: "", receiptNumber: "" },
    { id: "inst-q4", number: 4, label: "Quarter 4 (Jan–Mar)", dueDate: "2027-01-15", amount: 3000, paidAmount: 0, status: "UNPAID", paidDate: "", receiptNumber: "" },
  ];
}

function buildMonthlyInstallments() {
  const months = [
    ["Apr", "2026-04-10"], ["May", "2026-05-10"], ["Jun", "2026-06-10"],
    ["Jul", "2026-07-10"], ["Aug", "2026-08-10"], ["Sep", "2026-09-10"],
    ["Oct", "2026-10-10"], ["Nov", "2026-11-10"], ["Dec", "2026-12-10"],
    ["Jan", "2027-01-10"], ["Feb", "2027-02-10"], ["Mar", "2027-03-10"],
  ];
  return months.map(([m, due], idx) => {
    const isPaid = idx < 3; // First 3 months paid = ₹3,000, Balance = ₹9,000
    return {
      id: `inst-m${idx + 1}`,
      number: idx + 1,
      label: `Month ${idx + 1} (${m})`,
      dueDate: due,
      amount: 1000,
      paidAmount: isPaid ? 1000 : 0,
      status: isPaid ? "PAID" : "UNPAID",
      paidDate: isPaid ? "2026-04-12" : "",
      receiptNumber: isPaid ? "RCP-2026-0001" : "",
    };
  });
}

function buildFullPaymentInstallments() {
  return [
    { id: "inst-full", number: 1, label: "Full Annual Fee", dueDate: "2026-07-15", amount: 12000, paidAmount: 0, status: "UNPAID", paidDate: "", receiptNumber: "" },
  ];
}

function initialStateForPlan(planMode = "QUARTERLY") {
  const isFull = planMode === "FULL_PAYMENT";
  const installments =
    planMode === "MONTHLY"
      ? buildMonthlyInstallments()
      : isFull
      ? buildFullPaymentInstallments()
      : buildQuarterlyInstallments();

  const receipts = isFull
    ? []
    : [
        {
          id: "rcp-seed-1",
          receiptNumber: "RCP-2026-0001",
          receiptDate: "2026-04-12",
          academicYear: "2026–27",
          installmentLabel: planMode === "MONTHLY" ? "Month 1–3 (Apr–Jun)" : "Quarter 1 (Apr–Jun)",
          feeAmount: 3000,
          lateFeeAmount: 0,
          amount: 3000,
          paymentMode: "UPI",
          paymentModeLabel: "Demo UPI / QR",
          status: "SUCCESS",
          statusLabel: "Success",
          transactionRef: "DEMO-TXN-20260412-001",
          requestKey: "seed-rcp-1",
        },
      ];

  return {
    planMode, // QUARTERLY | MONTHLY | FULL_PAYMENT
    paymentType: isFull ? "Full Payment" : "Installment",
    frequency: isFull ? "One-time" : planMode === "MONTHLY" ? "Monthly" : "Quarterly",
    installments,
    receipts,
    lateFeePaid: false,
    processedKeys: ["seed-rcp-1"],
  };
}

export function loadFeeDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.installments) && Array.isArray(parsed.receipts)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage read error
  }
  return initialStateForPlan("QUARTERLY");
}

function saveFeeDemoState(nextState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // ignore storage write error
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function subscribeFeeDemoState(listener) {
  const onEvent = () => listener(loadFeeDemoState());
  const onStorage = (e) => {
    if (e.key === STORAGE_KEY) onEvent();
  };
  window.addEventListener(CHANGE_EVENT, onEvent);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onEvent);
    window.removeEventListener("storage", onStorage);
  };
}

export function switchDemoPlanLayout(planMode) {
  const next = initialStateForPlan(planMode);
  saveFeeDemoState(next);
  return next;
}

export function computeFeeTotals(state, todayIso = "2027-01-02") {
  const totalFees = state.installments.reduce((s, i) => s + Number(i.amount || 0), 0);
  const paidFees = state.installments.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const balanceFees = Math.max(0, totalFees - paidFees);
  const unpaidInstallments = state.installments.filter((i) => i.status !== "PAID");

  // Late Fee rule applies once if active, unpaid balance exists, and any unpaid due date >= applicableFrom
  const hasOverdueUnpaid = unpaidInstallments.some(
    (i) => i.dueDate <= todayIso && i.dueDate >= ADMIN_LATE_FEE_RULE.applicableFrom
  );
  const lateFeeApplies =
    ADMIN_LATE_FEE_RULE.isActive &&
    !state.lateFeePaid &&
    balanceFees > 0 &&
    hasOverdueUnpaid;
  const lateFeeAmount = lateFeeApplies ? ADMIN_LATE_FEE_RULE.amount : 0;

  return {
    totalFees,
    paidFees,
    balanceFees,
    unpaidInstallments,
    oldestUnpaid: unpaidInstallments[0] || null,
    lateFeeApplies,
    lateFeeAmount,
    overallStatus: balanceFees === 0 ? "PAID" : paidFees > 0 ? "PARTIALLY_PAID" : "UNPAID",
  };
}

export function recordDemoFeePayment({ count = 1, requestKey, paymentDate = "2027-01-02" }) {
  const current = loadFeeDemoState();
  if (!requestKey || current.processedKeys?.includes(requestKey)) {
    return { duplicate: true, state: current, receipt: null };
  }
  const totals = computeFeeTotals(current, paymentDate);
  if (totals.balanceFees <= 0 || totals.unpaidInstallments.length === 0) {
    return { empty: true, state: current, receipt: null };
  }

  const isFull = current.paymentType === "Full Payment";
  const toPay = isFull
    ? totals.unpaidInstallments
    : totals.unpaidInstallments.slice(0, Math.max(1, Number(count) || 1));

  const feeAmount = toPay.reduce((s, i) => s + (Number(i.amount) - Number(i.paidAmount || 0)), 0);
  const lateFeeAmount = totals.lateFeeApplies ? totals.lateFeeAmount : 0;
  const totalAmount = feeAmount + lateFeeAmount;

  const nextSeq = current.receipts.length + 1;
  const receiptNumber = `RCP-2026-${String(nextSeq).padStart(4, "0")}`;
  const paidIds = new Set(toPay.map((i) => i.id));
  const installmentLabel = isFull
    ? "Full Annual Fee"
    : toPay.length === 1
    ? toPay[0].label
    : `${toPay[0].label} – ${toPay[toPay.length - 1].label}`;

  const nextInstallments = current.installments.map((inst) =>
    paidIds.has(inst.id)
      ? { ...inst, paidAmount: inst.amount, status: "PAID", paidDate: paymentDate, receiptNumber }
      : inst
  );

  const receipt = {
    id: `rcp-${Date.now()}`,
    receiptNumber,
    receiptDate: paymentDate,
    academicYear: "2026–27",
    installmentLabel,
    feeAmount,
    lateFeeAmount,
    amount: totalAmount,
    paymentMode: "UPI",
    paymentModeLabel: "Demo UPI / QR",
    status: "SUCCESS",
    statusLabel: "Success",
    transactionRef: `DEMO-TXN-${paymentDate.replace(/-/g, "")}-${String(nextSeq).padStart(3, "0")}`,
    requestKey,
  };

  const nextState = {
    ...current,
    installments: nextInstallments,
    receipts: [receipt, ...current.receipts],
    lateFeePaid: current.lateFeePaid || lateFeeAmount > 0,
    processedKeys: [...(current.processedKeys || []), requestKey],
  };
  saveFeeDemoState(nextState);
  return { duplicate: false, state: nextState, receipt };
}

function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

/** Ensures ₹ symbol renders cleanly in PDF / Print preview using Unicode-safe fonts & UTF-8 meta. */
export function openFeeReceiptPrint(student, receipt) {
  const html = `<!doctype html><html><head><meta charset="utf-8"/>
  <title>Fee Receipt - ${esc(receipt.receiptNumber)}</title>
  <style>
    @page{size:A4 portrait;margin:14mm}
    body{font-family:"Segoe UI","Noto Sans","DejaVu Sans",Arial,sans-serif;color:#1e293b;margin:0;font-size:12.5px}
    .demo{background:#fef3c7;color:#92400e;border:1px solid #fcd34d;text-align:center;padding:7px;font-weight:700;font-size:11.5px;margin-bottom:14px}
    .sheet{border:2px solid #17365d;border-radius:8px;padding:22px}
    .hdr{text-align:center;border-bottom:2px solid #17365d;padding-bottom:12px;margin-bottom:16px}
    .hdr h1{margin:0;color:#17365d;font-size:21px}.hdr p{margin:3px 0 0;color:#475569}
    .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px 16px;margin-bottom:16px}
    .cell{background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:7px 10px}
    .cell span{display:block;font-size:10px;color:#64748b;text-transform:uppercase}
    .cell strong{font-size:13px;color:#17365d}
    table{width:100%;border-collapse:collapse;margin-top:8px}
    th,td{border:1px solid #cbd5e1;padding:9px 10px;text-align:left}
    th{background:#eff6ff;color:#17365d;font-size:11px;text-transform:uppercase}
    tfoot td{background:#f1f5f9;font-weight:800;font-size:13.5px;color:#17365d}
    .footer{display:flex;justify-content:space-between;margin-top:42px;font-weight:700;color:#17365d;font-size:11.5px}
    .sig{width:170px;text-align:center;border-top:1px solid #17365d;padding-top:5px}
  </style></head><body>
    <div class="demo">DEMO RECEIPT – NOT A REAL BANK TRANSACTION</div>
    <div class="sheet">
      <div class="hdr">
        <h1>${esc(student.schoolName)}</h1>
        <p>${esc(student.branchName)} · Academic Year ${esc(receipt.academicYear)}</p>
        <h3 style="margin:8px 0 0;color:#1d4ed8">OFFICIAL FEE RECEIPT (DEMO)</h3>
      </div>
      <div class="grid">
        <div class="cell"><span>Receipt No</span><strong>${esc(receipt.receiptNumber)}</strong></div>
        <div class="cell"><span>Payment Date</span><strong>${esc(formatFeeDate(receipt.receiptDate))}</strong></div>
        <div class="cell"><span>Student Name</span><strong>${esc(student.studentName)}</strong></div>
        <div class="cell"><span>Username / Admission No</span><strong>${esc(student.username)} / ${esc(student.admissionNo)}</strong></div>
        <div class="cell"><span>Class & Section</span><strong>Class ${esc(student.className)}-${esc(student.section)}</strong></div>
        <div class="cell"><span>Payment Mode</span><strong>${esc(receipt.paymentModeLabel)}</strong></div>
        <div class="cell"><span>Transaction Ref</span><strong>${esc(receipt.transactionRef)}</strong></div>
        <div class="cell"><span>Status</span><strong>${esc(receipt.statusLabel)}</strong></div>
      </div>
      <table>
        <thead><tr><th>Particulars</th><th style="text-align:right">Amount (&#8377;)</th></tr></thead>
        <tbody>
          <tr><td>School Fee — ${esc(receipt.installmentLabel)}</td><td style="text-align:right">&#8377;${esc(Number(receipt.feeAmount).toLocaleString("en-IN"))}</td></tr>
          ${receipt.lateFeeAmount > 0 ? `<tr><td>Late Fees (One-time Rule)</td><td style="text-align:right">&#8377;${esc(Number(receipt.lateFeeAmount).toLocaleString("en-IN"))}</td></tr>` : ""}
        </tbody>
        <tfoot><tr><td>Total Amount Paid</td><td style="text-align:right">&#8377;${esc(Number(receipt.amount).toLocaleString("en-IN"))}</td></tr></tfoot>
      </table>
      <div class="footer"><div class="sig">Parent / Student</div><div class="sig">Authorised Signatory</div></div>
    </div>
    <script>window.onload=function(){window.print();};</script>
  </body></html>`;

  const win = window.open("", "_blank", "width=880,height=760");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

export function openFeeListPrint(student, receipts, filtersSummary = "All records") {
  const rowsHtml = receipts
    .map(
      (r) => `<tr>
        <td>${esc(r.receiptNumber)}</td>
        <td>${esc(formatFeeDate(r.receiptDate))}</td>
        <td>${esc(r.academicYear)}</td>
        <td>${esc(r.installmentLabel)}</td>
        <td style="text-align:right">&#8377;${esc(Number(r.amount).toLocaleString("en-IN"))}</td>
        <td>${esc(r.paymentModeLabel)}</td>
        <td>${esc(r.statusLabel)}</td>
      </tr>`
    )
    .join("");
  const total = receipts.reduce((s, r) => s + Number(r.amount || 0), 0);

  const html = `<!doctype html><html><head><meta charset="utf-8"/>
  <title>Payment History & Receipts (DEMO)</title>
  <style>
    @page{size:A4 landscape;margin:12mm}
    body{font-family:"Segoe UI","Noto Sans","DejaVu Sans",Arial,sans-serif;color:#1e293b;margin:0;font-size:12px}
    .demo{background:#fef3c7;color:#92400e;border:1px solid #fcd34d;text-align:center;padding:6px;font-weight:700;font-size:11px;margin-bottom:10px}
    h1{margin:0;color:#17365d;font-size:19px}p{margin:3px 0 12px;color:#475569}
    table{width:100%;border-collapse:collapse}
    th,td{border:1px solid #cbd5e1;padding:7px 8px;text-align:left}
    th{background:#eff6ff;color:#17365d;font-size:10.5px;text-transform:uppercase}
    tfoot td{background:#f1f5f9;font-weight:800}
  </style></head><body>
    <div class="demo">DEMO PAYMENT HISTORY – NOT REAL BANK TRANSACTIONS</div>
    <h1>${esc(student.schoolName)} — Payment History &amp; Receipts</h1>
    <p>${esc(student.studentName)} (${esc(student.admissionNo)}) · Class ${esc(student.className)}-${esc(student.section)} · Filters: ${esc(filtersSummary)}</p>
    <table>
      <thead><tr><th>Receipt No</th><th>Date</th><th>Academic Year</th><th>Installment</th><th style="text-align:right">Amount (&#8377;)</th><th>Payment Mode</th><th>Status</th></tr></thead>
      <tbody>${rowsHtml || '<tr><td colspan="7" style="text-align:center">No data found</td></tr>'}</tbody>
      <tfoot><tr><td colspan="4">Total (${receipts.length} receipt${receipts.length === 1 ? "" : "s"})</td><td style="text-align:right">&#8377;${esc(total.toLocaleString("en-IN"))}</td><td colspan="2"></td></tr></tfoot>
    </table>
    <script>window.onload=function(){window.print();};</script>
  </body></html>`;

  const win = window.open("", "_blank", "width=980,height=720");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
