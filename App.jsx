import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Plus, Trash2, ChevronLeft, ChevronRight, X, Settings, Star,
  Landmark, Banknote, Wallet, ArrowLeftRight, Pencil, Check,
} from "lucide-react";

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap');`;

const STORAGE_KEY = "kakeibo:v2:data";

const CATEGORY_PALETTE = [
  "#C0392B", "#B5652E", "#8A6A3B", "#5B4A7A", "#3E6B8A",
  "#2D6B5F", "#7A4A5A", "#9B5B8A", "#6B6B5A", "#A67C2E",
];
const QUICK_AMOUNTS = [300, 500, 1000, 3000, 5000, 10000];
const MONTH_NAMES = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];
const WEEKDAY_JP = ["日","月","火","水","木","金","土"];

const INK = "#22364F";
const RED = "#C0392B";
const GOLD = "#A67C2E";
const PAPER = "#F2ECDD";
const CARD = "#FAF7EE";
const LINE = "#D8CDB2";
const MUTED = "#8A7A5A";
const TEXT = "#2B2620";

function defaultData() {
  return {
    accounts: [
      { id: "acc_main", name: "メイン口座", kind: "bank", isMain: true, initialBalance: 0 },
      { id: "acc_cash", name: "現金", kind: "cash", isMain: false, initialBalance: 0 },
    ],
    categories: [
      { id: "food", name: "食費", type: "expense", color: "#C0392B", budget: null },
      { id: "daily", name: "日用品", type: "expense", color: "#B5652E", budget: null },
      { id: "girlfriend", name: "彼女", type: "expense", color: "#9B5B8A", budget: null },
      { id: "hobby", name: "娯楽／趣味", type: "expense", color: "#8A6A3B", budget: null },
      { id: "transport", name: "交通費", type: "expense", color: "#5B4A7A", budget: null },
      { id: "comm", name: "通信費", type: "expense", color: "#3E6B8A", budget: null },
      { id: "housing", name: "家賃", type: "expense", color: "#2D6B5F", budget: null },
      { id: "utility", name: "光熱費", type: "expense", color: "#7A4A5A", budget: null },
      { id: "repay", name: "返却", type: "expense", color: "#A67C2E", budget: null },
      { id: "extra_repay", name: "追加返却", type: "expense", color: "#6B6B5A", budget: null },
      { id: "other_e", name: "その他", type: "expense", color: "#4A5B6B", budget: null },
      { id: "salary", name: "給与", type: "income", color: INK, budget: null },
      { id: "bonus", name: "賞与", type: "income", color: INK, budget: null },
      { id: "side", name: "副収入", type: "income", color: INK, budget: null },
      { id: "other_i", name: "その他", type: "income", color: INK, budget: null },
    ],
    transactions: [],
    activeAccountId: "acc_main",
  };
}

const yen = (n) => `¥${Math.round(n).toLocaleString("ja-JP")}`;
function pad(n) { return String(n).padStart(2, "0"); }
function monthKey(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; }
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function newId(prefix) { return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`; }

function accountEffect(t, accountId) {
  if (t.type === "expense") return t.accountId === accountId ? -t.amount : 0;
  if (t.type === "income") return t.accountId === accountId ? t.amount : 0;
  if (t.type === "transfer") {
    let d = 0;
    if (t.fromAccountId === accountId) d -= t.amount;
    if (t.toAccountId === accountId) d += t.amount;
    return d;
  }
  return 0;
}

function kindIcon(kind) {
  if (kind === "cash") return Banknote;
  if (kind === "bank") return Landmark;
  return Wallet;
}
function kindLabel(kind) {
  if (kind === "cash") return "現金";
  if (kind === "bank") return "銀行";
  return "その他";
}

export default function Kakeibo() {
  const [data, setData] = useState(defaultData());
  const [loaded, setLoaded] = useState(false);
  const [cursor, setCursor] = useState(new Date());
  const [entryType, setEntryType] = useState(null); // 'expense' | 'income' | 'transfer' | null
  const [settingsTab, setSettingsTab] = useState(null); // 'accounts' | 'categories' | null
  const [filterActiveOnly, setFilterActiveOnly] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setData({ ...defaultData(), ...parsed });
      }
    } catch (e) {
      // first time, no data yet
    } finally {
      setLoaded(true);
    }
  }, []);

  const persist = useCallback((next) => {
    setData(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.error("save failed", e);
    }
  }, []);

  const { accounts, categories, transactions, activeAccountId } = data;
  const activeAccount = accounts.find((a) => a.id === activeAccountId) || accounts[0];

  const balanceOf = useCallback(
    (accountId) => {
      const acc = accounts.find((a) => a.id === accountId);
      if (!acc) return 0;
      let bal = acc.initialBalance;
      for (const t of transactions) bal += accountEffect(t, accountId);
      return bal;
    },
    [accounts, transactions]
  );

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + balanceOf(a.id), 0),
    [accounts, balanceOf]
  );

  const mKey = monthKey(cursor);
  const monthTx = useMemo(
    () => transactions.filter((t) => t.date.slice(0, 7) === mKey).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare?.(a.id) || 0),
    [transactions, mKey]
  );
  const shownTx = filterActiveOnly
    ? monthTx.filter((t) => t.accountId === activeAccountId || t.fromAccountId === activeAccountId || t.toAccountId === activeAccountId)
    : monthTx;

  const totals = useMemo(() => {
    let income = 0, expense = 0;
    for (const t of monthTx) {
      if (t.type === "income") income += t.amount;
      if (t.type === "expense") expense += t.amount;
    }
    return { income, expense, balance: income - expense };
  }, [monthTx]);

  const catInfo = useCallback((id) => categories.find((c) => c.id === id) || { name: id, color: MUTED }, [categories]);
  const accName = useCallback((id) => accounts.find((a) => a.id === id)?.name || "?", [accounts]);

  const budgetRows = useMemo(() => {
    const spend = {};
    for (const t of monthTx) {
      if (t.type !== "expense") continue;
      spend[t.categoryId] = (spend[t.categoryId] || 0) + t.amount;
    }
    return categories
      .filter((c) => c.type === "expense" && (c.budget || spend[c.id]))
      .map((c) => ({ ...c, spent: spend[c.id] || 0 }))
      .sort((a, b) => (b.budget || 0) - (a.budget || 0) || b.spent - a.spent);
  }, [categories, monthTx]);

  const isCurrentMonth = mKey === monthKey(new Date());

  const setActiveAccount = (id) => persist({ ...data, activeAccountId: id });

  const addTransaction = (tx) => persist({ ...data, transactions: [...transactions, { ...tx, id: newId("tx") }] });
  const deleteTransaction = (id) => persist({ ...data, transactions: transactions.filter((t) => t.id !== id) });

  const addCategory = (name, type) => {
    const cat = { id: newId("cat"), name, type, color: CATEGORY_PALETTE[categories.length % CATEGORY_PALETTE.length], budget: null };
    persist({ ...data, categories: [...categories, cat] });
    return cat.id;
  };
  const updateCategory = (id, patch) => persist({ ...data, categories: categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  const deleteCategory = (id) => persist({ ...data, categories: categories.filter((c) => c.id !== id) });

  const addAccount = (acc) => persist({ ...data, accounts: [...accounts, { ...acc, id: newId("acc") }] });
  const updateAccount = (id, patch) => persist({ ...data, accounts: accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  const setMainAccount = (id) => persist({ ...data, accounts: accounts.map((a) => ({ ...a, isMain: a.id === id })) });
  const deleteAccount = (id) => {
    const nextAccounts = accounts.filter((a) => a.id !== id);
    const nextActive = activeAccountId === id ? (nextAccounts.find((a) => a.isMain) || nextAccounts[0])?.id : activeAccountId;
    persist({ ...data, accounts: nextAccounts, activeAccountId: nextActive });
  };

  return (
    <div style={{ minHeight: "100vh", background: PAPER, fontFamily: "'Zen Kaku Gothic New', sans-serif", color: TEXT }}>
      <GlobalStyle />

      <div style={{ maxWidth: 640, margin: "0 auto", padding: "24px 16px 110px" }}>
        <Header onOpenSettings={(tab) => setSettingsTab(tab)} />

        <MonthNav cursor={cursor} setCursor={setCursor} isCurrentMonth={isCurrentMonth} />

        <TotalBalanceCard total={totalBalance} />

        <AccountStrip
          accounts={accounts}
          activeAccountId={activeAccountId}
          balanceOf={balanceOf}
          onSelect={setActiveAccount}
        />

        <MonthSummaryCard totals={totals} />

        {budgetRows.length > 0 && <BudgetSection rows={budgetRows} />}

        <TransactionSection
          shownTx={shownTx}
          catInfo={catInfo}
          accName={accName}
          filterActiveOnly={filterActiveOnly}
          setFilterActiveOnly={setFilterActiveOnly}
          activeAccountName={activeAccount?.name}
          onDelete={deleteTransaction}
        />
      </div>

      <FabStack activeAccountName={activeAccount?.name} onOpen={setEntryType} />

      {entryType && entryType !== "transfer" && (
        <SimpleEntryModal
          type={entryType}
          account={activeAccount}
          categories={categories.filter((c) => c.type === entryType)}
          onClose={() => setEntryType(null)}
          onSubmit={(tx) => { addTransaction({ ...tx, type: entryType, accountId: activeAccount.id }); setEntryType(null); }}
          onAddCategory={(name) => addCategory(name, entryType)}
        />
      )}

      {entryType === "transfer" && (
        <TransferModal
          accounts={accounts}
          defaultFrom={activeAccount?.id}
          onClose={() => setEntryType(null)}
          onSubmit={(tx) => { addTransaction({ ...tx, type: "transfer" }); setEntryType(null); }}
        />
      )}

      {settingsTab && (
        <SettingsModal
          tab={settingsTab}
          setTab={setSettingsTab}
          accounts={accounts}
          categories={categories}
          balanceOf={balanceOf}
          onClose={() => setSettingsTab(null)}
          onAddAccount={addAccount}
          onUpdateAccount={updateAccount}
          onSetMain={setMainAccount}
          onDeleteAccount={deleteAccount}
          onAddCategory={addCategory}
          onUpdateCategory={updateCategory}
          onDeleteCategory={deleteCategory}
        />
      )}

      {!loaded && (
        <div style={{ position: "fixed", top: 12, right: 12, fontSize: 11, color: MUTED }}>読み込み中…</div>
      )}
    </div>
  );
}

/* ---------- small shared pieces ---------- */

function GlobalStyle() {
  return (
    <style>{`
      ${FONT_IMPORT}
      * { box-sizing: border-box; }
      .mincho { font-family: 'Shippori Mincho', serif; }
      .ledger-line { border-bottom: 1px solid ${LINE}; }
      .fade-in { animation: fadeIn 0.22s ease; }
      @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
      input, select { font-family: inherit; }
      input:focus, select:focus { outline: 2px solid ${INK}; outline-offset: 1px; }
      button:focus-visible { outline: 2px solid ${INK}; outline-offset: 2px; }
      ::-webkit-scrollbar { height: 6px; width: 8px; }
      ::-webkit-scrollbar-thumb { background: ${LINE}; border-radius: 4px; }
      .hscroll { overflow-x: auto; scrollbar-width: thin; -webkit-overflow-scrolling: touch; }
      .chip-btn { border: none; cursor: pointer; }
    `}</style>
  );
}

function Header({ onOpenSettings }) {
  return (
    <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
      <div>
        <div className="mincho" style={{ fontSize: 12, letterSpacing: 4, color: MUTED }}>KAKEIBO</div>
        <h1 className="mincho" style={{ fontSize: 25, fontWeight: 700, margin: "2px 0 0", color: INK }}>家計帳</h1>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => onOpenSettings("accounts")} aria-label="口座を管理" style={iconBtnStyle}>
          <Landmark size={17} color={INK} />
        </button>
        <button onClick={() => onOpenSettings("categories")} aria-label="カテゴリと予算を管理" style={iconBtnStyle}>
          <Settings size={17} color={INK} />
        </button>
      </div>
    </header>
  );
}

const iconBtnStyle = {
  width: 36, height: 36, borderRadius: "50%", border: `1px solid ${LINE}`, background: CARD,
  display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
};

function MonthNav({ cursor, setCursor, isCurrentMonth }) {
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, marginBottom: isCurrentMonth ? 18 : 6 }}>
        <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} aria-label="前の月" style={navBtnStyle}>
          <ChevronLeft size={18} color={INK} />
        </button>
        <div className="mincho" style={{ fontSize: 20, fontWeight: 700, minWidth: 140, textAlign: "center" }}>
          {cursor.getFullYear()}年 {MONTH_NAMES[cursor.getMonth()]}
        </div>
        <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} aria-label="次の月" style={navBtnStyle}>
          <ChevronRight size={18} color={INK} />
        </button>
      </div>
      {!isCurrentMonth && (
        <div style={{ textAlign: "center", marginBottom: 14 }}>
          <button onClick={() => setCursor(new Date())} style={{ background: "none", border: "none", color: MUTED, fontSize: 12, textDecoration: "underline", cursor: "pointer" }}>
            今月に戻る
          </button>
        </div>
      )}
    </>
  );
}
const navBtnStyle = {
  width: 32, height: 32, borderRadius: "50%", border: `1px solid ${LINE}`, background: CARD,
  display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
};

function TotalBalanceCard({ total }) {
  return (
    <div style={{
      background: INK, borderRadius: 6, padding: "18px 20px", marginBottom: 14,
      display: "flex", alignItems: "baseline", justifyContent: "space-between",
    }}>
      <span style={{ fontSize: 12, color: "#C9D3DE", letterSpacing: 2 }}>総資産</span>
      <span className="mincho" style={{ fontSize: 26, fontWeight: 700, color: "#FAF7EE" }}>{yen(total)}</span>
    </div>
  );
}

function AccountStrip({ accounts, activeAccountId, balanceOf, onSelect }) {
  const active = accounts.find((a) => a.id === activeAccountId);
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>
        入力中の口座：<span style={{ fontWeight: 700, color: TEXT }}>{active?.name}</span>
      </div>
      <div className="hscroll" style={{ display: "flex", gap: 8, paddingBottom: 4 }}>
        {accounts.map((a) => {
          const Icon = kindIcon(a.kind);
          const isActive = a.id === activeAccountId;
          const bal = balanceOf(a.id);
          return (
            <button
              key={a.id}
              className="chip-btn"
              onClick={() => onSelect(a.id)}
              style={{
                flexShrink: 0, minWidth: 128, textAlign: "left", padding: "10px 12px", borderRadius: 6,
                background: isActive ? INK : CARD, border: `1px solid ${isActive ? INK : LINE}`,
                boxShadow: isActive ? "0 2px 6px rgba(34,54,79,0.25)" : "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6 }}>
                <Icon size={12} color={isActive ? "#C9D3DE" : MUTED} />
                <span style={{ fontSize: 11, color: isActive ? "#C9D3DE" : MUTED }}>{kindLabel(a.kind)}</span>
                {a.isMain && <Star size={11} color={isActive ? "#F2D080" : GOLD} fill={isActive ? "#F2D080" : GOLD} />}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: isActive ? "#FAF7EE" : TEXT, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {a.name}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: isActive ? "#FAF7EE" : (bal < 0 ? RED : TEXT), marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
                {yen(bal)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MonthSummaryCard({ totals }) {
  return (
    <div style={{ background: CARD, border: `1px solid ${LINE}`, borderRadius: 4, padding: "16px 18px", marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: MUTED, letterSpacing: 2 }}>今月の収支</span>
        <span className="mincho" style={{ fontSize: 22, fontWeight: 700, color: totals.balance >= 0 ? INK : RED }}>
          {totals.balance >= 0 ? "" : "−"}{yen(Math.abs(totals.balance))}
        </span>
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        <div style={{ flex: 1, borderTop: `2px solid ${INK}`, paddingTop: 7 }}>
          <div style={{ fontSize: 11, color: MUTED }}>収入</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: INK }}>{yen(totals.income)}</div>
        </div>
        <div style={{ flex: 1, borderTop: `2px solid ${RED}`, paddingTop: 7 }}>
          <div style={{ fontSize: 11, color: MUTED }}>支出</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: RED }}>{yen(totals.expense)}</div>
        </div>
      </div>
    </div>
  );
}

function BudgetSection({ rows }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 12, color: MUTED, letterSpacing: 2, marginBottom: 8 }}>予算の進捗</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {rows.map((c) => {
          const hasBudget = !!c.budget;
          const pct = hasBudget ? Math.min(100, (c.spent / c.budget) * 100) : 0;
          const over = hasBudget && c.spent > c.budget;
          return (
            <div key={c.id}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                <span style={{ color: TEXT, fontWeight: 600 }}>{c.name}</span>
                <span style={{ color: over ? RED : MUTED }}>
                  {yen(c.spent)}{hasBudget ? ` / ${yen(c.budget)}` : ""}
                </span>
              </div>
              <div style={{ height: 7, background: "#E9E1CC", borderRadius: 2, overflow: "hidden" }}>
                <div style={{ width: `${hasBudget ? pct : 0}%`, height: "100%", background: over ? RED : c.color, borderRadius: 2 }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TransactionSection({ shownTx, catInfo, accName, filterActiveOnly, setFilterActiveOnly, activeAccountName, onDelete }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 12, color: MUTED, letterSpacing: 2 }}>記帳一覧</span>
        <div style={{ display: "flex", background: "#E9E1CC", borderRadius: 14, padding: 2 }}>
          <button onClick={() => setFilterActiveOnly(false)} style={toggleBtnStyle(!filterActiveOnly)}>すべて</button>
          <button onClick={() => setFilterActiveOnly(true)} style={toggleBtnStyle(filterActiveOnly)}>{activeAccountName}</button>
        </div>
      </div>

      {shownTx.length === 0 ? (
        <div style={{ textAlign: "center", padding: "34px 12px", color: "#A99B7C", border: `1px dashed ${LINE}`, borderRadius: 4, fontSize: 13 }}>
          この月の記録はまだありません。右下のボタンから記帳しましょう。
        </div>
      ) : (
        <div style={{ background: CARD, border: `1px solid ${LINE}`, borderRadius: 4, overflow: "hidden" }}>
          {shownTx.map((t, i) => {
            const d = new Date(t.date + "T00:00:00");
            const isTransfer = t.type === "transfer";
            const c = isTransfer ? null : catInfo(t.categoryId);
            return (
              <div key={t.id} className={i !== shownTx.length - 1 ? "ledger-line" : ""} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 12px" }}>
                <div style={{ width: 36, textAlign: "center", flexShrink: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#4A4030" }}>{d.getDate()}</div>
                  <div style={{ fontSize: 9.5, color: "#A99B7C" }}>{WEEKDAY_JP[d.getDay()]}</div>
                </div>

                {isTransfer ? (
                  <div style={{ fontSize: 10, padding: "3px 8px", borderRadius: 10, flexShrink: 0, background: GOLD + "1E", color: GOLD, fontWeight: 700, whiteSpace: "nowrap" }}>
                    移動
                  </div>
                ) : (
                  <div style={{ fontSize: 10, padding: "3px 8px", borderRadius: 10, flexShrink: 0, background: c.color + "1E", color: c.color, fontWeight: 700, whiteSpace: "nowrap" }}>
                    {c.name}
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, color: "#6B6151", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {isTransfer ? `${accName(t.fromAccountId)} → ${accName(t.toAccountId)}` : (t.memo || accName(t.accountId))}
                  </div>
                  {!isTransfer && t.memo && (
                    <div style={{ fontSize: 10.5, color: "#A99B7C", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{accName(t.accountId)}</div>
                  )}
                </div>

                <div style={{ fontSize: 14, fontWeight: 700, flexShrink: 0, fontVariantNumeric: "tabular-nums", color: isTransfer ? GOLD : (t.type === "income" ? INK : RED) }}>
                  {isTransfer ? "" : (t.type === "income" ? "+" : "−")}{yen(t.amount)}
                </div>
                <button onClick={() => onDelete(t.id)} aria-label="削除" style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "#C9BC9C", flexShrink: 0 }}>
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
const toggleBtnStyle = (active) => ({
  border: "none", cursor: "pointer", borderRadius: 12, padding: "5px 10px", fontSize: 11, fontWeight: 700,
  background: active ? INK : "transparent", color: active ? "#FAF7EE" : MUTED,
});

function FabStack({ activeAccountName, onOpen }) {
  return (
    <div style={{ position: "fixed", bottom: 20, right: 18, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 9 }}>
      <div style={{ fontSize: 10.5, color: MUTED, background: CARD, border: `1px solid ${LINE}`, borderRadius: 10, padding: "3px 9px" }}>
        {activeAccountName}に記帳
      </div>
      <button onClick={() => onOpen("expense")} style={{ ...fabStyle, background: RED }} aria-label="支出を記帳">
        <Plus size={15} /> 支出
      </button>
      <button onClick={() => onOpen("income")} style={{ ...fabStyle, background: INK }} aria-label="収入を記帳">
        <Plus size={15} /> 収入
      </button>
      <button onClick={() => onOpen("transfer")} style={{ ...fabStyle, background: GOLD }} aria-label="口座間の移動">
        <ArrowLeftRight size={14} /> 移動
      </button>
    </div>
  );
}
const fabStyle = {
  display: "flex", alignItems: "center", gap: 5, border: "none", color: "#FAF7EE",
  padding: "10px 16px", borderRadius: 22, fontSize: 13, fontWeight: 700, cursor: "pointer",
  boxShadow: "0 3px 10px rgba(0,0,0,0.18)",
};

/* ---------- Sheet wrapper ---------- */

function BottomSheet({ onClose, children, title, accent }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(30,26,18,0.4)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={onClose}>
      <div className="fade-in" onClick={(e) => e.stopPropagation()} style={{ background: CARD, width: "100%", maxWidth: 480, maxHeight: "88vh", overflowY: "auto", borderRadius: "12px 12px 0 0", padding: "20px 20px 26px", border: `1px solid ${LINE}`, borderBottom: "none" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 className="mincho" style={{ fontSize: 18, fontWeight: 700, color: accent || TEXT }}>{title}</h2>
          <button onClick={onClose} aria-label="閉じる" style={{ background: "none", border: "none", cursor: "pointer", color: MUTED }}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const fieldLabel = { display: "flex", flexDirection: "column", gap: 5, fontSize: 12, color: "#6B6151", fontWeight: 600 };
const inputStyle = { padding: "9px 10px", borderRadius: 5, border: `1px solid ${LINE}`, background: "#FFFDF7", fontSize: 14, color: TEXT, width: "100%" };

/* ---------- Expense / Income modal ---------- */

function SimpleEntryModal({ type, account, categories, onClose, onSubmit, onAddCategory }) {
  const accent = type === "expense" ? RED : INK;
  const [date, setDate] = useState(todayISO());
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState("");
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const submit = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { setError("金額を正しく入力してください。"); return; }
    if (!categoryId) { setError("カテゴリを選択してください。"); return; }
    onSubmit({ date, categoryId, amount: amt, memo: memo.trim() });
  };

  const confirmAddCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    const id = onAddCategory(name);
    setCategoryId(id);
    setNewCatName("");
    setAddingCat(false);
  };

  return (
    <BottomSheet onClose={onClose} title={type === "expense" ? "支出を記帳" : "収入を記帳"} accent={accent}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ fontSize: 12, color: MUTED }}>口座：<span style={{ fontWeight: 700, color: TEXT }}>{account?.name}</span></div>

        <label style={fieldLabel}>
          日付
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
        </label>

        <div style={fieldLabel}>
          カテゴリ
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 2 }}>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className="chip-btn"
                onClick={() => setCategoryId(c.id)}
                style={{
                  padding: "6px 12px", borderRadius: 14, fontSize: 12, fontWeight: 700,
                  background: categoryId === c.id ? c.color : c.color + "1A",
                  color: categoryId === c.id ? "#FAF7EE" : c.color,
                }}
              >
                {c.name}
              </button>
            ))}
            {!addingCat && (
              <button type="button" className="chip-btn" onClick={() => setAddingCat(true)} style={{ padding: "6px 12px", borderRadius: 14, fontSize: 12, fontWeight: 700, background: "#E9E1CC", color: MUTED }}>
                ＋ 新規
              </button>
            )}
          </div>
          {addingCat && (
            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
              <input autoFocus value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="カテゴリ名" style={{ ...inputStyle, flex: 1 }} />
              <button type="button" onClick={confirmAddCategory} style={{ ...smallActionBtn, background: INK }}><Check size={14} /></button>
              <button type="button" onClick={() => { setAddingCat(false); setNewCatName(""); }} style={{ ...smallActionBtn, background: MUTED }}><X size={14} /></button>
            </div>
          )}
        </div>

        <label style={fieldLabel}>
          金額（円）
          <input type="number" inputMode="numeric" min="0" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} style={inputStyle} />
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {QUICK_AMOUNTS.map((a) => (
            <button key={a} type="button" className="chip-btn" onClick={() => setAmount(String(a))} style={{ padding: "5px 10px", borderRadius: 12, fontSize: 11.5, background: "#E9E1CC", color: TEXT }}>
              {yen(a)}
            </button>
          ))}
        </div>

        <label style={fieldLabel}>
          メモ（任意）
          <input type="text" placeholder="例）スーパーで買い物" value={memo} onChange={(e) => setMemo(e.target.value)} style={inputStyle} />
        </label>

        {error && <div style={{ color: RED, fontSize: 12 }}>{error}</div>}

        <button onClick={submit} style={{ marginTop: 4, padding: "12px", borderRadius: 6, border: "none", cursor: "pointer", background: accent, color: "#FAF7EE", fontSize: 14, fontWeight: 700, letterSpacing: 1 }}>
          記帳する
        </button>
      </div>
    </BottomSheet>
  );
}
const smallActionBtn = { border: "none", borderRadius: 5, color: "#FAF7EE", width: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };

/* ---------- Transfer modal ---------- */

function TransferModal({ accounts, defaultFrom, onClose, onSubmit }) {
  const [date, setDate] = useState(todayISO());
  const [fromAccountId, setFromAccountId] = useState(defaultFrom);
  const [toAccountId, setToAccountId] = useState(accounts.find((a) => a.id !== defaultFrom)?.id || accounts[0]?.id);
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { setError("金額を正しく入力してください。"); return; }
    if (fromAccountId === toAccountId) { setError("異なる口座を選んでください。"); return; }
    onSubmit({ date, fromAccountId, toAccountId, amount: amt, memo: memo.trim() });
  };

  return (
    <BottomSheet onClose={onClose} title="口座間の移動" accent={GOLD}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ fontSize: 11, color: MUTED }}>口座間の移動・引き出し・入金はここから記帳できます。</div>

        <label style={fieldLabel}>
          日付
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
        </label>

        <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
          <label style={{ ...fieldLabel, flex: 1 }}>
            移動元
            <select value={fromAccountId} onChange={(e) => setFromAccountId(e.target.value)} style={inputStyle}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
          <ArrowLeftRight size={16} color={MUTED} style={{ marginBottom: 10 }} />
          <label style={{ ...fieldLabel, flex: 1 }}>
            移動先
            <select value={toAccountId} onChange={(e) => setToAccountId(e.target.value)} style={inputStyle}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
        </div>

        <label style={fieldLabel}>
          金額（円）
          <input type="number" inputMode="numeric" min="0" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} style={inputStyle} />
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {QUICK_AMOUNTS.map((a) => (
            <button key={a} type="button" className="chip-btn" onClick={() => setAmount(String(a))} style={{ padding: "5px 10px", borderRadius: 12, fontSize: 11.5, background: "#E9E1CC", color: TEXT }}>
              {yen(a)}
            </button>
          ))}
        </div>

        <label style={fieldLabel}>
          メモ（任意）
          <input type="text" placeholder="例）ATMで引き出し" value={memo} onChange={(e) => setMemo(e.target.value)} style={inputStyle} />
        </label>

        {error && <div style={{ color: RED, fontSize: 12 }}>{error}</div>}

        <button onClick={submit} style={{ marginTop: 4, padding: "12px", borderRadius: 6, border: "none", cursor: "pointer", background: GOLD, color: "#FAF7EE", fontSize: 14, fontWeight: 700, letterSpacing: 1 }}>
          記帳する
        </button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Settings modal (accounts / categories+budget) ---------- */

function SettingsModal({ tab, setTab, accounts, categories, balanceOf, onClose, onAddAccount, onUpdateAccount, onSetMain, onDeleteAccount, onAddCategory, onUpdateCategory, onDeleteCategory }) {
  return (
    <BottomSheet onClose={onClose} title="設定">
      <div style={{ display: "flex", background: "#E9E1CC", borderRadius: 8, padding: 3, marginBottom: 16 }}>
        <button onClick={() => setTab("accounts")} style={{ ...tabBtnStyle(tab === "accounts") }}>口座</button>
        <button onClick={() => setTab("categories")} style={{ ...tabBtnStyle(tab === "categories") }}>カテゴリ・予算</button>
      </div>
      {tab === "accounts" ? (
        <AccountsPanel accounts={accounts} balanceOf={balanceOf} onAdd={onAddAccount} onUpdate={onUpdateAccount} onSetMain={onSetMain} onDelete={onDeleteAccount} />
      ) : (
        <CategoriesPanel categories={categories} onAdd={onAddCategory} onUpdate={onUpdateCategory} onDelete={onDeleteCategory} />
      )}
    </BottomSheet>
  );
}
const tabBtnStyle = (active) => ({ flex: 1, border: "none", cursor: "pointer", borderRadius: 6, padding: "8px 0", fontSize: 12.5, fontWeight: 700, background: active ? INK : "transparent", color: active ? "#FAF7EE" : MUTED });

function AccountsPanel({ accounts, balanceOf, onAdd, onUpdate, onSetMain, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", kind: "bank", initialBalance: "" });

  const startAdd = () => { setForm({ name: "", kind: "bank", initialBalance: "" }); setAdding(true); };
  const submitAdd = () => {
    if (!form.name.trim()) return;
    onAdd({ name: form.name.trim(), kind: form.kind, isMain: false, initialBalance: parseFloat(form.initialBalance) || 0 });
    setAdding(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {accounts.map((a) => {
        const Icon = kindIcon(a.kind);
        const editing = editingId === a.id;
        return (
          <div key={a.id} style={{ border: `1px solid ${LINE}`, borderRadius: 6, padding: "10px 12px" }}>
            {editing ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input style={inputStyle} value={a.name} onChange={(e) => onUpdate(a.id, { name: e.target.value })} />
                <div style={{ display: "flex", gap: 8 }}>
                  <select style={inputStyle} value={a.kind} onChange={(e) => onUpdate(a.id, { kind: e.target.value })}>
                    <option value="bank">銀行</option>
                    <option value="cash">現金</option>
                    <option value="other">その他</option>
                  </select>
                  <input style={inputStyle} type="number" value={a.initialBalance} onChange={(e) => onUpdate(a.id, { initialBalance: parseFloat(e.target.value) || 0 })} placeholder="初期残高" />
                </div>
                <button onClick={() => setEditingId(null)} style={{ ...smallActionBtn, background: INK, width: "100%" }}>完了</button>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Icon size={16} color={MUTED} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
                    {a.name} {a.isMain && <Star size={12} color={GOLD} fill={GOLD} />}
                  </div>
                  <div style={{ fontSize: 12, color: MUTED }}>{yen(balanceOf(a.id))}</div>
                </div>
                {!a.isMain && (
                  <button onClick={() => onSetMain(a.id)} title="メイン口座にする" style={{ background: "none", border: "none", cursor: "pointer", color: MUTED }}>
                    <Star size={15} />
                  </button>
                )}
                <button onClick={() => setEditingId(a.id)} style={{ background: "none", border: "none", cursor: "pointer", color: MUTED }}>
                  <Pencil size={14} />
                </button>
                {confirmDeleteId === a.id ? (
                  <div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => onDelete(a.id)} style={{ ...smallActionBtn, background: RED }}><Check size={12} /></button>
                    <button onClick={() => setConfirmDeleteId(null)} style={{ ...smallActionBtn, background: MUTED }}><X size={12} /></button>
                  </div>
                ) : (
                  accounts.length > 1 && (
                    <button onClick={() => setConfirmDeleteId(a.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#C9BC9C" }}>
                      <Trash2 size={14} />
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        );
      })}

      {adding ? (
        <div style={{ border: `1px dashed ${LINE}`, borderRadius: 6, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <input style={inputStyle} placeholder="口座名（例：貯蓄用口座）" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div style={{ display: "flex", gap: 8 }}>
            <select style={inputStyle} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              <option value="bank">銀行</option>
              <option value="cash">現金</option>
              <option value="other">その他</option>
            </select>
            <input style={inputStyle} type="number" placeholder="初期残高" value={form.initialBalance} onChange={(e) => setForm({ ...form, initialBalance: e.target.value })} />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={submitAdd} style={{ flex: 1, ...smallActionBtn, background: INK, padding: "9px 0" }}>追加する</button>
            <button onClick={() => setAdding(false)} style={{ flex: 1, ...smallActionBtn, background: MUTED, padding: "9px 0" }}>キャンセル</button>
          </div>
        </div>
      ) : (
        <button onClick={startAdd} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px 0", borderRadius: 6, border: `1px dashed ${LINE}`, background: "none", color: MUTED, cursor: "pointer", fontSize: 13 }}>
          <Plus size={14} /> 口座を追加
        </button>
      )}
    </div>
  );
}

function CategoriesPanel({ categories, onAdd, onUpdate, onDelete }) {
  const [subTab, setSubTab] = useState("expense");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [newName, setNewName] = useState("");
  const list = categories.filter((c) => c.type === subTab);

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={() => setSubTab("expense")} style={{ ...pillTabStyle(subTab === "expense", RED) }}>支出</button>
        <button onClick={() => setSubTab("income")} style={{ ...pillTabStyle(subTab === "income", INK) }}>収入</button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {list.map((c) => (
          <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, border: `1px solid ${LINE}`, borderRadius: 6, padding: "8px 10px" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: c.color, flexShrink: 0 }} />
            <input
              value={c.name}
              onChange={(e) => onUpdate(c.id, { name: e.target.value })}
              style={{ border: "none", background: "none", fontSize: 13, fontWeight: 600, flex: 1, minWidth: 0, padding: 2 }}
            />
            {subTab === "expense" && (
              <input
                type="number" placeholder="予算"
                value={c.budget ?? ""}
                onChange={(e) => onUpdate(c.id, { budget: e.target.value === "" ? null : parseFloat(e.target.value) })}
                style={{ width: 84, border: `1px solid ${LINE}`, borderRadius: 4, fontSize: 12, padding: "5px 6px" }}
              />
            )}
            {confirmDeleteId === c.id ? (
              <div style={{ display: "flex", gap: 4 }}>
                <button onClick={() => { onDelete(c.id); setConfirmDeleteId(null); }} style={{ ...smallActionBtn, background: RED, width: 26, height: 26 }}><Check size={11} /></button>
                <button onClick={() => setConfirmDeleteId(null)} style={{ ...smallActionBtn, background: MUTED, width: 26, height: 26 }}><X size={11} /></button>
              </div>
            ) : (
              <button onClick={() => setConfirmDeleteId(c.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#C9BC9C", flexShrink: 0 }}>
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="新しいカテゴリ名" style={{ ...inputStyle, flex: 1 }} />
        <button
          onClick={() => { if (newName.trim()) { onAdd(newName.trim(), subTab); setNewName(""); } }}
          style={{ ...smallActionBtn, background: subTab === "expense" ? RED : INK, width: 40 }}
        >
          <Plus size={15} />
        </button>
      </div>
      {subTab === "expense" && <div style={{ fontSize: 11, color: MUTED, marginTop: 8 }}>予算を入力すると、ホーム画面に進捗バーが表示されます。</div>}
    </div>
  );
}
const pillTabStyle = (active, color) => ({ border: `1px solid ${active ? color : LINE}`, background: active ? color + "1A" : "none", color: active ? color : MUTED, borderRadius: 14, padding: "5px 14px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" });
