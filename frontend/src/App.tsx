import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#38bdf8";

const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "note", type: "string" }, { name: "dueAt", type: "uint256" }, { name: "recurring", type: "bool" }, { name: "intervalSeconds", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "trigger", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "cancel", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getReminder", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "owner", type: "address" }, { name: "title", type: "string" }, { name: "note", type: "string" }, { name: "dueAt", type: "uint256" }, { name: "recurring", type: "bool" }, { name: "intervalSeconds", type: "uint256" }, { name: "triggerCount", type: "uint256" }, { name: "active", type: "bool" }] }] },
  { name: "getMyReminders", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getDue", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalReminders", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Reminder = { owner: string; title: string; note: string; dueAt: bigint; recurring: boolean; intervalSeconds: bigint; triggerCount: bigint; active: boolean };

function ReminderCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReminder", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const r = data as Reminder;
  const isDue = Date.now() / 1000 >= Number(r.dueAt);
  return (
    <div style={{ ...s.card, borderColor: isDue && r.active ? ACCENT + "44" : "#1e2533" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700 }}>{r.title}</span>
        <div style={{ display: "flex", gap: 6 }}>
          {r.recurring && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: "#1e2533", color: "#94a3b8" }}>Recurring</span>}
          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: r.active ? (isDue ? ACCENT + "22" : "#15803d22") : "#1e2533", color: r.active ? (isDue ? ACCENT : "#4ade80") : "#64748b" }}>
            {r.active ? (isDue ? "Due Now" : "Active") : "Done"}
          </span>
        </div>
      </div>
      {r.note && <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>{r.note}</div>}
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>
        Due: {new Date(Number(r.dueAt) * 1000).toLocaleString()}
        {r.recurring && <span> • Every {Number(r.intervalSeconds) / 3600}h</span>}
        {Number(r.triggerCount) > 0 && <span> • Triggered {r.triggerCount.toString()}x</span>}
      </div>
      {r.active && (
        <div style={{ display: "flex", gap: 8 }}>
          {isDue && <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "trigger", args: [id] })} disabled={isPending || isLoading}>Trigger ✓</button>}
          <button style={{ ...s.btn, background: "#374151", color: "#94a3b8", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "cancel", args: [id] })} disabled={isPending || isLoading}>Cancel</button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"my" | "due" | "create">("my");
  const [form, setForm] = useState({ title: "", note: "", dueAt: "", recurring: false, intervalHours: "24" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myReminders } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyReminders" });
  const { data: due } = useReadContract({ address: ADDR, abi: ABI, functionName: "getDue" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalReminders" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>⏰ ChainReminder</div><div style={{ fontSize: 13, color: "#64748b" }}>On-chain reminders & tasks • {total?.toString() ?? 0} reminders</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to set reminders</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "my")} onClick={() => setTab("my")}>My Reminders</button>
            <button style={s.tab(tab === "due")} onClick={() => setTab("due")}>
              Due Now {(due as bigint[])?.length ? <span style={{ marginLeft: 6, background: ACCENT, color: "#000", borderRadius: 10, padding: "1px 7px", fontSize: 11 }}>{(due as bigint[]).length}</span> : ""}
            </button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>New</button>
          </div>
          {tab === "my" && <div>{(myReminders as bigint[])?.length ? [...(myReminders as bigint[])].reverse().map(id => <ReminderCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No reminders yet</div>}</div>}
          {tab === "due" && <div>{(due as bigint[])?.length ? (due as bigint[]).map(id => <ReminderCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>Nothing due right now</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Set a Reminder</div>
              <label style={s.label}>Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Pay rent, Submit report..." />
              <label style={s.label}>Note (optional)</label>
              <input style={s.input} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Additional details..." />
              <label style={s.label}>Due Date & Time</label>
              <input type="datetime-local" style={s.input} value={form.dueAt} onChange={e => setForm({ ...form, dueAt: e.target.value })} />
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <input type="checkbox" id="recur" checked={form.recurring} onChange={e => setForm({ ...form, recurring: e.target.checked })} />
                <label htmlFor="recur" style={{ fontSize: 13, color: "#94a3b8", cursor: "pointer" }}>Recurring reminder</label>
              </div>
              {form.recurring && (
                <>
                  <label style={s.label}>Repeat Every (hours)</label>
                  <input type="number" style={s.input} value={form.intervalHours} onChange={e => setForm({ ...form, intervalHours: e.target.value })} min="1" />
                </>
              )}
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.title, form.note, BigInt(Math.floor(new Date(form.dueAt).getTime() / 1000)), form.recurring, form.recurring ? BigInt(Number(form.intervalHours) * 3600) : 0n] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Setting..." : "Set Reminder ⏰"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
