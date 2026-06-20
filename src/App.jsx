import React, { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import {
  Landmark,
  Calendar,
  FileSpreadsheet,
  Printer,
  Eye,
  EyeOff,
  Percent,
  Wallet,
} from 'lucide-react';
import * as XLSX from 'xlsx';

const COLORS = {
  navy: '#0F2438',
  navyDeep: '#0A1A2A',
  paper: '#F6F4EE',
  paperLine: '#E2DCC9',
  ink: '#1C2430',
  inkSoft: '#5B6472',
  brass: '#BD9A4F',
  brassDeep: '#8E6F2C',
  principal: '#2F6B57',
  interest: '#B5503A',
  card: '#FFFFFF',
};

const FONT_SERIF = "'IBM Plex Serif', Georgia, serif";
const FONT_SANS = "'IBM Plex Sans', system-ui, sans-serif";
const FONT_MONO = "'IBM Plex Mono', 'SFMono-Regular', monospace";

function addMonths(dateStr, months) {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);
  return d;
}

function formatDate(date) {
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatCurrency(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function EditableValue({ value, onChange, min, max, formatValue, prefix, suffix }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  function commit(raw) {
    // keep only digits, decimal point and minus sign so "₹ 25,00,000" etc. still parse
    const cleaned = String(raw).replace(/[^0-9.\-]/g, '');
    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed)) {
      onChange(clamp(parsed, min, max));
    }
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1">
        {prefix && <span className="text-base font-semibold" style={{ color: COLORS.inkSoft, fontFamily: FONT_MONO }}>{prefix}</span>}
        <input
          type="text"
          inputMode="decimal"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(e.currentTarget.value);
            if (e.key === 'Escape') setEditing(false);
          }}
          className="text-base font-semibold tabular-nums text-right rounded px-1 py-0.5 w-32"
          style={{ color: COLORS.navy, fontFamily: FONT_MONO, border: `1px solid ${COLORS.brass}`, outline: 'none' }}
        />
        {suffix && <span className="text-base font-semibold" style={{ color: COLORS.inkSoft, fontFamily: FONT_MONO }}>{suffix}</span>}
      </div>
    );
  }

  return (
    <button
      type="button"
      title="Click to type a custom value"
      onClick={() => {
        setDraft(String(value));
        setEditing(true);
      }}
      className="text-base font-semibold tabular-nums rounded px-1 py-0.5"
      style={{ color: COLORS.navy, fontFamily: FONT_MONO, border: `1px dashed ${COLORS.paperLine}`, cursor: 'text' }}
    >
      {formatValue(value)}
    </button>
  );
}

function SliderField({ label, value, onChange, min, max, step, formatValue, icon: Icon, editable, prefix, suffix }) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={14} style={{ color: COLORS.brassDeep }} />}
          <label className="text-xs uppercase tracking-wide font-medium" style={{ color: COLORS.inkSoft, fontFamily: FONT_SANS, letterSpacing: '0.06em' }}>
            {label}
          </label>
        </div>
        {editable ? (
          <EditableValue
            value={value}
            onChange={onChange}
            min={min}
            max={max}
            formatValue={formatValue}
            prefix={prefix}
            suffix={suffix}
          />
        ) : (
          <span className="text-base font-semibold tabular-nums" style={{ color: COLORS.navy, fontFamily: FONT_MONO }}>
            {formatValue(value)}
          </span>
        )}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
        style={{ accentColor: COLORS.brass, background: COLORS.paperLine }}
      />
    </div>
  );
}

function ScheduleTable({ schedule, printMode }) {
  return (
    <table className="w-full" style={{ borderCollapse: 'collapse', fontFamily: FONT_MONO }}>
      <thead style={{ display: printMode ? 'table-header-group' : undefined }}>
        <tr style={{ borderBottom: `2px solid ${COLORS.navy}` }}>
          {['#', 'Due date', 'EMI', 'Principal', 'Interest', 'Balance'].map((h) => (
            <th
              key={h}
              className="text-left py-2 px-2 text-xs uppercase"
              style={{ color: COLORS.inkSoft, fontFamily: FONT_SANS, letterSpacing: '0.06em', position: printMode ? 'static' : 'sticky', top: 0, background: COLORS.card }}
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {schedule.map((row) => (
          <tr
            key={row.month}
            style={{
              borderBottom: `1px solid ${COLORS.paperLine}`,
              breakInside: 'avoid',
            }}
          >
            <td className="py-1.5 px-2 text-sm" style={{ color: COLORS.inkSoft }}>{row.month}</td>
            <td className="py-1.5 px-2 text-sm" style={{ color: COLORS.ink }}>{formatDate(row.dueDate)}</td>
            <td className="py-1.5 px-2 text-sm tabular-nums" style={{ color: COLORS.ink }}>{formatCurrency(row.emi)}</td>
            <td className="py-1.5 px-2 text-sm tabular-nums" style={{ color: COLORS.principal }}>{formatCurrency(row.principal)}</td>
            <td className="py-1.5 px-2 text-sm tabular-nums" style={{ color: COLORS.interest }}>{formatCurrency(row.interest)}</td>
            <td className="py-1.5 px-2 text-sm tabular-nums" style={{ color: COLORS.ink }}>{formatCurrency(row.balance)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function App() {
  const [loanAmount, setLoanAmount] = useState(100000);
  const [interestRate, setInterestRate] = useState(3);
  const [tenureValue, setTenureValue] = useState(2);
  const [tenureUnit, setTenureUnit] = useState('years');

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    d.setDate(5);
    return d.toISOString().slice(0, 10);
  });
  const [borrowerName, setBorrowerName] = useState('');
  const [loanRef, setLoanRef] = useState('LN-' + Math.floor(100000 + Math.random() * 900000));
  const [customInstructions, setCustomInstructions] = useState(
    "This is a rural finance facility disbursed in cash. Please clear your dues on or before the due date each month — either as a cash handover to our collection agent or by transfer to the Financier's account. Our agent will visit on a regular basis to collect the instalment within the due date."
  );
  // 'pa' = the entered rate is per annum, 'pm' = per month (e.g. 12% p.a. == 1% p.m.)
  const [rateMode, setRateMode] = useState('pm');
  const [givenBy, setGivenBy] = useState('V Vinoth');
  const [terms, setTerms] = useState(
    `1. This is a rural finance facility served through cash flow; it is not availed through a bank account.
2. Dues must be cleared on or before the due date every month — either as a cash handover to the collection agent or by transfer to the Financier's account.
3. The collection agent will visit on a regular basis to collect the instalment within the due date.
4. Interest is computed on a reducing-balance basis.`
  );
  const [showPreview, setShowPreview] = useState(false);

  // Resolve the entered rate into both an annual and a monthly figure for display.
  const ratePM = rateMode === 'pm' ? interestRate : interestRate / 12;
  const ratePA = rateMode === 'pm' ? interestRate * 12 : interestRate;

  function switchUnit(unit) {
    if (unit === tenureUnit) return;
    if (unit === 'months') {
      setTenureValue(Math.min(360, Math.round(tenureValue * 12)));
    } else {
      setTenureValue(Math.max(1, Math.round(tenureValue / 12)));
    }
    setTenureUnit(unit);
  }

  const tenureMonths = tenureUnit === 'years' ? tenureValue * 12 : tenureValue;

  const { emi, totalInterest, totalPayment, schedule } = useMemo(() => {
    const r = (rateMode === 'pm' ? interestRate : interestRate / 12) / 100;
    const n = Math.max(1, Math.round(tenureMonths));
    let emiCalc;
    if (r === 0) {
      emiCalc = loanAmount / n;
    } else {
      const factor = Math.pow(1 + r, n);
      emiCalc = (loanAmount * r * factor) / (factor - 1);
    }
    let balance = loanAmount;
    const rows = [];
    for (let i = 1; i <= n; i++) {
      const interestComp = balance * r;
      let principalComp = emiCalc - interestComp;
      let emiThis = emiCalc;
      if (i === n) {
        principalComp = balance;
        emiThis = principalComp + interestComp;
      }
      balance = Math.max(balance - principalComp, 0);
      rows.push({
        month: i,
        dueDate: addMonths(startDate, i - 1),
        emi: emiThis,
        principal: principalComp,
        interest: interestComp,
        balance,
      });
    }
    const totalPay = rows.reduce((s, row) => s + row.emi, 0);
    return { emi: emiCalc, totalInterest: totalPay - loanAmount, totalPayment: totalPay, schedule: rows };
  }, [loanAmount, interestRate, rateMode, tenureMonths, startDate]);

  const pieData = [
    { name: 'Principal', value: loanAmount },
    { name: 'Interest', value: totalInterest },
  ];

  function handlePrint() {
    window.print();
  }

  function handleExcel() {
    const wb = XLSX.utils.book_new();

    const summaryRows = [
      ['Village Development Service Trust'],
      ['Tiruvannamalai, 606603'],
      [],
      ['Loan Repayment Schedule'],
      [],
      ['Loan reference', loanRef],
      ['Borrower', borrowerName || '—'],
      ['Loan amount', loanAmount],
      ['Interest rate (% p.a.)', Number(ratePA.toFixed(2))],
      ['Interest rate (% p.m.)', Number(ratePM.toFixed(2))],
      ['Rate basis entered', rateMode === 'pm' ? 'Per month (PM)' : 'Per annum (PA)'],
      ['Tenure (months)', tenureMonths],
      ['Monthly EMI', Math.round(emi)],
      ['Total interest payable', Math.round(totalInterest)],
      ['Total payment', Math.round(totalPayment)],
      ['First due date', formatDate(new Date(startDate + 'T00:00:00'))],
      [],
      ['Instructions'],
      [customInstructions],
      [],
      ['Terms & Conditions'],
      ...terms.split('\n').map((line) => [line]),
      [],
      ['Amount given by', givenBy || '—'],
      ['Amount taken by', borrowerName || '—'],
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
    summarySheet['!cols'] = [{ wch: 28 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

    const scheduleRows = [
      ['Month', 'Due date', 'EMI', 'Principal', 'Interest', 'Balance'],
      ...schedule.map((row) => [
        row.month,
        formatDate(row.dueDate),
        Math.round(row.emi),
        Math.round(row.principal),
        Math.round(row.interest),
        Math.round(row.balance),
      ]),
    ];
    const scheduleSheet = XLSX.utils.aoa_to_sheet(scheduleRows);
    scheduleSheet['!cols'] = [{ wch: 8 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, scheduleSheet, 'Amortization Schedule');

    XLSX.writeFile(wb, `${loanRef}-emi-schedule.xlsx`);
  }

  const unitBtn = (unit, label) => (
    <button
      onClick={() => switchUnit(unit)}
      className="px-3 py-1 text-xs font-medium uppercase tracking-wide rounded"
      style={{
        fontFamily: FONT_SANS,
        letterSpacing: '0.05em',
        background: tenureUnit === unit ? COLORS.navy : 'transparent',
        color: tenureUnit === unit ? '#fff' : COLORS.inkSoft,
        border: `1px solid ${tenureUnit === unit ? COLORS.navy : COLORS.paperLine}`,
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ background: COLORS.paper, minHeight: '100%', fontFamily: FONT_SANS, color: COLORS.ink }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Serif:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: ${COLORS.brass};
          border: 2px solid ${COLORS.card};
          box-shadow: 0 0 0 1px ${COLORS.brassDeep};
          cursor: pointer;
        }
        input[type="range"]::-moz-range-thumb {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: ${COLORS.brass};
          border: 2px solid ${COLORS.card};
          box-shadow: 0 0 0 1px ${COLORS.brassDeep};
          cursor: pointer;
        }
        @media print {
          /* margin:0 makes Chrome/Edge drop their default date + title header/footer */
          @page { margin: 0; }
          body * { visibility: hidden; }
          #report-print-area, #report-print-area * { visibility: visible; }
          #report-print-area { position: absolute; top: 0; left: 0; width: 100%; padding: 14mm; }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Header */}
      <header className="no-print" style={{ background: COLORS.navy }}>
        <div className="max-w-6xl mx-auto px-6 py-7 flex items-center gap-3">
          <div className="flex items-center justify-center rounded-full" style={{ width: 38, height: 38, background: COLORS.brass }}>
            <Landmark size={20} color={COLORS.navyDeep} />
          </div>
          <div>
            <h1 className="text-xl font-semibold" style={{ fontFamily: FONT_SERIF, color: '#fff' }}>Loan EMI Calculator</h1>
            <p className="text-xs" style={{ color: '#A9B6C4', fontFamily: FONT_SANS }}>Amortization schedule, printable statement &amp; spreadsheet export</p>
          </div>
        </div>
      </header>

      <main className="no-print max-w-6xl mx-auto px-6 py-8">
        {/* Inputs + Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-lg p-6" style={{ background: COLORS.card, border: `1px solid ${COLORS.paperLine}` }}>
            <h2 className="text-sm uppercase tracking-wide font-semibold mb-5" style={{ color: COLORS.navy, fontFamily: FONT_SANS, letterSpacing: '0.08em' }}>
              Loan details
            </h2>
            <SliderField
              label="Loan amount"
              icon={Wallet}
              value={loanAmount}
              onChange={(v) => setLoanAmount(Math.round(v))}
              min={1000}
              max={500000}
              step={10000}
              formatValue={formatCurrency}
              editable
              prefix="₹"
            />
            <SliderField
              label={`Interest rate (${rateMode === 'pm' ? 'p.m.' : 'p.a.'})`}
              icon={Percent}
              value={interestRate}
              onChange={setInterestRate}
              min={1}
              max={40}
              step={0.05}
              formatValue={(v) => `${v.toFixed(2)}%`}
              editable
              suffix="%"
            />
            <div className="flex items-center gap-4 -mt-3 mb-6">
              <span className="text-xs uppercase tracking-wide font-medium" style={{ color: COLORS.inkSoft, fontFamily: FONT_SANS, letterSpacing: '0.06em' }}>
                Rate basis
              </span>
              {[
                { id: 'pa', label: 'Per annum (PA)' },
                { id: 'pm', label: 'Per month (PM)' },
              ].map((opt) => (
                <label key={opt.id} className="flex items-center gap-1.5 text-sm cursor-pointer" style={{ color: COLORS.ink, fontFamily: FONT_SANS }}>
                  <input
                    type="radio"
                    name="rateMode"
                    checked={rateMode === opt.id}
                    onChange={() => setRateMode(opt.id)}
                    style={{ accentColor: COLORS.brass }}
                  />
                  {opt.label}
                </label>
              ))}
              <span className="text-xs tabular-nums" style={{ color: COLORS.brassDeep, fontFamily: FONT_MONO }}>
                = {ratePA.toFixed(2)}% p.a. / {ratePM.toFixed(2)}% p.m.
              </span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Calendar size={14} style={{ color: COLORS.brassDeep }} />
                <label className="text-xs uppercase tracking-wide font-medium" style={{ color: COLORS.inkSoft, fontFamily: FONT_SANS, letterSpacing: '0.06em' }}>
                  Loan tenure
                </label>
              </div>
              <div className="flex gap-1">
                {unitBtn('years', 'Yr')}
                {unitBtn('months', 'Mo')}
              </div>
            </div>
            <SliderField
              label=" "
              value={tenureValue}
              onChange={(v) => setTenureValue(Math.round(v))}
              min={1}
              max={tenureUnit === 'years' ? 30 : 360}
              step={1}
              formatValue={(v) => `${v} ${tenureUnit === 'years' ? 'years' : 'months'}`}
              editable
              suffix={tenureUnit === 'years' ? 'yr' : 'mo'}
            />
          </div>

          <div className="rounded-lg p-6" style={{ background: COLORS.navy }}>
            <h2 className="text-sm uppercase tracking-wide font-semibold mb-4" style={{ color: COLORS.brass, fontFamily: FONT_SANS, letterSpacing: '0.08em' }}>
              Repayment summary
            </h2>
            <div className="mb-1 text-xs uppercase tracking-wide" style={{ color: '#A9B6C4', fontFamily: FONT_SANS }}>Monthly EMI</div>
            <div className="text-3xl font-semibold mb-5 tabular-nums" style={{ color: '#fff', fontFamily: FONT_MONO }}>
              {formatCurrency(emi)}
            </div>
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <div className="text-xs uppercase tracking-wide mb-1" style={{ color: '#A9B6C4' }}>Total interest</div>
                <div className="text-lg font-semibold tabular-nums" style={{ color: COLORS.interest === '#B5503A' ? '#E08A6E' : '#fff', fontFamily: FONT_MONO }}>
                  {formatCurrency(totalInterest)}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide mb-1" style={{ color: '#A9B6C4' }}>Total payment</div>
                <div className="text-lg font-semibold tabular-nums" style={{ color: '#fff', fontFamily: FONT_MONO }}>
                  {formatCurrency(totalPayment)}
                </div>
              </div>
            </div>
            <div style={{ height: 190 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={2}>
                    {pieData.map((entry, i) => (
                      <Cell key={entry.name} fill={i === 0 ? COLORS.principal : '#E08A6E'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ fontFamily: FONT_SANS, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontFamily: FONT_SANS, fontSize: 12, color: '#fff' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Report settings */}
        <div className="rounded-lg p-6 mt-6" style={{ background: COLORS.card, border: `1px solid ${COLORS.paperLine}` }}>
          <h2 className="text-sm uppercase tracking-wide font-semibold mb-5" style={{ color: COLORS.navy, fontFamily: FONT_SANS, letterSpacing: '0.08em' }}>
            Report settings
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            <div>
              <label className="text-xs uppercase tracking-wide font-medium block mb-1.5" style={{ color: COLORS.inkSoft, letterSpacing: '0.06em' }}>
                First due date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded text-sm"
                style={{ border: `1px solid ${COLORS.paperLine}`, fontFamily: FONT_MONO, color: COLORS.ink }}
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide font-medium block mb-1.5" style={{ color: COLORS.inkSoft, letterSpacing: '0.06em' }}>
                Loan reference
              </label>
              <input
                type="text"
                value={loanRef}
                onChange={(e) => setLoanRef(e.target.value)}
                className="w-full px-3 py-2 rounded text-sm"
                style={{ border: `1px solid ${COLORS.paperLine}`, fontFamily: FONT_MONO, color: COLORS.ink }}
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide font-medium block mb-1.5" style={{ color: COLORS.inkSoft, letterSpacing: '0.06em' }}>
                Borrower name <span style={{ textTransform: 'none', color: '#9AA3AE' }}>(optional)</span>
              </label>
              <input
                type="text"
                value={borrowerName}
                onChange={(e) => setBorrowerName(e.target.value)}
                placeholder="e.g. Aarav Mehta"
                className="w-full px-3 py-2 rounded text-sm"
                style={{ border: `1px solid ${COLORS.paperLine}`, fontFamily: FONT_SANS, color: COLORS.ink }}
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide font-medium block mb-1.5" style={{ color: COLORS.inkSoft, letterSpacing: '0.06em' }}>
                Amount given by <span style={{ textTransform: 'none', color: '#9AA3AE' }}>(signatory)</span>
              </label>
              <input
                type="text"
                value={givenBy}
                onChange={(e) => setGivenBy(e.target.value)}
                placeholder="e.g. V Vinoth"
                className="w-full px-3 py-2 rounded text-sm"
                style={{ border: `1px solid ${COLORS.paperLine}`, fontFamily: FONT_SANS, color: COLORS.ink }}
              />
            </div>
          </div>
          <div className="mb-5">
            <label className="text-xs uppercase tracking-wide font-medium block mb-1.5" style={{ color: COLORS.inkSoft, letterSpacing: '0.06em' }}>
              Custom instructions <span style={{ textTransform: 'none', color: '#9AA3AE' }}>(printed on PDF and included in Excel)</span>
            </label>
            <textarea
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded text-sm"
              style={{ border: `1px solid ${COLORS.paperLine}`, fontFamily: FONT_SANS, color: COLORS.ink, resize: 'vertical' }}
            />
          </div>
          <div className="mb-5">
            <label className="text-xs uppercase tracking-wide font-medium block mb-1.5" style={{ color: COLORS.inkSoft, letterSpacing: '0.06em' }}>
              Terms &amp; conditions <span style={{ textTransform: 'none', color: '#9AA3AE' }}>(printed in the PDF footer)</span>
            </label>
            <textarea
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              rows={5}
              className="w-full px-3 py-2 rounded text-sm"
              style={{ border: `1px solid ${COLORS.paperLine}`, fontFamily: FONT_SANS, color: COLORS.ink, resize: 'vertical' }}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setShowPreview((s) => !s)}
              className="flex items-center gap-2 px-4 py-2.5 rounded text-sm font-medium"
              style={{ background: COLORS.navy, color: '#fff', fontFamily: FONT_SANS }}
            >
              {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
              {showPreview ? 'Hide preview' : 'Preview report'}
            </button>
            <button
              onClick={handleExcel}
              className="flex items-center gap-2 px-4 py-2.5 rounded text-sm font-medium"
              style={{ background: '#fff', color: COLORS.navy, border: `1px solid ${COLORS.navy}`, fontFamily: FONT_SANS }}
            >
              <FileSpreadsheet size={16} />
              Download Excel
            </button>
          </div>
        </div>

        {/* Always-visible schedule (screen only) */}
        {!showPreview && (
          <div className="rounded-lg p-6 mt-6" style={{ background: COLORS.card, border: `1px solid ${COLORS.paperLine}` }}>
            <h2 className="text-sm uppercase tracking-wide font-semibold mb-4" style={{ color: COLORS.navy, fontFamily: FONT_SANS, letterSpacing: '0.08em' }}>
              Amortization schedule
            </h2>
            <div style={{ maxHeight: 420, overflowY: 'auto' }}>
              <ScheduleTable schedule={schedule} printMode={false} />
            </div>
          </div>
        )}
      </main>

      {/* Live preview / passbook — kept OUTSIDE <main> so the no-print form
          is fully removed when printing while this report still prints */}
      {showPreview && (
        <div className="max-w-6xl mx-auto px-6 pb-8">
          <div className="rounded-lg overflow-hidden" style={{ border: `1px solid ${COLORS.paperLine}` }}>
            <div className="no-print flex items-center justify-between px-6 py-3" style={{ background: COLORS.navy }}>
              <span className="text-xs uppercase tracking-wide font-medium" style={{ color: '#A9B6C4', fontFamily: FONT_SANS, letterSpacing: '0.08em' }}>
                Document preview — edit fields above to update it live
              </span>
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 rounded text-sm font-medium"
                style={{ background: COLORS.brass, color: COLORS.navyDeep, fontFamily: FONT_SANS }}
              >
                <Printer size={15} />
                Download PDF
              </button>
            </div>
            <p className="px-6 pt-3 text-xs no-print" style={{ color: COLORS.inkSoft, fontFamily: FONT_SANS }}>
              "Download PDF" opens your browser's print dialog — choose <strong>Save as PDF</strong> as the destination.
            </p>

            <div id="report-print-area" className="px-8 py-8" style={{ background: '#fff' }}>
              {/* Letterhead */}
              <div className="mb-6 pb-4 flex items-start justify-between gap-4" style={{ borderBottom: `2px solid ${COLORS.navy}` }}>
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center rounded-full" style={{ width: 40, height: 40, background: COLORS.navy }}>
                    <Landmark size={22} color={COLORS.brass} />
                  </div>
                  <div>
                    <div className="text-2xl" style={{ fontFamily: FONT_SERIF, color: COLORS.navy, fontWeight: 700, lineHeight: 1.1 }}>
                      Village Development Service Trust
                    </div>
                    <div className="text-sm" style={{ fontFamily: FONT_SANS, color: COLORS.inkSoft }}>
                      Tiruvannamalai, 606603
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    border: `2px solid ${COLORS.brass}`,
                    color: COLORS.brassDeep,
                    padding: '6px 12px',
                    transform: 'rotate(3deg)',
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                    letterSpacing: '0.08em',
                    textAlign: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div style={{ fontWeight: 600 }}>FIRST DUE</div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    {formatDate(new Date(startDate + 'T00:00:00'))}
                  </div>
                </div>
              </div>

              <h3 className="text-lg mb-6" style={{ fontFamily: FONT_SERIF, color: COLORS.navy, fontWeight: 600 }}>
                Loan Repayment Schedule
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 pb-6" style={{ borderBottom: `1px solid ${COLORS.paperLine}` }}>
                <div>
                  <div className="text-xs uppercase mb-1" style={{ color: COLORS.inkSoft }}>Loan reference</div>
                  <div className="text-sm font-medium" style={{ fontFamily: FONT_MONO }}>{loanRef}</div>
                </div>
                <div>
                  <div className="text-xs uppercase mb-1" style={{ color: COLORS.inkSoft }}>Borrower</div>
                  <div className="text-sm font-medium">{borrowerName || '—'}</div>
                </div>
                <div>
                  <div className="text-xs uppercase mb-1" style={{ color: COLORS.inkSoft }}>Loan amount</div>
                  <div className="text-sm font-medium tabular-nums" style={{ fontFamily: FONT_MONO }}>{formatCurrency(loanAmount)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase mb-1" style={{ color: COLORS.inkSoft }}>Interest rate</div>
                  <div className="text-sm font-medium tabular-nums" style={{ fontFamily: FONT_MONO }}>
                    {rateMode === 'pm'
                      ? `${ratePM.toFixed(2)}% Per Month.`
                      : `${ratePA.toFixed(2)}% Per Annum.`}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div>
                  <div className="text-xs uppercase mb-1" style={{ color: COLORS.inkSoft }}>Monthly EMI</div>
                  <div className="text-lg font-semibold tabular-nums" style={{ fontFamily: FONT_MONO, color: COLORS.navy }}>{formatCurrency(emi)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase mb-1" style={{ color: COLORS.inkSoft }}>Total interest</div>
                  <div className="text-lg font-semibold tabular-nums" style={{ fontFamily: FONT_MONO, color: COLORS.interest }}>{formatCurrency(totalInterest)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase mb-1" style={{ color: COLORS.inkSoft }}>Total payment</div>
                  <div className="text-lg font-semibold tabular-nums" style={{ fontFamily: FONT_MONO, color: COLORS.navy }}>{formatCurrency(totalPayment)}</div>
                </div>
              </div>

              {customInstructions && (
                <div className="mb-6 p-4 text-sm" style={{ background: COLORS.paper, borderLeft: `3px solid ${COLORS.brass}`, fontFamily: FONT_SANS, color: COLORS.ink }}>
                  {customInstructions}
                </div>
              )}

              <ScheduleTable schedule={schedule} printMode={true} />

              {/* Footer: terms & conditions */}
              {terms && (
                <div className="mt-8 pt-4" style={{ borderTop: `1px solid ${COLORS.paperLine}`, breakInside: 'avoid' }}>
                  <div className="text-xs uppercase tracking-wide font-semibold mb-2" style={{ color: COLORS.navy, fontFamily: FONT_SANS, letterSpacing: '0.06em' }}>
                    Terms &amp; Conditions
                  </div>
                  <div className="text-xs" style={{ color: COLORS.inkSoft, fontFamily: FONT_SANS, whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                    {terms}
                  </div>
                </div>
              )}

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 mt-10" style={{ breakInside: 'avoid' }}>
                <div>
                  <div style={{ borderTop: `1px solid ${COLORS.ink}`, paddingTop: 6 }}>
                    <div className="text-sm font-semibold" style={{ fontFamily: FONT_SANS, color: COLORS.ink }}>{givenBy || '—'}</div>
                    <div className="text-xs uppercase tracking-wide" style={{ color: COLORS.inkSoft, letterSpacing: '0.06em' }}>Amount given by (signature)</div>
                  </div>
                </div>
                <div>
                  <div style={{ borderTop: `1px solid ${COLORS.ink}`, paddingTop: 6 }}>
                    <div className="text-sm font-semibold" style={{ fontFamily: FONT_SANS, color: COLORS.ink }}>{borrowerName || '—'}</div>
                    <div className="text-xs uppercase tracking-wide" style={{ color: COLORS.inkSoft, letterSpacing: '0.06em' }}>Amount taken by (signature)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
