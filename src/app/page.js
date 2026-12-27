"use client";

import { useCallback, useEffect, useState } from "react";
import { api, getAdminToken, setAdminToken } from "@/lib/api";
import { formatBDT, getCurrentMonth, toBnNumber } from "@/lib/format";
import ExpenseModal from "@/components/ExpenseModal";
import PaymentModal from "@/components/PaymentModal";
import FlatManageModal from "@/components/FlatManageModal";
import AdvanceConfigModal from "@/components/AdvanceConfigModal";
import ExpenseList from "@/components/ExpenseList";
import PaymentList from "@/components/PaymentList";
import FlatEditModal from "@/components/FlatEditModal";

// flat hisab breakdown
function formatChargeBreakdown(flat, config) {
  const items = Array.isArray(flat?.breakdown) && flat.breakdown.length > 0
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

  // Fallback: শুধু মোট চার্জ থাকলে (যেমন ৫০০ হলে "পানি ৫০০")
  const total = Number(flat?.charge ?? config?.defaultCharge ?? 0);
  return total > 0 ? `পানি ${total}` : "";
  // console.log("inside from fn");
  
}

export default function HomePage() {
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

  const cards = [
    { label: "পূর্বের জের", value: summary?.carryForward ?? 0 },
    { label: "মোট আদায়", value: summary?.totalCollected ?? 0 },
    { label: "মোট খরচ", value: summary?.totalExpenses ?? 0 },
    { label: "হাতে আছে", value: summary?.balanceInHand ?? 0 },
  ];

 

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
          <div>
            <h1 className="text-xl font-bold">
              {summary?.buildingName || config?.buildingName || "রিমঝিম টাওয়ার"}
            </h1>
            <p className="text-xs text-slate-500">
              সার্ভিস চার্জ ও বিল্ডিং খরচ হিসাব
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => {
                setLoading(true);
                setMonth(e.target.value);
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50"
            />

            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(true)}
                  className="rounded-xl bg-emerald-700 px-3 py-2 text-sm font-medium text-white"
                >
                  + জমা নিন
                </button>
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(true)}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white"
                >
                  + খরচ যোগ
                </button>
                <button
                  type="button"
                  onClick={() => setShowFlatModal(true)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                >
                  ফ্ল্যাট
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdvanceModal(true)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                >
                  অগ্রিম/সেটিংস
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-rose-200 px-3 py-2 text-sm text-rose-700"
                >
                  লগআউট
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-medium text-white"
              >
                অ্যাডমিন লগইন
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100"
            >
              <p className="text-xs text-slate-500">{card.label}</p>
              <p className="mt-1 text-lg font-bold">
                {loading ? "..." : formatBDT(card.value)}
              </p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-3">
  <div className="flex items-center justify-between">
    <h2 className="text-base font-semibold">ফ্ল্যাট ভিত্তিক হিসাব</h2>
    <span className="text-xs text-slate-500">
      বাকি: {toBnNumber(summary?.dueFlats?.length ?? 0)} টি
    </span>
  </div>

  {loading ? (
    <p className="text-sm text-slate-500 py-6 text-center">লোড হচ্ছে...</p>
  ) : (
    <div className="divide-y divide-slate-100">
      {(summary?.flatRows || []).map((flat) => {
        const breakdownText = formatChargeBreakdown(flat, config);
        // console.log("breakdown test", breakdownText);  
        

        return (
          <div
            key={flat._id}
            className="py-3 flex flex-wrap items-center justify-between gap-2"
          >
            <div>
              <p className="font-medium text-sm">{flat.place}</p>
              <p className="text-xs text-slate-500">
                মালিক: {flat.owner}
                {isAdmin && flat.phone ? ` • ${flat.phone}` : ""}
              </p>
              {breakdownText && (
                <p className="text-[11px] text-slate-400 leading-snug">
                  {breakdownText}
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-sm font-semibold">
                জমা: {formatBDT(flat.paid)} / {formatBDT(flat.charge)}
              </p>
              <span
                className={`inline-block text-xs px-2 py-0.5 rounded-full ${
                  flat.status === "পরিশোধিত"
                    ? "bg-emerald-50 text-emerald-700"
                    : flat.status === "আংশিক পরিশোধিত"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {flat.status}
                {flat.due > 0 ? ` (${formatBDT(flat.due)})` : ""}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  )}
</section>


        <PaymentList
          payments={payments}
          isAdmin={isAdmin}
          onDeleted={() => loadDashboard(month)}
        />

        <ExpenseList
          expenses={expenses}
          isAdmin={isAdmin}
          onDeleted={() => loadDashboard(month)}
        />
      </div>

      <ExpenseModal
        isOpen={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        categories={config?.categories || []}
        defaultMonth={month}
        onSuccess={() => loadDashboard(month)}
      />

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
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
        onSuccess={() => loadDashboard(month)}
      />

      <FlatEditModal
          isOpen={Boolean(editingFlat)}
          flat={editingFlat}
          onClose={() => setEditingFlat(null)}
          onSuccess={() => loadDashboard(month)}
        />

      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3">
          <form
            onSubmit={handleLogin}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">অ্যাডমিন লগইন</h2>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="text-sm text-slate-500"
              >
                বন্ধ
              </button>
            </div>

            {loginError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {loginError}
              </p>
            )}

            <input
              type="text"
              required
              placeholder="ইউজারনেম"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              placeholder="পাসওয়ার্ড"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {loggingIn ? "লগইন হচ্ছে..." : "লগইন"}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}