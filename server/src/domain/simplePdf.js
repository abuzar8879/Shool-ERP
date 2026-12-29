function pdfEscape(value) {
  return String(value ?? "").replace(/[^\x20-\x7E]/g, " ").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapLine(value, width = 92) {
  const text = String(value ?? "");
  if (text.length <= width) return [text];
  const rows = [];
  let rest = text;
  while (rest.length > width) {
    let cut = rest.lastIndexOf(" ", width);
    if (cut < 20) cut = width;
    rows.push(rest.slice(0, cut));
    rest = rest.slice(cut).trimStart();
  }
  if (rest) rows.push(rest);
  return rows;
}

export function buildTextPdf(lines) {
  const wrapped = lines.flatMap((line) => wrapLine(line)).slice(0, 48);
  const commands = ["BT", "/F1 11 Tf", "48 790 Td", "16 TL"];
  wrapped.forEach((line, index) => {
    const text = `(${pdfEscape(line)}) Tj`;
    commands.push(index === 0 ? text : `T* ${text}`);
  });
  commands.push("ET");
  const stream = commands.join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${Buffer.byteLength(stream, "latin1")} >> stream\n${stream}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ];
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(body, "latin1"));
    body += `${object}\n`;
  }
  const xref = Buffer.byteLength(body, "latin1");
  body += `xref\n0 ${objects.length + 1}\n`;
  body += "0000000000 65535 f \n";
  for (let index = 1; index < offsets.length; index += 1) body += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body, "latin1");
}

export function buildFeeReceiptPdf(receipt) {
  const esc = (value) => pdfEscape(value);
  const commands = [];
  const text = (value, x, y, size = 10, bold = false, color = [0.11, 0.18, 0.29]) => {
    commands.push(`${color[0]} ${color[1]} ${color[2]} rg`);
    commands.push(`BT /F${bold ? 2 : 1} ${size} Tf ${x} ${y} Td (${esc(value)}) Tj ET`);
  };
  const line = (x1, y1, x2, y2, color = [0.82, 0.86, 0.91], width = 0.8) => {
    commands.push(`${color[0]} ${color[1]} ${color[2]} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };
  const box = (x, y, width, height, fill = [0.95, 0.97, 0.99]) => {
    commands.push(`${fill[0]} ${fill[1]} ${fill[2]} rg ${x} ${y} ${width} ${height} re f`);
  };
  const rightText = (value, right, y, size = 10, bold = false, color) => {
    const string = String(value ?? "");
    text(string, right - Math.min(500, string.length * size * 0.52), y, size, bold, color);
  };
  box(0, 758, 595, 84, [0.93, 0.96, 0.99]);
  text(receipt.school?.name || "School", 42, 808, 20, true, [0.08, 0.22, 0.4]);
  text(receipt.school?.address || "School address not configured", 42, 790, 9, false, [0.3, 0.37, 0.46]);
  text(receipt.school?.contact || "School contact details not configured", 42, 776, 9, false, [0.3, 0.37, 0.46]);
  rightText("FEE RECEIPT", 553, 810, 15, true, [0.08, 0.22, 0.4]);
  rightText(receipt.statusLabel || receipt.status, 553, 789, 10, true, receipt.status === "SUCCESS" ? [0.08, 0.42, 0.26] : [0.62, 0.35, 0.05]);
  if (receipt.isDemo) {
    box(42, 734, 511, 25, [1, 0.95, 0.88]);
    text("DEMO PAYMENT - NOT A REAL BANK TRANSACTION", 54, 743, 10, true, [0.64, 0.23, 0.05]);
  }
  if (receipt.status !== "SUCCESS") text("Not proof of cleared funds", 42, receipt.isDemo ? 718 : 738, 9, true, [0.64, 0.35, 0.05]);
  const top = receipt.isDemo ? 710 : 730;
  const info = [
    ["Receipt Number", receipt.receiptNumber], ["Payment Date", receipt.receiptDate || "—"],
    ["Student Name", receipt.studentName], ["Admission Number", receipt.admissionNo],
    ["Academic Year", receipt.academicYear], ["Class", receipt.className],
    ["Payment Mode", receipt.paymentModeLabel], [receipt.referenceLabel || "Reference", receipt.referenceValue || "—"],
  ];
  info.forEach(([label, value], index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = col ? 315 : 42;
    const y = top - row * 42;
    text(label, x, y, 8, false, [0.39, 0.45, 0.54]);
    text(String(value || "—").slice(0, 43), x, y - 14, 10, true);
  });
  const tableTop = top - 4 * 42 - 10;
  box(42, tableTop - 22, 511, 24, [0.91, 0.94, 0.97]);
  text("Fee Head", 54, tableTop - 14, 9, true, [0.08, 0.22, 0.4]);
  rightText("Amount", 540, tableTop - 14, 9, true, [0.08, 0.22, 0.4]);
  let y = tableTop - 42;
  for (const detail of (receipt.details || []).slice(0, 12)) {
    text(String(detail.feeHeadName || "Fee Head").slice(0, 54), 54, y, 10);
    rightText(`INR ${Number(detail.amount || 0).toFixed(2)}`, 540, y, 10);
    line(42, y - 9, 553, y - 9);
    y -= 25;
  }
  box(42, y - 40, 511, 40, [0.95, 0.97, 0.99]);
  text("TOTAL AMOUNT PAID", 54, y - 24, 10, true, [0.08, 0.22, 0.4]);
  rightText(`INR ${Number(receipt.amount || 0).toFixed(2)}`, 540, y - 24, 14, true, [0.08, 0.22, 0.4]);
  y -= 64;
  text("Amount in words", 42, y, 8, false, [0.39, 0.45, 0.54]);
  text(String(receipt.amountInWords || "").slice(0, 85), 42, y - 14, 9, true);
  y -= 38;
  text("Remarks", 42, y, 8, false, [0.39, 0.45, 0.54]);
  text(String(receipt.remarks || "—").slice(0, 100), 42, y - 14, 9);
  line(42, 70, 553, 70);
  text(`Saved ${new Date(receipt.createdAt).toLocaleString("en-IN")}`, 42, 54, 8, false, [0.39, 0.45, 0.54]);
  rightText(receipt.status === "SUCCESS" ? "Payment recorded" : "Status subject to clearance", 553, 54, 8, false, [0.39, 0.45, 0.54]);
  const stream = commands.join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj",
    `4 0 obj << /Length ${Buffer.byteLength(stream, "latin1")} >> stream\n${stream}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    "6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj",
  ];
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) { offsets.push(Buffer.byteLength(body, "latin1")); body += `${object}\n`; }
  const xref = Buffer.byteLength(body, "latin1");
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index < offsets.length; index += 1) body += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body, "latin1");
}
