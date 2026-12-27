"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { uploadReceiptToImgBB } from "@/lib/uploadReceipt";

const METHODS = ["নগদ", "বিকাশ", "ব্যাংক", "অন্যান্য"];
const OTHER_VALUE = "__OTHER__";

export default function ExpenseModal({
  isOpen,
  onClose,
  categories = [],
  defaultMonth,
  expense = null,
  onSuccess,
}) {
  const isEdit = Boolean(expense?._id);

  const activeCategories = useMemo(
  () => categories.filter((c) => c.on !== false),
  [categories]
);
  const fallbackCategory =
    activeCategories[0]?.name || "প্রিপেইড মিটার রিচার্জ";

  const [category, setCategory] = useState(fallbackCategory);
  const [customCategory, setCustomCategory] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(`${defaultMonth || "2026-12"}-01`);
  const [method, setMethod] = useState("নগদ");
  const [txid, setTxid] = useState("");
  const [existingReceipt, setExistingReceipt] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError("");
    setReceiptFile(null);

    if (isEdit) {
      const catName = expense.category || fallbackCategory;
      const existsInList = activeCategories.some((c) => c.name === catName);
      if (existsInList || catName === "প্রিপেইড মিটার রিচার্জ") {
        setCategory(catName);
        setCustomCategory("");
      } else {
        setCategory(OTHER_VALUE);
        setCustomCategory(catName);
      }
      setTitle(expense.title || "");
      setAmount(String(expense.amount ?? ""));
      setDate(expense.date || `${defaultMonth || "2026-12"}-01`);
      setMethod(expense.method || expense.paymentMethod || "নগদ");
      setTxid(expense.txid || expense.txId || "");
      setExistingReceipt(expense.receiptImage || expense.receiptUrl || "");
      return;
    }

    setCategory(fallbackCategory);
    setCustomCategory("");
    setTitle("");
    setAmount("");
    setDate(`${defaultMonth || "2026-12"}-01`);
    setMethod("নগদ");
    setTxid("");
    setExistingReceipt("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isEdit, expense?._id, defaultMonth, fallbackCategory]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const isOther = category === OTHER_VALUE;
    const finalCategory = isOther ? customCategory.trim() : category.trim();

    if (!finalCategory) {
      setError("ক্যাটাগরির নাম লিখুন");
      return;
    }

    setSubmitting(true);

    try {
      const receiptUrl = receiptFile
        ? await uploadReceiptToImgBB(receiptFile)
        : existingReceipt;

      const payload = {
        category: finalCategory,
        title: title.trim(),
        amount: Number(amount),
        date,
        method,
        txid: txid.trim(),
        receiptImage: receiptUrl,
      };

      if (isEdit) {
        await api.updateExpense(expense._id, payload);
      } else {
        await api.createExpense(payload);
      }

      onSuccess?.();
      onClose?.();
    } catch (err) {
      setError(err.message || "খরচ সেভ করা যায়নি");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-3">
  <form
    onSubmit={handleSubmit}
    className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl space-y-3.5"
  >
    {/* Header */}
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] text-sm">
          {isEdit ? "✏️" : "🧾"}
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
            {isEdit ? "খরচ এডিট করুন" : "নতুন খরচ যোগ করুন"}
          </h2>
          <p className="text-[11px] text-slate-500">
            {isEdit ? "বিদ্যমান খরচের তথ্য আপডেট" : "বিল, মেইনটেন্যান্স বা কেনাকাটার হিসাব"}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
      >
        বন্ধ
      </button>
    </div>

    {/* Error */}
    {error && (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
        {error}
      </div>
    )}

    {/* Category */}
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
        ক্যাটাগরি
      </label>
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
      >
        {activeCategories.length > 0 ? (
          activeCategories.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))
        ) : (
          <option value="প্রিপেইড মিটার রিচার্জ">প্রিপেইড মিটার রিচার্জ</option>
        )}
        <option value={OTHER_VALUE}>অন্যান্য</option>
      </select>
    </div>

    {category === OTHER_VALUE && (
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          নতুন ক্যাটাগরি *
        </label>
        <input
          type="text"
          required
          placeholder="যেমন: রঙ, পানি, কারেন্ট"
          value={customCategory}
          onChange={(e) => setCustomCategory(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>
    )}

    {/* Title */}
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
        খরচের বিবরণ *
      </label>
      <input
        type="text"
        required
        placeholder="যেমন: ছাদের পাম্পের ক্যাপাসিটর বদল"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
      />
    </div>

    {/* Amount & Date */}
    <div className="grid grid-cols-2 gap-2.5">
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          টাকা (৳) *
        </label>
        <input
          type="number"
          required
          min="0"
          placeholder="টাকা (৳)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 tabular-nums outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          তারিখ *
        </label>
        <input
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>
    </div>

    {/* Method & TxID */}
    <div className="grid grid-cols-2 gap-2.5">
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          মাধ্যম
        </label>
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        >
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          TxID (ঐচ্ছিক)
        </label>
        <input
          type="text"
          placeholder="TxID (ঐচ্ছিক)"
          value={txid}
          onChange={(e) => setTxid(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>
    </div>

    {/* Receipt Upload */}
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-1.5">
      <label className="block text-[11px] font-semibold text-slate-600">
        রসিদ / বিলের ছবি (ঐচ্ছিক)
      </label>
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
        className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-200 file:bg-white file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-100"
      />
      {isEdit && existingReceipt && !receiptFile && (
        <p className="text-[11px] text-[#047857]">
          আগের বিলের ছবি সংরক্ষিত আছে (নতুন ফাইল দিলে বদলাবে)।
        </p>
      )}
    </div>

    {/* Submit */}
    <button
      type="submit"
      disabled={submitting}
      className="w-full rounded-xl bg-[#0F766E] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0d645d] active:scale-[0.99] disabled:opacity-60"
    >
      {submitting
        ? "আপলোড ও সেভ হচ্ছে..."
        : isEdit
          ? "খরচ আপডেট করুন"
          : "খরচ সেভ করুন"}
    </button>
  </form>
</div>
  );
}