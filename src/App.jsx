import React, { useState, useMemo } from "react";
import { Download } from "lucide-react";
import { DANANTARA_LOGO, KK_LOGO, PEGADAIAN_LOGO } from "./logos";

const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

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
const SIMULASI_TLO_MULTIPLIER = { 12: 1, 18: 1.45, 24: 1.9, 36: 2.7 };
const WILAYAH_TLO_OPTIONS = [
  {
    id: "wilayah1",
    label: "Wilayah 1",
    tloRate: 0.0176,
    tloLabel: "1,76%",
    ringkas: "Sumatera & sekitarnya",
    cakupan: "Sumatera dan kepulauan di sekitarnya",
    nopol:
      "BL (Aceh), BB / BK (Sumatera Utara), BA (Sumatera Barat), BM (Riau), BP (Kep. Riau), BH (Jambi), BD (Bengkulu), BG (Sumatera Selatan), BN (Bangka Belitung), BE (Lampung)",
  },
  {
    id: "wilayah2",
    label: "Wilayah 2",
    tloRate: 0.018,
    tloLabel: "1,80%",
    ringkas: "DKI Jakarta, Jabar & Banten",
    cakupan: "DKI Jakarta, Jawa Barat, dan Banten",
    nopol:
      "B (Jadetak), A (Banten), D (Bandung), E (Cirebon), F (Bogor), T (Purwakarta/Karawang), Z (Garut/Tasikmalaya)",
  },
  {
    id: "wilayah3",
    label: "Wilayah 3",
    tloRate: 0.0067,
    tloLabel: "0,67%",
    ringkas: "Selain Wilayah 1 & 2",
    cakupan: "Seluruh daerah selain Wilayah 1 dan Wilayah 2",
    nopol:
      "G, H, K, R, AA, AD (Jawa Tengah), AB (Yogyakarta), L, M, N, P, S, W, AE, AG (Jawa Timur), DK (Bali), DR, EA, DH, EB, ED (NTB & NTT), KB, DA, KH, KT, KU (Kalimantan), DB, DL, DM, DN, DT, DD, DC (Sulawesi), DE, DG, PA, PB (Maluku & Papua)",
  },
];
const WILAYAH_TLO_MAP = Object.fromEntries(WILAYAH_TLO_OPTIONS.map((w) => [w.id, w]));
const DEFAULT_WILAYAH_ID = "wilayah2";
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

const MOTOR_PRESET_GROUPS = [
  {
    group: "S7 Fast Charging",
    items: [
      { id: "s7-fc-sla-25", nama: "S7 Fast Charging - SLA 72V 25 Ah", otr: 15450000 },
      { id: "s7-fc-li-20", nama: "S7 Fast Charging - Li 72V 20 Ah", otr: 18200000 },
      { id: "s7-fc-li-30", nama: "S7 Fast Charging - Li 72V 30 Ah", otr: 20500000 },
    ],
  },
  {
    group: "Lady 7 Fast Charging",
    items: [
      { id: "lady7-fc-sla-25", nama: "Lady 7 Fast Charging - SLA 72V 25 Ah", otr: 16250000 },
      { id: "lady7-fc-li-20", nama: "Lady 7 Fast Charging - Li 72V 20 Ah", otr: 19000000 },
      { id: "lady7-fc-li-30", nama: "Lady 7 Fast Charging - Li 72V 30 Ah", otr: 21300000 },
    ],
  },
  {
    group: "Lady 7 Lama Non Fast Ch",
    items: [
      { id: "lady7-lama-sla-25", nama: "Lady 7 Lama Non Fast Ch - SLA 72V 25 Ah", otr: 15700000 },
      { id: "lady7-lama-li-20", nama: "Lady 7 Lama Non Fast Ch - Li 72V 20 Ah", otr: 18450000 },
      { id: "lady7-lama-li-30", nama: "Lady 7 Lama Non Fast Ch - Li 72V 30 Ah", otr: 20670000 },
    ],
  },
  {
    group: "Raja Ojol Fast Charging",
    items: [
      { id: "raja-ojol-li-30", nama: "Raja Ojol Fast Charging - Li 72V 30 Ah", otr: 21500000 },
      { id: "raja-ojol-li-50", nama: "Raja Ojol Fast Charging - Li 72V 50 Ah", otr: 24700000 },
      { id: "raja-ojol-li-60", nama: "Raja Ojol Fast Charging - Li 73V 60 Ah", otr: 26600000 },
    ],
  },
  {
    group: "Unity Lama Non Fast Ch",
    items: [
      { id: "unity-lama-sla-25", nama: "Unity Lama non Fast Ch - SLA 72V 25 Ah", otr: 14250000 },
      { id: "unity-lama-li-20", nama: "Unity Lama non Fast Ch - Li 72V 20 Ah", otr: 16980000 },
    ],
  },
  {
    group: "Cuttie Fast Charging",
    items: [
      { id: "cuttie-fc-li-30", nama: "Cuttie Fast Charging - Li 72V 30 Ah", otr: 23750000 },
      { id: "cuttie-fc-li-40", nama: "Cuttie Fast Charging - Li 72V 40 Ah", otr: 25400000 },
    ],
  },
  {
    group: "Q Mac Fast Charging",
    items: [
      { id: "qmac-fc-li-30", nama: "Q Mac Fast Charging - Li 72V 30 Ah", otr: 26400000 },
      { id: "qmac-fc-li-40", nama: "Q Mac Fast Charging - Li 72V 40 Ah", otr: 27500000 },
    ],
  },
  {
    group: "Krozz Fast Charging",
    items: [
      { id: "krozz-fc-li-30", nama: "Krozz Fast Charging - Li 72V 30 Ah", otr: 43600000 },
      { id: "krozz-fc-li-40", nama: "Krozz Fast Charging - Li 72V 40 Ah", otr: 45600000 },
    ],
  },
];

const MOTOR_PRESET_MAP = Object.fromEntries(
  MOTOR_PRESET_GROUPS.flatMap((g) => g.items.map((item) => [item.id, item]))
);

function computeSimulasiEksternal(hargaOtr, uangPinjamanInput, wilayahId = DEFAULT_WILAYAH_ID) {
  const otr = Number(hargaOtr) || 0;
  const uangPinjaman = Number(uangPinjamanInput) || 0;
  const wilayah = WILAYAH_TLO_MAP[wilayahId] || WILAYAH_TLO_MAP[DEFAULT_WILAYAH_ID];

  const dpKendaraan = otr - uangPinjaman;
  const rasio = otr ? Math.round((uangPinjaman / otr) * 100 * 100) / 100 : 0;
  const diskonUjrah = rasio === 90 ? 0 : SIMULASI_DISKON_UJRAH_RATE;
  const notarisInfo = lookupNotarisFidusia(uangPinjaman);

  const perTenor = SIMULASI_TENORS.map((tenor) => {
    const tlo = otr * wilayah.tloRate * SIMULASI_TLO_MULTIPLIER[tenor];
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

const simDpSummaryStyle = {
  background: "#EEF6F0",
  border: "1px solid #C8E6C9",
  borderRadius: 8,
  padding: "14px 18px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  flexWrap: "wrap",
  marginTop: 18,
};

const simMetricKStyle = {
  fontFamily: "'Helvetica Neue', Arial, sans-serif",
  fontSize: 11.5,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: 0.6,
  color: "#1F4D43",
};

const simMetricVStyle = {
  fontSize: 20,
  fontWeight: 700,
  color: "#0A5C36",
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
  .amanah-app button, .amanah-app input, .amanah-app select { -webkit-tap-highlight-color: transparent; }
  .amanah-header-logos { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
  .amanah-content { max-width: 980px; margin: 0 auto; padding: 28px 24px 60px; }
  .simulator-panel { width: 100%; }
  .simulator-header { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; }
  .simulator-data-card, .simulator-result-card { overflow: hidden; }
  .simulator-wilayah-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .simulator-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .simulator-table-wrap table { min-width: 580px; }

  @media (max-width: 768px) {
    .amanah-header {
      padding: 10px 14px 12px !important;
      position: sticky; top: 0; z-index: 50;
      box-shadow: 0 2px 12px rgba(0,0,0,.12);
    }
    .amanah-header-logos { margin-bottom: 8px !important; gap: 8px !important; }
    .amanah-header-logos img:first-child { height: 20px !important; max-width: 32%; }
    .amanah-header-logos img:nth-child(2) { height: 24px !important; max-width: 30%; }
    .amanah-header-logos img:last-child { height: 25px !important; max-width: 32%; }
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
    .simulator-wilayah-grid { grid-template-columns: 1fr !important; gap: 8px !important; }
    .simulator-data-card input, .simulator-data-card select { font-size: 16px !important; min-height: 46px; }
    .simulator-dp-summary { margin-top: 14px !important; padding: 12px 14px !important; }
    .simulator-dp-summary-val { font-size: 17px !important; }
    .simulator-table-wrap table { min-width: 540px; font-size: 12px !important; }
    .simulator-actions { flex-direction: column !important; }
    .simulator-actions button { width: 100%; justify-content: center; min-height: 46px; border-radius: 9px !important; }
  }

  @media (max-width: 390px) {
    .amanah-content { padding-left: 10px !important; padding-right: 10px !important; }
    .simulator-data-card, .simulator-result-card { padding: 12px !important; }
  }
`;

export default function App() {
  const [wilayahId, setWilayahId] = useState(DEFAULT_WILAYAH_ID);
  const [selectedMotorId, setSelectedMotorId] = useState("");
  const [namaMotor, setNamaMotor] = useState("");
  const [hargaOtr, setHargaOtr] = useState("");
  const [uangPinjamanInput, setUangPinjamanInput] = useState("");

  const selectedWilayah = WILAYAH_TLO_MAP[wilayahId] || WILAYAH_TLO_MAP[DEFAULT_WILAYAH_ID];
  const otrNum = Number(hargaOtr) || 0;
  const suggestedUP = suggestedUP90(otrNum);
  const result = useMemo(
    () => computeSimulasiEksternal(otrNum, uangPinjamanInput, wilayahId),
    [otrNum, uangPinjamanInput, wilayahId]
  );

  const handleSelectMotor = (motorId) => {
    setSelectedMotorId(motorId);
    const preset = MOTOR_PRESET_MAP[motorId];
    if (!preset) return;
    setNamaMotor(preset.nama);
    setHargaOtr(String(preset.otr));
    setUangPinjamanInput(String(suggestedUP90(preset.otr)));
  };

  const handleReset = () => {
    setWilayahId(DEFAULT_WILAYAH_ID);
    setSelectedMotorId("");
    setNamaMotor("");
    setHargaOtr("");
    setUangPinjamanInput("");
  };

  const handleDownloadPng = async () => {
    const [logoDanantara, logoKK, logoPegadaian] = await Promise.all([
      loadImage(DANANTARA_LOGO),
      loadImage(KK_LOGO),
      loadImage(PEGADAIAN_LOGO),
    ]);

    const width = 520;
    const padding = 24;
    const rowH = 26;
    const headerH = 184;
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

    const centerX = padding + width / 2;

    if (logoDanantara) {
      const dH = 26;
      const dRatio =
        logoDanantara.naturalWidth && logoDanantara.naturalHeight
          ? logoDanantara.naturalWidth / logoDanantara.naturalHeight
          : 3.78;
      ctx.drawImage(logoDanantara, padding, 18, dH * dRatio, dH);
    }

    if (logoKK) {
      const kH = 34;
      const kRatio =
        logoKK.naturalWidth && logoKK.naturalHeight
          ? logoKK.naturalWidth / logoKK.naturalHeight
          : 2;
      const kW = kH * kRatio;
      ctx.drawImage(logoKK, centerX - kW / 2, 14, kW, kH);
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
    ctx.fillStyle = "#0A5C36";
    ctx.font = "bold 15px Arial, sans-serif";
    ctx.fillText("PEGADAIAN SYARIAH DAAN MOGOT", centerX, 68);
    ctx.fillStyle = "#5F5E5A";
    ctx.font = "11.5px Arial, sans-serif";
    ctx.fillText("Ringkasan Simulasi Pembiayaan Amanah", centerX, 84);

    ctx.strokeStyle = "#0A5C36";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding, 96);
    ctx.lineTo(padding + width, 96);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#2C2C2A";
    ctx.font = "11.5px Arial, sans-serif";
    ctx.fillText(`Nama Motor: ${namaMotor || "-"}`, padding, 116);
    ctx.fillText(
      `Wilayah Tarif: ${selectedWilayah.label} (${selectedWilayah.cakupan})`,
      padding,
      134
    );
    ctx.fillText(
      `Harga OTR: ${formatRupiah(otrNum)}   •   Uang Pinjaman: ${formatRupiah(result.uangPinjaman)}`,
      padding,
      152
    );
    ctx.fillText(
      `Tanggal Simulasi Cetak: ${new Date().toLocaleString("id-ID", {
        dateStyle: "long",
        timeStyle: "short",
      })}`,
      padding,
      170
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
    link.download = `simulasi-amanah-${
      namaMotor ? namaMotor.replace(/\s+/g, "-").toLowerCase() : "produk"
    }.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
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
            src={KK_LOGO}
            alt="Logo KK"
            style={{ height: 32, width: "auto", background: "#fff", borderRadius: 4, padding: "2px 6px" }}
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
              Simulasi Pembiayaan Amanah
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
              </div>
              <div
                style={{
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontSize: 13,
                  color: "#3F5A54",
                  marginTop: 2,
                }}
              >
                Kalkulator simulasi pembiayaan motor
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
                <label style={simLabelStyle}>Zonasi Tarif Wilayah (Tarif TLO)</label>
                <div className="simulator-wilayah-grid">
                  {WILAYAH_TLO_OPTIONS.map((w) => {
                    const active = w.id === selectedWilayah.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWilayahId(w.id)}
                        style={{
                          textAlign: "left",
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: active ? "2px solid #0A5C36" : "1px solid #DCD4C0",
                          background: active ? "#EEF6F0" : "#FAF9F5",
                          cursor: "pointer",
                          fontFamily: "'Helvetica Neue', Arial, sans-serif",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 13.5,
                              fontWeight: 700,
                              color: active ? "#0A5C36" : "#16302C",
                            }}
                          >
                            {w.label}
                          </span>
                          <span
                            style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              padding: "2px 7px",
                              borderRadius: 999,
                              background: active ? "#0A5C36" : "#E8E3D5",
                              color: active ? "#fff" : "#3F5A54",
                            }}
                          >
                            TLO {w.tloLabel}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 11.5,
                            color: "#3F5A54",
                            marginTop: 4,
                            lineHeight: 1.35,
                          }}
                        >
                          {w.ringkas}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div
                  style={{
                    marginTop: 8,
                    padding: "10px 12px",
                    borderRadius: 8,
                    background: "#F8F7F2",
                    border: "1px solid #E5DFD0",
                    fontFamily: "'Helvetica Neue', Arial, sans-serif",
                    fontSize: 11.5,
                    color: "#3F5A54",
                    lineHeight: 1.5,
                  }}
                >
                  <div>
                    <strong style={{ color: "#123530" }}>Cakupan Daerah ({selectedWilayah.label}):</strong>{" "}
                    {selectedWilayah.cakupan}
                  </div>
                  <div style={{ marginTop: 2 }}>
                    <strong style={{ color: "#123530" }}>Contoh Kode Plat Nomor (Nopol):</strong>{" "}
                    {selectedWilayah.nopol}
                  </div>
                </div>
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <label style={simLabelStyle}>Pilih Motor (Otomatis Isi Nama, Harga OTR &amp; Uang Pinjaman)</label>
                <select
                  style={{
                    ...simFieldStyle,
                    background: "#EEF6F0",
                    border: "1px solid #9FC7B3",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                  value={selectedMotorId}
                  onChange={(e) => handleSelectMotor(e.target.value)}
                >
                  <option value="">-- Pilih tipe motor dari katalog (atau ketik manual di bawah) --</option>
                  {MOTOR_PRESET_GROUPS.map((group) => (
                    <optgroup key={group.group} label={group.group}>
                      {group.items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nama} — {formatRupiah(item.otr)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <label style={simLabelStyle}>Nama Motor</label>
                <input
                  style={simFieldStyle}
                  value={namaMotor}
                  onChange={(e) => {
                    setSelectedMotorId("");
                    setNamaMotor(e.target.value);
                  }}
                  placeholder="Contoh: S7 Fast Charging - SLA 72V 25 Ah"
                />
              </div>
              <div>
                <label style={simLabelStyle}>Harga Motor / OTR (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  style={simFieldStyle}
                  value={formatRupiahInput(hargaOtr)}
                  onChange={(e) => {
                    setSelectedMotorId("");
                    setHargaOtr(parseRupiahInput(e.target.value));
                  }}
                  placeholder="Contoh: Rp 15.450.000"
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
                  placeholder="Contoh: Rp 13.900.000"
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

            <div className="simulator-dp-summary" style={simDpSummaryStyle}>
              <div>
                <div style={simMetricKStyle}>DP Kendaraan</div>
                <div
                  style={{
                    fontFamily: "'Helvetica Neue', Arial, sans-serif",
                    fontSize: 11.5,
                    color: "#3F5A54",
                    marginTop: 2,
                  }}
                >
                  Selisih Harga OTR − Uang Pinjaman
                </div>
              </div>
              <div className="simulator-dp-summary-val" style={simMetricVStyle}>
                {formatRupiah(result.dpKendaraan)}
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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 16,
              }}
            >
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
              <span
                style={{
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: "#0A5C36",
                  background: "#EEF6F0",
                  border: "1px solid #C8E6C9",
                  borderRadius: 999,
                  padding: "3px 10px",
                }}
              >
                {selectedWilayah.label} • TLO {selectedWilayah.tloLabel}
              </span>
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
                onClick={handleDownloadPng}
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
                <Download size={16} /> Ekspor Gambar Nasabah (PNG)
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
