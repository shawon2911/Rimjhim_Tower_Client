import React, { useState } from "react";

const TABS = [
  { id: "summary", label: "সারাংশ" },
  { id: "flats", label: "ফ্ল্যাট জমা" },
  { id: "expenses", label: "খরচ ও বিল" },
  { id: "advances", label: "অগ্রিম" },
];

export default function BuildingTrackerShell({
  buildingName = "শান্তি নিবাস",
  monthLabel = "ডিসেম্বর ২০২৬",
  onPrevMonth,
  onNextMonth,
  isAdmin = false,
  onAdminClick,
  summary, // { balanceInHand, carryForward, totalCollected, totalExpenses, advanceRemaining, dueFlats }
  formatBDT = (n) => `৳${Number(n || 0).toLocaleString("bn-BD")}`,
  onShareSummary,
  activeTab,
  setActiveTab,
  children,
}) {
  const isPositive = Number(summary?.balanceInHand || 0) >= 0;
  const dueFlats = summary?.dueFlats || [];

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900 flex justify-center">
      <div className="w-full max-w-md min-h-dvh bg-white flex flex-col relative shadow-sm">
        {/* Fixed Top Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-100 px-4 pt-3 pb-2.5">
          <div className="flex items-center justify-between mb-2.5">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              {buildingName}
            </h1>
            <button
              type="button"
              onClick={onAdminClick}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <span>🔒</span>
              <span>{isAdmin ? "অ্যাডমিন চালু" : "অ্যাডমিন লগইন"}</span>
            </button>
          </div>

          {/* Month Selector */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label="আগের মাস"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/60"
            >
              ‹
            </button>
            <span className="text-sm font-bold text-slate-900">{monthLabel}</span>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label="পরের মাস"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/60"
            >
              ›
            </button>
          </div>
        </header>

        {/* Scrollable Middle Content */}
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-24 space-y-4">
          {activeTab === "summary" ? (
            <>
              {/* Hero Metric Card */}
              <div
                className={`rounded-2xl p-5 text-white shadow-sm ${
                  isPositive ? "bg-[#047857]" : "bg-[#E11D48]"
                }`}
              >
                <p className="text-xs font-medium text-white/90 mb-1">
                  হাতে অবশিষ্ট
                </p>
                <p className="text-3xl font-extrabold tracking-tight">
                  {formatBDT(summary?.balanceInHand)}
                </p>
              </div>

              {/* 4 Metric Cards (2x2 Grid) */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <p className="text-[11px] text-slate-500 mb-1">
                    আগের মাসের অবশিষ্ট (জের)
                  </p>
                  <p className="text-xl font-extrabold text-slate-900">
                    {formatBDT(summary?.carryForward)}
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <p className="text-[11px] text-slate-500 mb-1">
                    এই মাসে মোট জমা
                  </p>
                  <p className="text-xl font-extrabold text-[#059669]">
                    {formatBDT(summary?.totalCollected)}
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <p className="text-[11px] text-slate-500 mb-1">
                    এই মাসে মোট খরচ
                  </p>
                  <p className="text-xl font-extrabold text-[#E11D48]">
                    {formatBDT(summary?.totalExpenses)}
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <p className="text-[11px] text-slate-500 mb-1">
                    ফ্ল্যাট থেকে নেওয়া অগ্রিম বাকি
                  </p>
                  <p className="text-xl font-extrabold text-[#D97706]">
                    {formatBDT(summary?.advanceRemaining)}
                  </p>
                </div>
              </div>

              {/* Share / Copy Button */}
              <button
                type="button"
                onClick={onShareSummary}
                className="w-full rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.99] text-white font-semibold text-sm py-3.5 px-4 transition"
              >
                মাসিক হিসাব কপি / শেয়ার করুন
              </button>

              {/* Due Flats List */}
              <section className="rounded-2xl bg-white border border-slate-200/80 p-4">
                <h2 className="text-sm font-bold text-slate-900 mb-3">
                  যাদের বাকি আছে ({dueFlats.length})
                </h2>

                {dueFlats.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">
                    এই মাসে কারও বাকি নেই
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {dueFlats.map((flat) => (
                      <div
                        key={flat._id || flat.id || flat.place}
                        className="py-2.5 flex items-center justify-between gap-3"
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
          ) : (
            children
          )}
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
    </div>
  );
}