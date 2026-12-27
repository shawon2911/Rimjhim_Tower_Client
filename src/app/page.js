"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, setAdminToken } from "@/lib/api";
import { formatBDT, getCurrentMonth, toBnNumber } from "@/lib/format";
import ExpenseModal from "@/components/ExpenseModal";
import PaymentModal from "@/components/PaymentModal";
import FlatManageModal from "@/components/FlatManageModal";
import AdvanceConfigModal from "@/components/AdvanceConfigModal";
import ExpenseList from "@/components/ExpenseList";
import PaymentList from "@/components/PaymentList";
import FlatEditModal from "@/components/FlatEditModal";

const TABS = [
  { id: "summary", label: "সারাংশ" },
  { id: "flats", label: "ফ্ল্যাট জমা" },
  { id: "expenses", label: "খরচ ও বিল" },
  { id: "advances", label: "অগ্রিম" },
];

function formatChargeBreakdown(flat, config) {
  const items =
    Array.isArray(flat?.breakdown) && flat.breakdown.length > 0
      ? flat.breakdown
      : Array.isArray(config?.chargeBreakdown) && config.chargeBreakdown.length > 0
        ? config.chargeBreakdown
        : null;

  if (items && items.length > 0) {
    return items
      .filter((item) => Number(item.amount) > 0)
      .map((item) => `${item.label} ${item.amount}`)
      .join(" + ");
  }

  const total = Number(flat?.charge ?? config?.defaultCharge ?? 0);
  return total > 0 ? `পানি ${total}` : "";
}

function formatMonthLabel(monthStr) {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return monthStr || "";
  const [y, m] = monthStr.split("-").map(Number);
  const monthsBn = [
    "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
  ];
  return `${monthsBn[m - 1] || ""} ${toBnNumber(y)}`;
}

function shiftMonth(monthStr, delta) {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return monthStr;
  const [y, m] = monthStr.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("summary");
  const [flatFilter, setFlatFilter] = useState("সব");
  const [expenseCategory, setExpenseCategory] = useState("সব");
  const [copiedTxId, setCopiedTxId] = useState("");
  const [previewReceipt, setPreviewReceipt] = useState(null); // { title, url } | null
  const [shareCopied, setShareCopied] = useState(false);

  const [month, setMonth] = useState("");
  const [summary, setSummary] = useState(null);
  const [config, setConfig] = useState(null);
  const [flats, setFlats] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isAdmin, setIsAdmin] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showFlatModal, setShowFlatModal] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [editingFlat, setEditingFlat] = useState(null);

  const [editingPayment, setEditingPayment] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);

  // for advance list 
  const [advanceModalTab, setAdvanceModalTab] = useState("advance");
  const [advances, setAdvances] = useState([]);
  const [advancesLoading, setAdvancesLoading] = useState(false);
  const [advanceHistory, setAdvanceHistory] = useState(false);
  const [settleAmounts, setSettleAmounts] = useState({});
  const [settlingId, setSettlingId] = useState(null);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMonth(getCurrentMonth());

    async function restoreSession() {
      try {
        const res = await api.me();
        if (active) setIsAdmin(Boolean(res?.ok));
      } catch {
        if (active) setIsAdmin(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const loadDashboard = useCallback(async (targetMonth) => {
    if (!targetMonth) return;
    try {
      const [summaryRes, configRes, flatsRes, paymentsRes, expensesRes] =
        await Promise.all([
          api.getSummary(targetMonth),
          api.getConfig(),
          api.getFlats().catch(() => ({ flats: [] })),
          api.getPayments(targetMonth).catch(() => ({ payments: [] })),
          api.getExpenses(targetMonth).catch(() => ({ expenses: [] })),
        ]);

      setSummary(summaryRes);
      setConfig(configRes.config || null);
      setFlats(
        flatsRes.flats?.length ? flatsRes.flats : summaryRes.flatRows || []
      );
      setPayments(paymentsRes.payments || []);
      setExpenses(expensesRes.expenses || []);
      setError("");
    } catch (err) {
      setError(err.message || "ড্যাশবোর্ড লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!month) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard(month);
  }, [month, loadDashboard]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await api.login({ username, password });
      setAdminToken(res.token);
      setIsAdmin(true);
      setShowLoginModal(false);
      setUsername("");
      setPassword("");
      setLoading(true);
      await loadDashboard(month);
    } catch (err) {
      setLoginError(err.message || "লগইন ব্যর্থ হয়েছে");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // ignore logout network error
    }
    setAdminToken(null);
    setIsAdmin(false);
    setLoading(true);
    loadDashboard(month);
  }

  async function handleShareSummary() {
    const building = summary?.buildingName || config?.buildingName || "রিমঝিম টাওয়ার";
    const dueList = summary?.dueFlats || [];
    const lines = [
      `${building} — ${formatMonthLabel(month)} হিসাব`,
      `হাতে অবশিষ্ট: ${formatBDT(summary?.balanceInHand ?? 0)}`,
      `আগের জের: ${formatBDT(summary?.carryForward ?? 0)}`,
      `মোট জমা: ${formatBDT(summary?.totalCollected ?? 0)}`,
      `মোট খরচ: ${formatBDT(summary?.totalExpenses ?? 0)}`,
      `অগ্রিম বাকি: ${formatBDT(summary?.advanceRemaining ?? 0)}`,
      dueList.length
        ? `বাকি (${toBnNumber(dueList.length)}): ${dueList
            .map((f) => `${f.place} ${formatBDT(f.due)}`)
            .join(", ")}`
        : "বাকি: নেই",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  }

  async function handleCopyTxId(txId) {
  if (!txId) return;
  try {
    await navigator.clipboard.writeText(txId);
    setCopiedTxId(txId);
    setTimeout(() => setCopiedTxId(""), 1800);
  } catch {
    // ignore clipboard error
  }
}

// function getReceiptUrl(expense) {
//   return (
//     expense?.receiptUrl ||
//     expense?.receiptImage ||
//     expense?.imageUrl ||
//     expense?.image ||
//     expense?.proofUrl ||
//     ""
//   );
// }

function getCategoryName(cat) {
  if (typeof cat === "string") return cat.trim();
  if (cat && typeof cat === "object") {
    return String(cat.name ?? cat.label ?? cat.title ?? "").trim();
  }
  return "";
}

function isCategoryActive(cat) {
  if (cat && typeof cat === "object" && "on" in cat) {
    return Boolean(cat.on);
  }
  return true;
}

// admin khoroch delete korte parbe
async function handleDeleteExpense(id) {
  if (!confirm("এই খরচটি ডিলিট করতে চান?")) return;
  try {
    await api.deleteExpense(id);
    await loadDashboard(month);
  } catch (err) {
    setError(err.message || "খরচ ডিলিট করা যায়নি");
  }
}

// advance list dekhanor jonno start
async function loadAdvances() {
  setAdvancesLoading(true);
  try {
    const res = await api.getAdvances();
    setAdvances(res.advances || []);
  } catch (err) {
    setError(err.message || "অগ্রিম তালিকা লোড করা যায়নি");
  } finally {
    setAdvancesLoading(false);
  }
}

async function handleSettleAdvance(id, remaining) {
  const val = Number(settleAmounts[id]);
  if (!val || val <= 0) {
    setError("সমন্বয়ের সঠিক টাকা লিখুন");
    return;
  }
  if (val > remaining) {
    setError(`বাকি টাকার (${formatBDT(remaining)}) চেয়ে বেশি সমন্বয় করা যাবে না`);
    return;
  }
  setError("");
  setSettlingId(id);
  try {
    await api.settleAdvance(id, val);
    setSettleAmounts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    await Promise.all([loadAdvances(), loadDashboard(month)]);
  } catch (err) {
    setError(err.message || "অগ্রিম সমন্বয় করা যায়নি");
  } finally {
    setSettlingId(null);
  }
}

useEffect(() => {
  if (activeTab === "advances") {
     // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAdvances();
  }
}, [activeTab]);
// advance list dekhanor jonno end


  const balanceInHand = Number(summary?.balanceInHand ?? 0);
  const dueFlats = useMemo(() => summary?.dueFlats || [], [summary]);

  return (
    <div className="min-h-dvh bg-[#F1F5F9] text-slate-900 flex justify-center">
  <div className="w-full max-w-md min-h-dvh bg-[#F8FAFC] flex flex-col relative shadow-sm border-x border-slate-200/70">
    {/* Top Fixed Header */}
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 pt-3.5 pb-3 space-y-2.5">
      {/* Building Title & Auth */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F766E]/10 text-[#0F766E] text-sm font-bold">
            🏠
          </span>
          <h1 className="text-[17px] font-bold tracking-tight text-slate-900 truncate">
            {summary?.buildingName || config?.buildingName || "রিমঝিম টাওয়ার"}
          </h1>
          {isAdmin && (
            <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
              অ্যাডমিন
            </span>
          )}
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={handleLogout}
            className="shrink-0 rounded-full border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-100 active:scale-95"
          >
            লগআউট
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowLoginModal(true)}
            className="shrink-0 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-95"
          >
            <span>🔒</span>
            <span>লগইন</span>
          </button>
        )}
      </div>

      {/* Month Selector */}
      <div className="flex items-center justify-between rounded-xl bg-slate-100/80 border border-slate-200/70 px-1.5 py-1">
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setMonth((prev) => shiftMonth(prev, -1));
          }}
          aria-label="আগের মাস"
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs border border-slate-200/60 transition hover:bg-slate-50 active:scale-95"
        >
          ‹
        </button>

        <span className="text-sm font-bold text-slate-900 tracking-wide">
          {formatMonthLabel(month)}
        </span>

        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setMonth((prev) => shiftMonth(prev, 1));
          }}
          aria-label="পরের মাস"
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs border border-slate-200/60 transition hover:bg-slate-50 active:scale-95"
        >
          ›
        </button>
      </div>

      {/* Admin Quick Action Bar (only when logged in) */}
      {isAdmin && (
        <div className="grid grid-cols-4 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => {
              setEditingPayment(null);
              setShowPaymentModal(true);
            }}
            className="rounded-xl bg-[#0F766E] px-2 py-2 text-[11px] font-semibold text-white shadow-xs transition hover:bg-[#0d645d] active:scale-[0.98]"
          >
            + জমা
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingExpense(null);
              setShowExpenseModal(true);
            }}
            className="rounded-xl bg-slate-900 px-2 py-2 text-[11px] font-semibold text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.98]"
          >
            + খরচ
          </button>

          <button
            type="button"
            onClick={() => setShowFlatModal(true)}
            className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
          >
            ফ্ল্যাট
          </button>

          <button
            type="button"
            onClick={() => {
              setAdvanceModalTab("config");
              setShowAdvanceModal(true);
            }}
            className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
          >
            সেটিংস
          </button>
        </div>
      )}
    </header>

        {/* Scrollable Middle Content */}
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-24 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          {activeTab === "summary" && (
            <>
              {/* 1. Hero Metric Card */}
              <div
                className={`rounded-2xl p-5 text-white ${
                  balanceInHand >= 0 ? "bg-[#047857]" : "bg-[#E11D48]"
                }`}
              >
                <p className="text-xs text-white/90 mb-1">হাতে অবশিষ্ট</p>
                <p className="text-3xl font-extrabold">
                  {loading ? "..." : formatBDT(balanceInHand)}
                </p>
              </div>

              {/* 2-5. 4 Metric Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5">
                  <p className="text-[11px] text-slate-500 mb-1">
                    আগের মাসের অবশিষ্ট (জের)
                  </p>
                  <p className="text-xl font-extrabold text-slate-900">
                    {loading ? "..." : formatBDT(summary?.carryForward ?? 0)}
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5">
                  <p className="text-[11px] text-slate-500 mb-1">
                    এই মাসে মোট জমা
                  </p>
                  <p className="text-xl font-extrabold text-[#059669]">
                    {loading ? "..." : formatBDT(summary?.totalCollected ?? 0)}
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5">
                  <p className="text-[11px] text-slate-500 mb-1">
                    এই মাসে মোট খরচ
                  </p>
                  <p className="text-xl font-extrabold text-[#E11D48]">
                    {loading ? "..." : formatBDT(summary?.totalExpenses ?? 0)}
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5">
                  <p className="text-[11px] text-slate-500 mb-1">
                    ফ্ল্যাট থেকে নেওয়া অগ্রিম বাকি
                  </p>
                  <p className="text-xl font-extrabold text-[#D97706]">
                    {loading ? "..." : formatBDT(summary?.advanceRemaining ?? 0)}
                  </p>
                </div>
              </div>

              {/* Share Button */}
              <button
                type="button"
                onClick={handleShareSummary}
                className="w-full rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-sm py-3.5 px-4 transition"
              >
                {shareCopied
                  ? "হিসাব কপি হয়েছে ✓"
                  : "মাসিক হিসাব কপি / শেয়ার করুন"}
              </button>

              {/* Due Flats List */}
              <section className="rounded-2xl bg-white border border-slate-200/80 p-4">
                <h2 className="text-sm font-bold text-slate-900 mb-2.5">
                  যাদের বাকি আছে ({toBnNumber(dueFlats.length)})
                </h2>

                {loading ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    লোড হচ্ছে...
                  </p>
                ) : dueFlats.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    এই মাসে কারও বাকি নেই
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {dueFlats.map((flat) => (
                      <div
                        key={flat._id || flat.place}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <p className="text-sm text-slate-800">
                          {flat.place}
                          {flat.owner ? ` (${flat.owner})` : ""}
                        </p>
                        <span className="text-sm font-bold text-[#E11D48] shrink-0">
                          {formatBDT(flat.due)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

         {activeTab === "flats" && (
            <section className="space-y-3">
              {/* Filter Chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {["সব", "পরিশোধিত", "আংশিক পরিশোধিত", "বাকি"].map((status) => {
                  const active = flatFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setFlatFilter(status)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                        active
                          ? "bg-[#0F766E] text-white border-[#0F766E]"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>

              {loading ? (
                <p className="text-sm text-slate-500 py-8 text-center">লোড হচ্ছে...</p>
              ) : (
                <div className="space-y-2.5">
                  {(summary?.flatRows || [])
                    .filter((flat) => (flatFilter === "সব" ? true : flat.status === flatFilter))
                    .map((flat) => {
                      const breakdownText = formatChargeBreakdown(flat, config);
                      const lastPay = flat.lastPayment;
                      const badgeClass =
                        flat.status === "পরিশোধিত"
                          ? "bg-emerald-100/80 text-[#047857]"
                          : flat.status === "আংশিক পরিশোধিত"
                            ? "bg-amber-100/90 text-[#B45309]"
                            : "bg-rose-100/90 text-[#E11D48]";

                      return (
                        <div
                          key={flat._id || flat.place}
                          className="rounded-2xl bg-white border border-slate-200/90 px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                        >
                          <div className="flex items-start justify-between gap-3">
                            {/* Left: Flat info + breakdown */}
                            <div className="min-w-0">
                              <h3 className="text-[15px] font-bold text-slate-900">
                                {flat.place}
                                {flat.owner ? ` (${flat.owner})` : ""}
                              </h3>

                              {breakdownText && (
                                <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                                  {breakdownText}
                                </p>
                              )}

                              {(lastPay?.date || lastPay?.payer || lastPay?.note) && (
                                <p className="text-[11px] text-slate-500 mt-1">
                                  {lastPay?.date ? `${lastPay.date}` : ""}
                                  {/* {lastPay?.payer ? `, দিয়েছেন: ${lastPay.payer}` : ""} */}
                                  {lastPay?.note ? ` (${lastPay.note})` : ""}
                                </p>
                              )}

                              {isAdmin && flat.phone && (
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  ফোন: {flat.phone}
                                </p>
                              )}
                            </div>

                            {/* Right: Amount on top, status badge right below */}
                            <div className="shrink-0 text-right space-y-1">
                              <p className="text-[13px] font-bold text-slate-900 tabular-nums">
                                {formatBDT(flat.paid)} / {formatBDT(flat.charge)}
                              </p>
                              <span
                                className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${badgeClass}`}
                              >
                                {flat.status}
                                {flat.due > 0 ? ` (${formatBDT(flat.due)})` : ""}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>   
              )}
              {isAdmin && (
                <div className="pt-2">
                  <PaymentList
                    payments={payments}
                    isAdmin={isAdmin}
                    onEdit={(payment) => {
                      setEditingPayment(payment);
                      setShowPaymentModal(true);
                    }}
                    onDeleted={() => loadDashboard(month)}
                  />
                </div>
              )}
            </section>
          )}


         {activeTab === "expenses" && (
            <section className="space-y-3">
              {/* Fixed 3 Category Filter Chips + সব */}
              {(() => {
                const categoryList = [
                  "সব",
                  "প্রিপেইড মিটার রিচার্জ",
                  "ঢাকা ওয়াসা বিল",
                  "বিল্ডিং সার্ভিসিং / মেরামত",
                ];

                return (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1.5">
                    {categoryList.map((cat) => {
                      const active = expenseCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setExpenseCategory(cat)}
                          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                            active
                              ? "bg-[#0F766E] text-white border-[#0F766E]"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {loading ? (
                <p className="text-sm text-slate-500 py-8 text-center">লোড হচ্ছে...</p>
              ) : (
                <div className="space-y-3">
                  {expenses
                    .filter((exp) =>
                      expenseCategory === "সব"
                        ? true
                        : (getCategoryName(exp.category) || "অন্যান্য") === expenseCategory
                    )
                    .map((exp) => {
                      const categoryName = getCategoryName(exp.category) || "অন্যান্য";
                      const txId = exp.txid || exp.transactionId || exp.trxId || "";
                      const receiptUrl = exp.receiptImage || exp.receiptUrl || exp.imageUrl || exp.image || "";
                      const method = exp.paymentMethod || exp.method || "";

                      return (
                        <div
                          key={exp._id || `${exp.title}-${exp.date}`}
                          className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-block rounded-full bg-emerald-50 text-[#047857] px-2.5 py-0.5 text-[11px] font-semibold">
                              {categoryName}
                            </span>

                            {isAdmin && (
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingExpense(exp);
                                    setShowExpenseModal(true);
                                  }}
                                  className="text-xs font-semibold text-[#0F766E] hover:underline"
                                >
                                  এডিট
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExpense(exp._id)}
                                  className="text-xs font-semibold text-rose-600 hover:underline"
                                >
                                  ডিলিট
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-[15px] font-bold text-slate-900">
                              {exp.title || exp.note || "খরচ"}
                            </h3>
                            <span className="text-[15px] font-extrabold text-slate-900 shrink-0 tabular-nums">
                              {formatBDT(exp.amount)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span>{exp.date || ""}</span>
                            {method && (
                              <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[11px] font-medium">
                                {method}
                              </span>
                            )}
                          </div>

                          {txId && (
                            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                              <p className="text-xs text-slate-600 truncate">
                                TxID:{" "}
                                <span className="font-bold text-slate-600">{txId}</span>
                              </p>
                              <button
                                type="button"
                                onClick={() => handleCopyTxId(txId)}
                                className="text-xs font-bold text-[#0F766E] shrink-0"
                              >
                                {copiedTxId === txId ? "কপি হয়েছে ✓" : "কপি"}
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={!receiptUrl}
                            onClick={() =>
                              setPreviewReceipt({
                                title: exp.title || categoryName || "বিলের ছবি",
                                url: receiptUrl,
                              })
                            }
                            className={`w-full rounded-xl border py-2.5 text-sm font-semibold transition ${
                              receiptUrl
                                ? "border-[#0F766E] bg-[#0F766E] text-white hover:bg-emerald-50/60"
                                : "border-slate-200 text-slate-400 cursor-not-allowed"
                            }`}
                          >
                            {receiptUrl ? "বিলের ছবি দেখুন" : "বিলের ছবি নেই"}
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          )}

          {activeTab === "advances" && (() => {
            const activeAdvances = advances.filter(
              (adv) => Number(adv.amount || 0) - Number(adv.settled || 0) > 0
            );
            const settledAdvances = advances.filter(
              (adv) => Number(adv.amount || 0) - Number(adv.settled || 0) <= 0
            );
            const totalActiveAdvance = activeAdvances.reduce(
                (sum, adv) =>
                  sum + Math.max(0, Number(adv.amount || 0) - Number(adv.settled || 0)),
                0
              );

              const totalSettledAdvance = settledAdvances.reduce(
                (sum, adv) => sum + Number(adv.settled || 0),
                0
              );
            const displayedAdvances = advanceHistory ? settledAdvances : activeAdvances;

            return (
              <section className="space-y-3">
                {/* Opening Balance & Action */}
                <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex items-center justify-between gap-2">
                 <div className="space-y-1">
                      <p className="text-xs text-slate-500">মোট সক্রিয় অগ্রিম</p>
                      <p className="text-lg font-extrabold text-[#047857] tabular-nums">
                        {formatBDT(totalActiveAdvance)}
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        সমন্বিত: {formatBDT(totalSettledAdvance)} • সক্রিয়: {activeAdvances.length}টি
                      </p>
                    </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdvanceModalTab("advance");
                        setShowAdvanceModal(true);
                      }}
                      className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      + অগ্রিম যোগ
                    </button>
                  )}
                </div>

                {/* Filter Chips */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAdvanceHistory(false)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                      !advanceHistory
                        ? "bg-[#0F766E] text-white border-[#0F766E]"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                  >
                    সক্রিয় ({activeAdvances.length})
                  </button>
                  
                  {isAdmin && (
                    <button
                    type="button"
                    onClick={() => setAdvanceHistory(true)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                      advanceHistory
                        ? "bg-[#0F766E] text-white border-[#0F766E]"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                  >
                    সম্পন্ন হিস্ট্রি ({settledAdvances.length})
                  </button>
                  )}
                </div>

                {/* Advance List */}
                {advancesLoading ? (
                  <p className="text-sm text-slate-500 py-8 text-center">লোড হচ্ছে...</p>
                ) : displayedAdvances.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-slate-200/90 p-6 text-center text-xs text-slate-500">
                    {advanceHistory
                      ? "কোনো সম্পন্ন অগ্রিম হিস্ট্রি নেই।"
                      : "কোনো সক্রিয় অগ্রিম রেকর্ড নেই।"}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {displayedAdvances.map((adv) => {
                      const remaining = Math.max(
                        0,
                        Number(adv.amount || 0) - Number(adv.settled || 0)
                      );
                      return (
                        <div
                          key={adv._id}
                          className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-[15px] font-bold text-slate-900">
                                {adv.flatPlace || adv.flatLabel || "অগ্রিম"}
                              </h3>
                              <p className="text-xs text-slate-500 mt-0.5">
                                মোট: {formatBDT(adv.amount || 0)}
                                {adv.settled ? ` • সমন্বিত: ${formatBDT(adv.settled)}` : ""}
                                {adv.date ? ` • ${adv.date}` : ""}
                                {adv.note ? ` • ${adv.note}` : ""}
                              </p>
                            </div>
                            <span className="rounded-full bg-emerald-50 text-[#047857] px-2.5 py-1 text-xs font-bold shrink-0 tabular-nums">
                              বাকি: {formatBDT(remaining)}
                            </span>
                          </div>

                          {isAdmin && remaining > 0 && (
                            <div className="flex gap-2 pt-1">
                              <input
                                type="number"
                                min="1"
                                max={remaining}
                                placeholder="সমন্বয় টাকা"
                                value={settleAmounts[adv._id] ?? ""}
                                onChange={(e) =>
                                  setSettleAmounts((prev) => ({
                                    ...prev,
                                    [adv._id]: e.target.value,
                                  }))
                                }
                                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                              />
                              <button
                                type="button"
                                disabled={settlingId === adv._id}
                                onClick={() => handleSettleAdvance(adv._id, remaining)}
                                className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                              >
                                {settlingId === adv._id ? "হচ্ছে..." : "সমন্বয় করুন"}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })()}

        </main>

        {/* Fixed Bottom Navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-white border-t border-slate-200 grid grid-cols-4">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 text-xs font-semibold text-center border-t-[3px] transition ${
                  active
                    ? "border-[#047857] text-[#047857]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Modals (unchanged functionality) */}
      <ExpenseModal
        isOpen={showExpenseModal}
        onClose={() => {
          setShowExpenseModal(false);
          setEditingExpense(null);
        }}
        categories={config?.categories || []}
        defaultMonth={month}
        expense={editingExpense}
        onSuccess={() => loadDashboard(month)}
      />
      <PaymentModal
         payment={editingPayment}
        isOpen={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setEditingPayment(null);
        }}
        flats={flats}
        defaultMonth={month}
        onSuccess={() => loadDashboard(month)}
      />
      <FlatManageModal
        isOpen={showFlatModal}
        onClose={() => setShowFlatModal(false)}
        flats={flats}
        isAdmin={isAdmin}
        onEditFlat={(flat) => {
          setShowFlatModal(false);
          setEditingFlat(flat);
        }}
        onSuccess={() => loadDashboard(month)}
      />
      <AdvanceConfigModal
        isOpen={showAdvanceModal}
        onClose={() => setShowAdvanceModal(false)}
        config={config}
        flats={flats}
        initialTab={advanceModalTab}
        onSuccess={() => loadDashboard(month)}
      />
      <FlatEditModal
        isOpen={Boolean(editingFlat)}
        flat={editingFlat}
        onClose={() => setEditingFlat(null)}
       onSuccess={async () => {
          await Promise.all([loadAdvances(), loadDashboard(month)]);
        }}
      />

      {showLoginModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-3">
            <form
              onSubmit={handleLogin}
              className="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl space-y-4"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] text-sm">
                    🔒
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 leading-tight">
                      অ্যাডমিন লগইন
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      জমা, খরচ ও অগ্রিম পরিচালনার জন্য
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  বন্ধ
                </button>
              </div>

              {/* Error */}
              {loginError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {loginError}
                </div>
              )}

              {/* Inputs */}
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    ইউজারনেম
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="ইউজারনেম লিখুন"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    পাসওয়ার্ড
                  </label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="পাসওয়ার্ড লিখুন"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full rounded-xl bg-[#0F766E] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0d645d] active:scale-[0.99] disabled:opacity-60"
              >
                {loggingIn ? "লগইন হচ্ছে..." : "লগইন"}
              </button>
            </form>
          </div>
        )}

      {previewReceipt && (
          <div
            className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4"
            onClick={() => setPreviewReceipt(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-3 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {previewReceipt.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setPreviewReceipt(null)}
                  className="text-xs font-semibold text-slate-600 px-2 py-1 rounded-lg bg-slate-100"
                >
                  বন্ধ
                </button>
              </div>
              <img
                src={previewReceipt.url}
                alt={previewReceipt.title}
                className="w-full max-h-[75dvh] object-contain rounded-xl bg-slate-50"
              />
            </div>
          </div>
        )}
    </div>
  );
}