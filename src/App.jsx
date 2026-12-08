import React, { useState, useMemo } from "react";
import { Download, Printer, FileDown } from "lucide-react";
import { DANANTARA_LOGO, PEGADAIAN_LOGO } from "./logos";

const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function escapeHtml(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

function formatRupiah(n) {
  if (n === null || n === undefined || isNaN(n)) return "-";
  return "Rp " + Math.round(n || 0).toLocaleString("id-ID");
}

function parseRupiahInput(val) {
  const digits = String(val ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/^0+(?=\d)/, "");
}

function formatRupiahInput(val) {
  const digits = parseRupiahInput(val);
  if (!digits) return "";
  return "Rp " + Number(digits).toLocaleString("id-ID");
}

const SIMULASI_TENORS = [12, 18, 24, 36];
const SIMULASI_TLO_RATE = { 12: 0.018, 18: 0.0261, 24: 0.0342, 36: 0.0486 };
const SIMULASI_IJK_RATE_EKSTERNAL = { 12: 0.00766, 18: 0.00926, 24: 0.01301, 36: 0.0183 };
const SIMULASI_ADMINISTRASI = 100000;
const SIMULASI_SEWA_MODAL_EKSTERNAL = 0.0117;
const SIMULASI_DISKON_UJRAH_RATE = 0.0056;
const SIMULASI_NOTARIS_FIDUSIA_TABLE = [
  { min: 1000, jenis: "Warmeking", biaya: 65000 },
  { min: 50000001, jenis: "Fidusia", biaya: 450000 },
  { min: 75000001, jenis: "Fidusia", biaya: 525000 },
  { min: 100000001, jenis: "Fidusia", biaya: 800000 },
  { min: 150000001, jenis: "Fidusia", biaya: 1025000 },
  { min: 200000001, jenis: "Fidusia", biaya: 1225000 },
];

function lookupNotarisFidusia(uangPinjaman) {
  let result = null;
  for (const row of SIMULASI_NOTARIS_FIDUSIA_TABLE) {
    if (row.min <= uangPinjaman) result = row;
    else break;
  }
  return result || { jenis: "-", biaya: 0 };
}

const SIMULASI_TABLE_ROWS = [
  { key: "tlo", label: "TLO (Harga OTR)" },
  { key: "ijk", label: "IJK (Uang Pinjaman)" },
  { key: "administrasi", label: "Administrasi" },
  { key: "notaris", label: "Notaris/Fidusia" },
  { key: "totalDpAdmin", label: "Total DP dan Admin", total: true },
  { key: "angsuran", label: "Angsuran / Bulan", highlight: true },
];

function computeSimulasiEksternal(hargaOtr, uangPinjamanInput) {
  const otr = Number(hargaOtr) || 0;
  const uangPinjaman = Number(uangPinjamanInput) || 0;

  const dpKendaraan = otr - uangPinjaman;
  const rasio = otr ? Math.round((uangPinjaman / otr) * 100 * 100) / 100 : 0;
  const diskonUjrah = rasio === 90 ? 0 : SIMULASI_DISKON_UJRAH_RATE;
  const notarisInfo = lookupNotarisFidusia(uangPinjaman);

  const perTenor = SIMULASI_TENORS.map((tenor) => {
    const tlo = otr * SIMULASI_TLO_RATE[tenor];
    const ijk = uangPinjaman * SIMULASI_IJK_RATE_EKSTERNAL[tenor];
    const totalDpAdmin = dpKendaraan + tlo + ijk + SIMULASI_ADMINISTRASI + notarisInfo.biaya;
    const angsuranRaw =
      (tenor ? uangPinjaman / tenor : 0) + otr * SIMULASI_SEWA_MODAL_EKSTERNAL * (1 - diskonUjrah);
    const angsuran = Math.ceil(angsuranRaw / 1000) * 1000;
    return {
      tenor,
      tlo,
      ijk,
      administrasi: SIMULASI_ADMINISTRASI,
      notaris: notarisInfo.biaya,
      totalDpAdmin,
      angsuran,
    };
  });

  return { uangPinjaman, dpKendaraan, rasio, diskonUjrah, notarisInfo, perTenor };
}

function suggestedUP90(hargaOtr) {
  const otr = Number(hargaOtr) || 0;
  const alt90 = otr - otr * 0.1;
  return Math.floor(alt90 / 100000) * 100000;
}

function downloadCanvasAsPdf(canvas, filename) {
  const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
  const base64 = dataUrl.split(",")[1];
  const binStr = atob(base64);
  const imgBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    imgBytes[i] = binStr.charCodeAt(i);
  }

  const imgW = canvas.width;
  const imgH = canvas.height;
  const pdfW = 595.28; // Lebar standar A4 (pt)
  const pdfH = Number(((pdfW * imgH) / imgW).toFixed(2));

  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let currentOffset = 0;

  const pushStr = (str) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    currentOffset += bytes.length;
  };
  const pushBytes = (bytes) => {
    chunks.push(bytes);
    currentOffset += bytes.length;
  };
  const startObj = (id) => {
    offsets[id] = currentOffset;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => {
    pushStr("endobj\n");
  };

  pushStr("%PDF-1.4\n");

  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\n");
  endObj();

  startObj(2);
  pushStr("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\n");
  endObj();

  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfW} ${pdfH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\n`
  );
  endObj();

  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
  );
  pushBytes(imgBytes);
  pushStr("\nendstream\n");
  endObj();

  const contentStr = `q\n${pdfW} 0 0 ${pdfH} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStr);
  startObj(5);
  pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr("\nendstream\n");
  endObj();

  const xrefOffset = currentOffset;
  pushStr("xref\n0 6\n0000000000 65535 f \n");
  for (let i = 1; i <= 5; i++) {
    const off = String(offsets[i]).padStart(10, "0");
    pushStr(`${off} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const blob = new Blob(chunks, { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const simLabelStyle = {
  display: "block",
  fontFamily: "'Helvetica Neue', Arial, sans-serif",
  fontSize: 12.5,
  color: "#3F5A54",
  marginBottom: 6,
};

const simFieldStyle = {
  width: "100%",
  padding: "10px 12px",
  border: "1px solid #DCD4C0",
  borderRadius: 6,
  background: "#F1E4BD",
  fontFamily: "'Helvetica Neue', Arial, sans-serif",
  fontSize: 15,
  color: "#16302C",
  boxSizing: "border-box",
};

const simMetricCardStyle = {
  background: "#F6F3EA",
  border: "1px solid #DCD4C0",
  borderRadius: 8,
  padding: "12px 14px",
};

const simMetricKStyle = {
  fontFamily: "'Helvetica Neue', Arial, sans-serif",
  fontSize: 10.5,
  textTransform: "uppercase",
  letterSpacing: 0.5,
  color: "#3F5A54",
};

const simMetricVStyle = {
  fontSize: 16.5,
  fontWeight: 700,
  color: "#123530",
  marginTop: 3,
};

function simThStyle(align) {
  return {
    textAlign: align,
    padding: "10px 10px",
    color: "#3F5A54",
    fontWeight: 600,
    fontSize: 11.5,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    borderBottom: "2px solid #123530",
  };
}

const simTotalRowStyle = {
  fontWeight: 700,
  color: "#123530",
  borderTop: "1px solid #3F5A54",
};

const simAngsuranRowStyle = {
  fontWeight: 700,
  color: "#2F6F4F",
  background: "#EEF6F0",
};

const APP_CSS = `
  * { box-sizing: border-box; }
  html, body, #root { margin: 0; min-height: 100%; width: 100%; }
  body { overflow-x: hidden; background: #F8F9FA; }
  .amanah-app { min-height: 100vh; min-height: 100dvh; }
  .amanah-app button, .amanah-app input { -webkit-tap-highlight-color: transparent; }
  .amanah-header-logos { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  .amanah-content { max-width: 980px; margin: 0 auto; padding: 28px 24px 60px; }
  .simulator-panel { width: 100%; }
  .simulator-header { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; }
  .simulator-data-card, .simulator-result-card { overflow: hidden; }
  .simulator-metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 18px; }
  .simulator-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .simulator-table-wrap table { min-width: 580px; }

  @media (max-width: 768px) {
    .amanah-header {
      padding: 10px 14px 12px !important;
      position: sticky; top: 0; z-index: 50;
      box-shadow: 0 2px 12px rgba(0,0,0,.12);
    }
    .amanah-header-logos { margin-bottom: 8px !important; }
    .amanah-header-logos img:first-child { height: 22px !important; max-width: 45%; }
    .amanah-header-logos img:last-child { height: 27px !important; max-width: 45%; }
    .amanah-header-title { font-size: 15px !important; line-height: 1.25; }
    .amanah-header-subtitle { font-size: 10.5px !important; margin-top: 3px; }
    .amanah-content { max-width: none !important; width: 100%; padding: 16px 12px 32px !important; }

    .simulator-panel { font-family: "Helvetica Neue", Arial, sans-serif !important; }
    .simulator-header {
      display: flex !important; flex-direction: column; align-items: stretch !important;
      border-bottom-width: 1px !important; padding-bottom: 12px !important; margin-bottom: 14px !important;
    }
    .simulator-data-card, .simulator-result-card {
      padding: 15px !important; border-radius: 14px !important; margin-bottom: 12px !important;
    }
    .simulator-input-grid { grid-template-columns: 1fr !important; gap: 12px !important; }
    .simulator-input-grid > div { grid-column: auto !important; }
    .simulator-data-card input { font-size: 16px !important; min-height: 46px; }
    .simulator-metrics { grid-template-columns: 1fr 1fr !important; gap: 8px !important; margin-top: 12px !important; }
    .simulator-metrics > div { min-width: 0; padding: 12px !important; }
    .simulator-metrics > div > div:last-child { font-size: 14px !important; word-break: break-word; }
    .simulator-table-wrap table { min-width: 540px; font-size: 12px !important; }
    .simulator-actions { flex-direction: column !important; }
    .simulator-actions button { width: 100%; justify-content: center; min-height: 46px; border-radius: 9px !important; }
  }

  @media (max-width: 390px) {
    .amanah-content { padding-left: 10px !important; padding-right: 10px !important; }
    .simulator-data-card, .simulator-result-card { padding: 12px !important; }
    .simulator-metrics { grid-template-columns: 1fr !important; }
  }
`;

export default function App() {
  const [namaMotor, setNamaMotor] = useState("");
  const [hargaOtr, setHargaOtr] = useState("");
  const [uangPinjamanInput, setUangPinjamanInput] = useState("");

  const otrNum = Number(hargaOtr) || 0;
  const suggestedUP = suggestedUP90(otrNum);
  const result = useMemo(
    () => computeSimulasiEksternal(otrNum, uangPinjamanInput),
    [otrNum, uangPinjamanInput]
  );

  const handleReset = () => {
    setNamaMotor("");
    setHargaOtr("");
    setUangPinjamanInput("");
  };

  const handleDownloadPng = async () => {
    const [logoDanantara, logoPegadaian] = await Promise.all([
      loadImage(DANANTARA_LOGO),
      loadImage(PEGADAIAN_LOGO),
    ]);

    const width = 520;
    const padding = 24;
    const rowH = 26;
    const headerH = 126;
    const canvasHeight = headerH + 28 + result.perTenor.length * rowH + 52;
    const canvasWidth = width + padding * 2;

    const canvas = document.createElement("canvas");
    const scale = 2;
    canvas.width = canvasWidth * scale;
    canvas.height = canvasHeight * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    if (logoDanantara) {
      const dH = 26;
      const dRatio =
        logoDanantara.naturalWidth && logoDanantara.naturalHeight
          ? logoDanantara.naturalWidth / logoDanantara.naturalHeight
          : 3.78;
      ctx.drawImage(logoDanantara, padding, 18, dH * dRatio, dH);
    }

    if (logoPegadaian) {
      const pH = 34;
      const pRatio =
        logoPegadaian.naturalWidth && logoPegadaian.naturalHeight
          ? logoPegadaian.naturalWidth / logoPegadaian.naturalHeight
          : 1.88;
      const pW = pH * pRatio;
      ctx.drawImage(logoPegadaian, padding + width - pW, 14, pW, pH);
    }

    ctx.textAlign = "center";
    const centerX = padding + width / 2;
    ctx.fillStyle = "#0A5C36";
    ctx.font = "bold 15px Arial, sans-serif";
    ctx.fillText("PEGADAIAN SYARIAH DAAN MOGOT", centerX, 28);
    ctx.fillStyle = "#5F5E5A";
    ctx.font = "11.5px Arial, sans-serif";
    ctx.fillText("Ringkasan Simulasi Pembiayaan Amanah", centerX, 44);

    ctx.strokeStyle = "#0A5C36";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding, 56);
    ctx.lineTo(padding + width, 56);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#2C2C2A";
    ctx.font = "11.5px Arial, sans-serif";
    ctx.fillText(`Nama Motor: ${namaMotor || "-"}`, padding, 76);
    ctx.fillText(
      `Harga OTR: ${formatRupiah(otrNum)}   •   Uang Pinjaman: ${formatRupiah(result.uangPinjaman)}`,
      padding,
      94
    );
    ctx.fillText(
      `Tanggal Simulasi Cetak: ${new Date().toLocaleString("id-ID", {
        dateStyle: "long",
        timeStyle: "short",
      })}`,
      padding,
      112
    );

    let y = headerH;
    ctx.fillStyle = "#F8F9FA";
    ctx.fillRect(padding, y, width, 28);
    ctx.fillStyle = "#3d3d3a";
    ctx.font = "bold 11px Arial, sans-serif";
    const cols = ["Tenor", "Total DP & Admin", "Angsuran/Bulan"];
    const colW = width / 3;
    cols.forEach((c, i) => ctx.fillText(c, padding + i * colW + 8, y + 18));
    y += 28;

    ctx.font = "11px Arial, sans-serif";
    result.perTenor.forEach((r, i) => {
      if (i % 2 === 1) {
        ctx.fillStyle = "#FAFAF8";
        ctx.fillRect(padding, y, width, rowH);
      }
      ctx.fillStyle = "#2C2C2A";
      ctx.fillText(`${r.tenor} bulan`, padding + 8, y + 17);
      ctx.fillText(formatRupiah(r.totalDpAdmin), padding + colW + 8, y + 17);
      ctx.fillStyle = "#0A5C36";
      ctx.font = "bold 11px Arial, sans-serif";
      ctx.fillText(formatRupiah(r.angsuran), padding + colW * 2 + 8, y + 17);
      ctx.font = "11px Arial, sans-serif";
      y += rowH;
    });

    ctx.strokeStyle = "#E5E3DA";
    ctx.strokeRect(padding, headerH, width, 28 + result.perTenor.length * rowH);
    ctx.fillStyle = "#888780";
    ctx.font = "9.5px Arial, sans-serif";
    ctx.fillText(
      "Catatan: simulasi bersifat sementara, dapat berubah mengikuti ketentuan tarif/approval yang berlaku di Pegadaian Syariah.",
      padding,
      y + 20
    );

    const link = document.createElement("a");
    link.download = `simulasi-amanah-eksternal-${
      namaMotor ? namaMotor.replace(/\s+/g, "-").toLowerCase() : "produk"
    }.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleDownloadPdf = () => {
    const rowsHtml = result.perTenor
      .map(
        (r) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #F1EFE8;">${r.tenor} bulan</td>
        <td style="padding:8px 10px;border-bottom:1px solid #F1EFE8;">${formatRupiah(r.totalDpAdmin)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #F1EFE8;font-weight:700;color:#0A5C36;">${formatRupiah(
          r.angsuran
        )}</td>
      </tr>`
      )
      .join("");

    const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8" /><title>Simulasi Amanah Eksternal - Pegadaian Syariah Daan Mogot</title>
<style>
  @page { margin: 20mm 16mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #2C2C2A; margin: 0; padding: 24px; }
  h1 { color: #0A5C36; font-size: 18px; margin: 0; }
  .sub { color: #5F5E5A; font-size: 12px; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
  th { text-align: left; padding: 8px 10px; background: #F8F9FA; color: #5F5E5A; border-bottom: 1px solid #E5E3DA; }
  .note { margin-top: 16px; font-size: 11px; color: #888780; }
</style></head>
<body>
  <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0A5C36; padding-bottom: 12px; margin-bottom: 14px;">
    <div style="width: 120px; display: flex; justify-content: flex-start; align-items: center;">
      <img src="${DANANTARA_LOGO}" alt="Logo Danantara Indonesia" style="height: 30px; width: auto; object-fit: contain;" />
    </div>
    <div style="flex: 1; text-align: center; padding: 0 10px;">
      <h1 style="color: #0A5C36; font-size: 18px; margin: 0; font-weight: 700; letter-spacing: 0.3px;">PEGADAIAN SYARIAH DAAN MOGOT</h1>
      <div class="sub" style="margin-top: 3px; font-weight: 500;">Ringkasan Simulasi Pembiayaan Amanah (Nasabah Eksternal)</div>
    </div>
    <div style="width: 120px; display: flex; justify-content: flex-end; align-items: center;">
      <img src="${PEGADAIAN_LOGO}" alt="Logo Pegadaian Syariah" style="height: 38px; width: auto; object-fit: contain;" />
    </div>
  </div>
  <div class="sub">Nama Motor: ${escapeHtml(namaMotor || "-")}</div>
  <div class="sub">Harga Motor / OTR: ${formatRupiah(otrNum)}</div>
  <div class="sub">Uang Pinjaman: ${formatRupiah(result.uangPinjaman)}</div>
  <div class="sub">Tanggal Simulasi Cetak: ${new Date().toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  })}</div>
  <table>
    <tr><th>Tenor</th><th>Total DP &amp; Admin</th><th>Angsuran / Bulan</th></tr>
    ${rowsHtml}
  </table>
  <div class="note">Catatan: rincian ini bersifat simulasi dan dapat berubah mengikuti ketentuan tarif/approval yang berlaku di Pegadaian Syariah.</div>
</body></html>`;

    const win = window.open("", "_blank");
    if (!win) {
      alert("Popup diblokir browser. Izinkan popup untuk situs ini agar bisa mengunduh.");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => {
      win.focus();
      win.print();
    };
    setTimeout(() => {
      win.focus();
      win.print();
    }, 400);
  };

  const handleDownloadInternalPdf = async () => {
    const [logoDanantara, logoPegadaian] = await Promise.all([
      loadImage(DANANTARA_LOGO),
      loadImage(PEGADAIAN_LOGO),
    ]);

    const tenorCount = result.perTenor.length;
    const labelW = 240;
    const colW = 115;
    const padding = 28;
    const rowH = 28;
    const width = Math.max(labelW + colW * tenorCount, 680);
    const canvasWidth = width + padding * 2;

    const paramPairs = [
      ["Kategori Nasabah", "Nasabah Eksternal"],
      ["Nama Kendaraan / Motor", namaMotor || "-"],
      ["Harga Motor / OTR", formatRupiah(otrNum)],
      ["Uang Pinjaman (UP)", formatRupiah(result.uangPinjaman)],
      ["DP Kendaraan", formatRupiah(result.dpKendaraan)],
      ["Rasio UP / OTR", `${result.rasio.toFixed(2)}%`],
      ["Tarif Sewa Modal", `${(SIMULASI_SEWA_MODAL_EKSTERNAL * 100).toFixed(3)}% / Bulan`],
      ["Diskon Ujrah", `${(result.diskonUjrah * 100).toFixed(2)}%`],
      [`Biaya ${result.notarisInfo.jenis}`, formatRupiah(result.notarisInfo.biaya)],
      [
        "Tanggal Simulasi Cetak",
        new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }),
      ],
    ];
    const paramRowCount = Math.ceil(paramPairs.length / 2);
    const paramBoxH = paramRowCount * 22 + 16;

    const canvasHeight =
      70 + 26 + paramBoxH + 30 + 28 + SIMULASI_TABLE_ROWS.length * rowH + 56;
    const canvas = document.createElement("canvas");
    const scale = 2.5;
    canvas.width = canvasWidth * scale;
    canvas.height = canvasHeight * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    if (logoDanantara) {
      const dH = 26;
      const dRatio =
        logoDanantara.naturalWidth && logoDanantara.naturalHeight
          ? logoDanantara.naturalWidth / logoDanantara.naturalHeight
          : 3.78;
      ctx.drawImage(logoDanantara, padding, 18, dH * dRatio, dH);
    }
    if (logoPegadaian) {
      const pH = 34;
      const pRatio =
        logoPegadaian.naturalWidth && logoPegadaian.naturalHeight
          ? logoPegadaian.naturalWidth / logoPegadaian.naturalHeight
          : 1.88;
      const pW = pH * pRatio;
      ctx.drawImage(logoPegadaian, padding + width - pW, 14, pW, pH);
    }

    ctx.textAlign = "center";
    const centerX = padding + width / 2;
    ctx.fillStyle = "#0A5C36";
    ctx.font = "bold 15px Arial, sans-serif";
    ctx.fillText("PEGADAIAN SYARIAH DAAN MOGOT", centerX, 28);
    ctx.fillStyle = "#2C2C2A";
    ctx.font = "bold 11.5px Arial, sans-serif";
    ctx.fillText("DOKUMEN INTERNAL — DATA LENGKAP SIMULASI PEMBIAYAAN AMANAH", centerX, 45);

    ctx.strokeStyle = "#0A5C36";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding, 58);
    ctx.lineTo(padding + width, 58);
    ctx.stroke();

    let y = 76;
    ctx.textAlign = "left";
    ctx.fillStyle = "#B5872B";
    ctx.font = "bold 11px Arial, sans-serif";
    ctx.fillText("1. DATA KENDARAAN & PARAMETER PERHITUNGAN", padding, y);
    y += 8;

    ctx.fillStyle = "#F8F9FA";
    ctx.fillRect(padding, y, width, paramBoxH);
    ctx.strokeStyle = "#E5E3DA";
    ctx.lineWidth = 1;
    ctx.strokeRect(padding, y, width, paramBoxH);

    const halfW = width / 2;
    for (let i = 0; i < paramPairs.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const px = padding + 12 + col * halfW;
      const py = y + 20 + row * 22;
      ctx.fillStyle = "#5F5E5A";
      ctx.font = "11px Arial, sans-serif";
      ctx.fillText(`${paramPairs[i][0]}:`, px, py);
      ctx.fillStyle = "#16302C";
      ctx.font = "bold 11px Arial, sans-serif";
      ctx.fillText(String(paramPairs[i][1]), px + 145, py);
    }
    y += paramBoxH + 22;

    ctx.fillStyle = "#B5872B";
    ctx.font = "bold 11px Arial, sans-serif";
    ctx.fillText("2. MATRIKS LENGKAP KOMPONEN BIAYA & ANGSURAN PER TENOR", padding, y);
    y += 8;

    const tableStartY = y;
    ctx.fillStyle = "#F8F9FA";
    ctx.fillRect(padding, y, width, 28);
    ctx.fillStyle = "#3d3d3a";
    ctx.font = "bold 11px Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Komponen Simulasi / Tenor", padding + 10, y + 18);
    ctx.textAlign = "right";
    result.perTenor.forEach((r, i) => {
      ctx.fillText(`${r.tenor} Bulan`, padding + labelW + colW * (i + 1) - 10, y + 18);
    });
    y += 28;

    SIMULASI_TABLE_ROWS.forEach((row) => {
      if (row.highlight) {
        ctx.fillStyle = "#EEF6F0";
        ctx.fillRect(padding, y, width, rowH);
      } else if (row.total) {
        ctx.fillStyle = "#F6F3EA";
        ctx.fillRect(padding, y, width, rowH);
      }
      ctx.strokeStyle = "#E5E3DA";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding, y + rowH);
      ctx.lineTo(padding + width, y + rowH);
      ctx.stroke();

      ctx.fillStyle = row.highlight ? "#0A5C36" : row.total ? "#123530" : "#2C2C2A";
      ctx.font = `${row.highlight || row.total ? "bold " : ""}11px Arial, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(row.label, padding + 10, y + 18);
      ctx.textAlign = "right";
      result.perTenor.forEach((r, i) => {
        ctx.fillText(formatRupiah(r[row.key]), padding + labelW + colW * (i + 1) - 10, y + 18);
      });
      y += rowH;
    });

    ctx.strokeStyle = "#DCD4C0";
    ctx.strokeRect(padding, tableStartY, width, 28 + SIMULASI_TABLE_ROWS.length * rowH);

    ctx.textAlign = "left";
    ctx.fillStyle = "#6F837D";
    ctx.font = "10px Arial, sans-serif";
    ctx.fillText(
      "Dokumen Internal Pegadaian Syariah Daan Mogot — Berisi data lengkap parameter dan matriks simulasi pembiayaan Amanah Eksternal.",
      padding,
      y + 22
    );

    const slug = namaMotor ? namaMotor.replace(/\s+/g, "-").toLowerCase() : "produk";
    downloadCanvasAsPdf(canvas, `pdf-internal-amanah-eksternal-${slug}-${todayStr()}.pdf`);
  };

  return (
    <div
      className="amanah-app"
      style={{
        fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
        background: "#F8F9FA",
        minHeight: "100vh",
      }}
    >
      <style>{APP_CSS}</style>

      <header className="amanah-header" style={{ background: "#0A5C36", color: "#fff", padding: "12px 24px" }}>
        <div className="amanah-header-logos">
          <img
            src={DANANTARA_LOGO}
            alt="Logo Danantara Indonesia"
            style={{ height: 26, width: "auto", background: "#fff", borderRadius: 4, padding: "3px 6px" }}
          />
          <img
            src={PEGADAIAN_LOGO}
            alt="Logo Pegadaian Syariah"
            style={{ height: 32, width: "auto", background: "#fff", borderRadius: 4, padding: "3px 8px" }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div>
            <div className="amanah-header-title" style={{ fontSize: 17, fontWeight: 700 }}>
              Simulasi Pembiayaan Amanah — Nasabah Eksternal
            </div>
            <div className="amanah-header-subtitle" style={{ fontSize: 12, color: "#C9E4D6" }}>
              Pegadaian Syariah Cabang Daan Mogot
            </div>
          </div>
        </div>
      </header>

      <main className="amanah-content">
        <div className="simulator-panel" style={{ fontFamily: "Georgia, 'Iowan Old Style', serif", color: "#16302C" }}>
          <div
            className="simulator-header"
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: 16,
              borderBottom: "2px solid #123530",
              paddingBottom: 14,
              marginBottom: 22,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: 27, fontWeight: 700, color: "#123530", letterSpacing: 0.2 }}>
                  Simulasi Amanah
                </span>
                <span
                  style={{
                    fontFamily: "'Helvetica Neue', Arial, sans-serif",
                    background: "#E8F5E9",
                    color: "#1B5E20",
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: "4px 10px",
                    borderRadius: 999,
                    border: "1px solid #C8E6C9",
                  }}
                >
                  Nasabah Eksternal
                </span>
              </div>
              <div
                style={{
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontSize: 13,
                  color: "#3F5A54",
                  marginTop: 2,
                }}
              >
                Kalkulator simulasi pembiayaan motor (Tarif Nasabah Eksternal)
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              style={{
                fontFamily: "'Helvetica Neue', Arial, sans-serif",
                fontSize: 12.5,
                fontWeight: 500,
                padding: "7px 14px",
                borderRadius: 6,
                border: "1px solid #DCD4C0",
                background: "#fff",
                color: "#5F5E5A",
                cursor: "pointer",
              }}
            >
              Reset Form
            </button>
          </div>

          <div
            className="simulator-data-card"
            style={{
              background: "#fff",
              border: "1px solid #DCD4C0",
              borderRadius: 10,
              padding: 22,
              marginBottom: 20,
            }}
          >
            <div
              style={{
                fontSize: 12,
                textTransform: "uppercase",
                letterSpacing: 1,
                color: "#B5872B",
                marginBottom: 16,
                fontFamily: "'Helvetica Neue', Arial, sans-serif",
                fontWeight: 700,
              }}
            >
              Data Kendaraan
            </div>
            <div
              className="simulator-input-grid"
              style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
            >
              <div style={{ gridColumn: "span 2" }}>
                <label style={simLabelStyle}>Nama Motor</label>
                <input
                  style={simFieldStyle}
                  value={namaMotor}
                  onChange={(e) => setNamaMotor(e.target.value)}
                  placeholder="Contoh: BEAT SPORTY DELUXE"
                />
              </div>
              <div>
                <label style={simLabelStyle}>Harga Motor / OTR (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  style={simFieldStyle}
                  value={formatRupiahInput(hargaOtr)}
                  onChange={(e) => setHargaOtr(parseRupiahInput(e.target.value))}
                  placeholder="Contoh: Rp 58.500.000"
                />
              </div>
              <div>
                <label style={simLabelStyle}>Uang Pinjaman (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  style={simFieldStyle}
                  value={formatRupiahInput(uangPinjamanInput)}
                  onChange={(e) => setUangPinjamanInput(parseRupiahInput(e.target.value))}
                  placeholder="Contoh: Rp 52.650.000"
                />
                <div
                  style={{
                    fontFamily: "'Helvetica Neue', Arial, sans-serif",
                    fontSize: 11,
                    color: "#3F5A54",
                    marginTop: 5,
                  }}
                >
                  Saran otomatis (DP 10%, dibulatkan ke bawah): {formatRupiah(suggestedUP)}.{" "}
                  <button
                    type="button"
                    onClick={() => setUangPinjamanInput(String(suggestedUP))}
                    style={{
                      border: "none",
                      background: "none",
                      color: "#1F4D43",
                      cursor: "pointer",
                      fontSize: 11,
                      textDecoration: "underline",
                      padding: 0,
                      fontFamily: "inherit",
                    }}
                  >
                    Gunakan saran
                  </button>
                </div>
              </div>
            </div>

            <div className="simulator-metrics">
              <div style={simMetricCardStyle}>
                <div style={simMetricKStyle}>DP Kendaraan</div>
                <div style={simMetricVStyle}>{formatRupiah(result.dpKendaraan)}</div>
              </div>
              <div style={simMetricCardStyle}>
                <div style={simMetricKStyle}>Rasio UP / OTR</div>
                <div style={simMetricVStyle}>{result.rasio.toFixed(2)}%</div>
              </div>
              <div style={simMetricCardStyle}>
                <div style={simMetricKStyle}>Diskon Ujrah</div>
                <div style={simMetricVStyle}>{(result.diskonUjrah * 100).toFixed(2)}%</div>
              </div>
              <div style={simMetricCardStyle}>
                <div style={simMetricKStyle}>Biaya {result.notarisInfo.jenis}</div>
                <div style={simMetricVStyle}>{formatRupiah(result.notarisInfo.biaya)}</div>
              </div>
            </div>
          </div>

          <div
            className="simulator-result-card"
            style={{
              background: "#fff",
              border: "1px solid #DCD4C0",
              borderRadius: 10,
              padding: 22,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div
                style={{
                  fontSize: 12,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "#B5872B",
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontWeight: 700,
                }}
              >
                Simulasi Angsuran per Tenor
              </div>
            </div>
            <div className="simulator-table-wrap">
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontSize: 13.5,
                }}
              >
                <thead>
                  <tr>
                    <th style={simThStyle("left")}>Komponen</th>
                    {result.perTenor.map((r) => (
                      <th key={r.tenor} style={simThStyle("right")}>
                        {r.tenor} bln
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SIMULASI_TABLE_ROWS.map((row) => (
                    <tr
                      key={row.key}
                      style={
                        row.total
                          ? simTotalRowStyle
                          : row.highlight
                          ? simAngsuranRowStyle
                          : { borderBottom: "1px solid #DCD4C0" }
                      }
                    >
                      <td
                        style={{
                          padding: "10px 10px",
                          textAlign: "left",
                          fontWeight: row.total || row.highlight ? 700 : 400,
                        }}
                      >
                        {row.label}
                      </td>
                      {result.perTenor.map((r) => (
                        <td key={r.tenor} style={{ padding: "10px 10px", textAlign: "right" }}>
                          {formatRupiah(r[row.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              style={{
                fontFamily: "'Helvetica Neue', Arial, sans-serif",
                fontSize: 12,
                color: "#3F5A54",
                marginTop: 14,
                paddingTop: 12,
                borderTop: "1px dashed #DCD4C0",
              }}
            >
              Catatan: hasil bersifat simulasi dan dapat berubah mengikuti ketentuan tarif/approval yang berlaku.
            </div>
            <div
              className="simulator-actions"
              style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}
            >
              <button
                type="button"
                onClick={handleDownloadPdf}
                style={{
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontSize: 13.5,
                  fontWeight: 600,
                  padding: "10px 18px",
                  borderRadius: 6,
                  border: "1px solid #1F4D43",
                  background: "#1F4D43",
                  color: "#fff",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Printer size={16} /> Cetak Ringkasan untuk Nasabah
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                style={{
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontSize: 13.5,
                  fontWeight: 600,
                  padding: "10px 18px",
                  borderRadius: 6,
                  border: "1px solid #DCD4C0",
                  background: "#fff",
                  color: "#16302C",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Download size={16} /> Ekspor Gambar (PNG)
              </button>
              <button
                type="button"
                onClick={handleDownloadInternalPdf}
                style={{
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontSize: 13.5,
                  fontWeight: 600,
                  padding: "10px 18px",
                  borderRadius: 6,
                  border: "1px solid #B5872B",
                  background: "#FDF8EE",
                  color: "#7A5813",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <FileDown size={16} /> PDF Internal
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
