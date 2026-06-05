import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowUp,
  BellRing,
  Brain,
  CalendarClock,
  Check,
  ChevronRight,
  ClipboardCheck,
  FileText,
  HeartPulse,
  Link as LinkIcon,
  MessageCircle,
  Pill,
  Play,
  RefreshCcw,
  SearchCheck,
  Send,
  ShieldCheck,
  Stethoscope,
  Upload,
  UserRound,
} from "lucide-react";
import flow01 from "../whatsapp_prototypes/flow_01.json";
import flow02 from "../whatsapp_prototypes/flow_02.json";
import flow03 from "../whatsapp_prototypes/flow_03.json";
import flow04 from "../whatsapp_prototypes/flow_04.json";
import "./styles.css";

const importedFlows = [flow01, flow02, flow03, flow04];

const flowMeta = {
  flow_01_lab_report_chronic_care: {
    shortName: "Lab Report",
    theme: "Rohan's HbA1c trend",
    icon: FileText,
  },
  flow_02_symptom_pediatric: {
    shortName: "Symptom",
    theme: "Priya checks Arjun's fever",
    icon: HeartPulse,
  },
  flow_03_prescription_pcos: {
    shortName: "Prescription",
    theme: "Ananya decodes PCOS meds",
    icon: Pill,
  },
  flow_04_second_opinion_chronic: {
    shortName: "Second Opinion",
    theme: "Vikram evaluates a stent decision",
    icon: Stethoscope,
  },
};

function App() {
  const [activeFlowId, setActiveFlowId] = useState(importedFlows[0].flow_id);
  const activeFlow = useMemo(() => importedFlows.find((flow) => flow.flow_id === activeFlowId), [activeFlowId]);

  return (
    <main className="min-h-screen bg-[#eff5f0] text-[#14352b]">
      <PrototypeShell activeFlow={activeFlow} activeFlowId={activeFlowId} setActiveFlowId={setActiveFlowId} />
    </main>
  );
}

function PrototypeShell({ activeFlow, activeFlowId, setActiveFlowId }) {
  const [visibleTurns, setVisibleTurns] = useState([]);
  const [cursor, setCursor] = useState(0);
  const [typing, setTyping] = useState(false);
  const [selectedQuickReply, setSelectedQuickReply] = useState("");
  const chatRef = useRef(null);
  const timerRef = useRef(null);

  const renderableTurns = activeFlow.turns.filter((turn) => turn.type !== "no_response");
  const assetMap = useMemo(() => new Map(activeFlow.visual_assets.map((asset) => [asset.id, asset])), [activeFlow]);
  const currentTurn = visibleTurns[visibleTurns.length - 1];
  const nextTurn = activeFlow.turns[cursor];
  const waitingForUser = nextTurn?.sender === "user";
  const lastTurnBlocksForReply = currentTurn?.sender === "meddy_ai" && currentTurn.quick_replies?.length > 0 && !selectedQuickReply;
  const progress = Math.min(100, Math.round((visibleTurns.length / renderableTurns.length) * 100));
  const isComplete = progress >= 100 && !typing;

  useEffect(() => {
    resetFlow();
    return () => window.clearTimeout(timerRef.current);
  }, [activeFlow.flow_id]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [visibleTurns.length, typing]);

  function resetFlow() {
    window.clearTimeout(timerRef.current);
    setVisibleTurns([]);
    setCursor(0);
    setTyping(false);
    setSelectedQuickReply("");
  }

  function appendTurn(turn) {
    if (!turn || turn.type === "no_response") return;
    setVisibleTurns((turns) => [...turns, turn]);
  }

  function continueBotSequence(startCursor) {
    const turn = activeFlow.turns[startCursor];
    if (!turn) {
      setCursor(startCursor);
      return;
    }
    if (turn.type === "no_response") {
      setCursor(startCursor + 1);
      return;
    }
    if (turn.sender === "user") {
      setCursor(startCursor);
      return;
    }

    setTyping(true);
    timerRef.current = window.setTimeout(() => {
      appendTurn(turn);
      setTyping(false);
      const nextCursor = startCursor + 1;
      setCursor(nextCursor);
      if (!turn.quick_replies?.length) {
        continueBotSequence(nextCursor);
      }
    }, turn.sender === "doctor" ? 900 : 620);
  }

  function sendNextUserTurn(overrideText) {
    if (typing || !nextTurn || nextTurn.sender !== "user") return;
    const turnToSend = overrideText
      ? { ...nextTurn, content: { ...nextTurn.content, text: overrideText }, type: "text" }
      : nextTurn;
    appendTurn(turnToSend);
    setSelectedQuickReply("");
    const nextCursor = cursor + 1;
    setCursor(nextCursor);
    continueBotSequence(nextCursor);
  }

  function handleQuickReply(reply) {
    setSelectedQuickReply(reply);
    if (waitingForUser) {
      sendNextUserTurn(reply);
      return;
    }

    appendTurn({
      turn: `${currentTurn?.turn || cursor}-reply`,
      sender: "user",
      type: "text",
      content: { text: reply },
    });
    continueBotSequence(cursor);
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-[1500px] gap-5 px-4 py-4 lg:grid-cols-[270px_minmax(380px,520px)_1fr]">
      <FlowRail activeFlowId={activeFlowId} setActiveFlowId={setActiveFlowId} />
      <PhonePrototype
        flow={activeFlow}
        visibleTurns={visibleTurns}
        assetMap={assetMap}
        chatRef={chatRef}
        typing={typing}
        nextTurn={nextTurn}
        waitingForUser={waitingForUser}
        lastTurnBlocksForReply={lastTurnBlocksForReply}
        selectedQuickReply={selectedQuickReply}
        onSendNext={() => sendNextUserTurn()}
        onQuickReply={handleQuickReply}
        onReset={resetFlow}
        isComplete={isComplete}
      />
      <PrototypeInspector flow={activeFlow} currentTurn={currentTurn} progress={progress} visibleTurns={visibleTurns} isComplete={isComplete} />
    </div>
  );
}

function FlowRail({ activeFlowId, setActiveFlowId }) {
  return (
    <aside className="rounded-[1.65rem] border border-emerald-900/10 bg-white/78 p-4 shadow-xl shadow-emerald-950/8">
      <div className="flex items-center gap-3 border-b border-emerald-900/10 pb-4">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#16845d] text-white">
          <MessageCircle size={21} />
        </div>
        <div>
          <h1 className="text-lg font-black text-[#14352b]">MeddyG</h1>
          <p className="text-xs font-bold text-[#6f857d]">WhatsApp MVP prototype</p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {importedFlows.map((flow) => {
          const meta = flowMeta[flow.flow_id];
          const Icon = meta.icon;
          const active = activeFlowId === flow.flow_id;
          return (
            <button
              key={flow.flow_id}
              onClick={() => setActiveFlowId(flow.flow_id)}
              className={`w-full rounded-2xl border p-3 text-left transition ${
                active ? "border-[#16845d] bg-[#ebfbf0] shadow-sm" : "border-transparent bg-[#f6faf7] hover:border-emerald-900/10 hover:bg-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${active ? "bg-[#16845d] text-white" : "bg-white text-[#16845d]"}`}>
                  <Icon size={20} />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-black text-[#17362e]">{meta.shortName}</div>
                  <div className="truncate text-xs font-semibold text-[#6f857d]">{meta.theme}</div>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[#789087]">
                {flow.metadata.total_turns} turns
                <span className="h-1 w-1 rounded-full bg-[#9fb0aa]" />
                {flow.metadata.modes_used.join(" / ")}
              </div>
            </button>
          );
        })}
      </div>

      <a
        href="https://wa.me/"
        className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#16845d] px-4 py-3 text-sm font-black text-white shadow-lg shadow-emerald-950/12 transition hover:bg-[#106d4c]"
      >
        <Send size={16} />
        Start on WhatsApp
      </a>
    </aside>
  );
}

function PhonePrototype({
  flow,
  visibleTurns,
  assetMap,
  chatRef,
  typing,
  nextTurn,
  waitingForUser,
  lastTurnBlocksForReply,
  selectedQuickReply,
  onSendNext,
  onQuickReply,
  onReset,
  isComplete,
}) {
  const persona = flow.metadata.persona;

  return (
    <section className="mx-auto w-full max-w-[520px]">
      <div className="rounded-[2.4rem] border-[10px] border-[#17231f] bg-[#17231f] shadow-2xl shadow-emerald-950/25">
        <div className="overflow-hidden rounded-[1.72rem] bg-[#eef4ed]">
          <div className="flex items-center justify-between bg-[#e9fff4] px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-[#16845d] text-sm font-black text-white">MG</div>
              <div>
                <div className="flex items-center gap-2 text-sm font-black text-[#15392f]">
                  MeddyG
                  <ShieldCheck size={14} className="text-[#16845d]" />
                </div>
                <div className="text-xs font-semibold text-[#688177]">WhatsApp prototype · {persona.location}</div>
              </div>
            </div>
            <button onClick={onReset} className="grid h-9 w-9 place-items-center rounded-full bg-white/80 text-[#47685e]" aria-label="Replay flow">
              <RefreshCcw size={17} />
            </button>
          </div>

          <div ref={chatRef} className="chat-bg h-[690px] overflow-y-auto px-3 py-4">
            <div className="mx-auto mb-3 w-fit rounded-full bg-white/82 px-3 py-1 text-[11px] font-bold text-[#6b7d76] shadow-sm">
              Today
            </div>
            {visibleTurns.length === 0 && <StartState flow={flow} />}
            <div className="space-y-3">
              {visibleTurns.map((turn, index) => (
                <ChatTurn
                  key={`${flow.flow_id}-${turn.turn}-${index}`}
                  turn={turn}
                  assetMap={assetMap}
                  isLatest={index === visibleTurns.length - 1}
                  onQuickReply={onQuickReply}
                />
              ))}
              {typing && <TypingBubble />}
              {isComplete && (
                <div className="mx-auto my-3 flex w-fit items-center gap-2 rounded-full bg-white/88 px-3 py-2 text-[11px] font-black text-[#16845d] shadow-sm">
                  <Check size={14} />
                  Prototype flow complete
                </div>
              )}
            </div>
          </div>

          <Composer
            nextTurn={nextTurn}
            waitingForUser={waitingForUser}
            typing={typing}
            lastTurnBlocksForReply={lastTurnBlocksForReply}
            selectedQuickReply={selectedQuickReply}
            onSendNext={onSendNext}
            onReset={onReset}
            isComplete={isComplete}
          />
        </div>
      </div>
    </section>
  );
}

function StartState({ flow }) {
  const meta = flowMeta[flow.flow_id];
  const Icon = meta.icon;
  return (
    <div className="mx-auto mt-14 max-w-[88%] rounded-2xl border border-emerald-900/10 bg-white/90 p-4 text-center shadow-sm">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#e2f7e8] text-[#16845d]">
        <Icon size={23} />
      </div>
      <div className="mt-3 text-sm font-black text-[#17362e]">{flow.flow_name}</div>
      <p className="mt-2 text-sm leading-6 text-[#647a72]">{flow.variant}</p>
      <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[#789087]">Press send to begin the real sample flow</p>
    </div>
  );
}

function Composer({ nextTurn, waitingForUser, typing, lastTurnBlocksForReply, selectedQuickReply, onSendNext, onReset, isComplete }) {
  const label = getComposerLabel(nextTurn, waitingForUser, typing, lastTurnBlocksForReply, selectedQuickReply, isComplete);
  const disabled = typing || lastTurnBlocksForReply || !waitingForUser || isComplete;
  const isAttachment = nextTurn?.type === "attachment";

  return (
    <div className="flex items-center gap-2 bg-[#f8fbf8] px-3 py-3">
      <button onClick={onReset} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-[#557168] shadow-inner" aria-label="Reset prototype">
        <RefreshCcw size={18} />
      </button>
      <button
        onClick={onSendNext}
        disabled={disabled}
        className="flex min-h-11 flex-1 items-center justify-between gap-3 rounded-full bg-white px-4 py-2 text-left text-sm font-semibold text-[#38584f] shadow-inner transition disabled:cursor-default disabled:text-[#8da19a]"
      >
        <span className="line-clamp-2">{label}</span>
        {isAttachment && <Upload size={16} className="shrink-0 text-[#16845d]" />}
      </button>
      <button onClick={onSendNext} disabled={disabled} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#16845d] text-white transition disabled:bg-[#9ab8ad]" aria-label="Send next message">
        {isAttachment ? <Upload size={18} /> : <ArrowUp size={18} />}
      </button>
    </div>
  );
}

function getComposerLabel(nextTurn, waitingForUser, typing, lastTurnBlocksForReply, selectedQuickReply, isComplete) {
  if (isComplete) return "Flow complete. Replay or choose another flow.";
  if (typing) return "MeddyG is typing...";
  if (lastTurnBlocksForReply) return "Tap a quick reply in the chat";
  if (!waitingForUser || !nextTurn) return selectedQuickReply ? `Selected: ${selectedQuickReply}` : "Waiting for MeddyG...";
  if (nextTurn.type === "attachment") return `Upload ${nextTurn.content.filename}`;
  return nextTurn.content.text;
}

function ChatTurn({ turn, assetMap, isLatest, onQuickReply }) {
  const isUser = turn.sender === "user";
  const isMeddy = turn.sender === "meddy_ai";

  if (turn.type === "attachment") {
    return <UploadBubble turn={turn} />;
  }

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[89%] rounded-2xl px-3.5 py-2.5 text-sm leading-5 shadow-sm",
          isUser ? "rounded-tr-md bg-[#d8f6c9] text-[#17362e]" : "rounded-tl-md bg-white text-[#1f3d34]",
        ].join(" ")}
      >
        {isMeddy && turn.mode && <ModePill mode={turn.mode} />}
        <MessageText text={turn.content.text} />
        {turn.attachments?.length > 0 && <AttachmentStack attachments={turn.attachments} assetMap={assetMap} />}
        {turn.system_action && <SystemAction action={turn.system_action} />}
        {isLatest && turn.quick_replies?.length > 0 && <QuickReplies replies={turn.quick_replies} onQuickReply={onQuickReply} />}
        <Time align={isUser ? "right" : "left"} />
      </div>
    </div>
  );
}

function MessageText({ text }) {
  if (!text) return null;
  return (
    <div className="whitespace-pre-line">
      {text.split("\n").map((line, index) => (
        <React.Fragment key={`${line}-${index}`}>
          {line}
          {index < text.split("\n").length - 1 && <br />}
        </React.Fragment>
      ))}
    </div>
  );
}

function UploadBubble({ turn }) {
  const { attachment_type, filename, description } = turn.content;
  return (
    <div className="flex justify-end">
      <div className="max-w-[84%] rounded-2xl rounded-tr-md bg-[#d8f6c9] p-2 shadow-sm">
        <div className="flex gap-3 rounded-xl bg-white/82 p-3">
          <div className="relative h-16 w-12 shrink-0 rounded-md border border-emerald-900/10 bg-[#fbfffc]">
            <div className="h-3 rounded-t-md bg-[#16845d]" />
            <div className="mx-2 mt-2 h-1 rounded bg-slate-200" />
            <div className="mx-2 mt-1 h-1 rounded bg-slate-200" />
            <div className="mx-2 mt-1 h-1 w-5 rounded bg-slate-200" />
            <Upload className="absolute bottom-2 right-2 text-emerald-700" size={14} />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-black text-[#16362d]">{filename}</div>
            <div className="mt-1 text-xs font-semibold capitalize text-[#61776d]">{attachment_type} upload</div>
            {description && <div className="mt-2 text-xs leading-4 text-[#61776d]">{description}</div>}
          </div>
        </div>
        <Time align="right" />
      </div>
    </div>
  );
}

function ModePill({ mode }) {
  const styles = {
    curious: "bg-emerald-50 text-emerald-800",
    guide: "bg-sky-50 text-sky-800",
    firm: "bg-amber-50 text-amber-800",
    landing: "bg-violet-50 text-violet-800",
  };
  return <div className={`mb-2 inline-flex rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-wide ${styles[mode] || styles.curious}`}>{mode}</div>;
}

function AttachmentStack({ attachments, assetMap }) {
  return (
    <div className="mt-3 space-y-2">
      {attachments.map((attachment) => {
        const asset = assetMap.get(attachment.id);
        if (attachment.type === "link") {
          return <LinkPreview key={attachment.id} attachment={attachment} asset={asset} />;
        }
        return <VisualCard key={attachment.id} attachment={attachment} asset={asset} />;
      })}
    </div>
  );
}

function VisualCard({ attachment, asset }) {
  if (!asset) {
    return (
      <div className="rounded-xl border border-emerald-900/10 bg-[#f8fcf9] p-3 text-xs font-bold text-[#365b50]">
        {attachment.description}
      </div>
    );
  }

  if (asset.medications) return <MedicationCard asset={asset} />;
  if (asset.comparisons) return <SavingsCard asset={asset} />;
  if (asset.coronary_arteries) return <AngiogramCard asset={asset} />;
  if (asset.path_a) return <TwoPathsCard asset={asset} />;
  if (asset.items) return <RedFlagsCard asset={asset} />;
  if (asset.sections?.reassuring_signs) return <ChecklistCard asset={asset} />;
  if (Array.isArray(asset.sections)) return <ReportCard asset={asset} />;
  if (asset.data_points) return <TrendCard asset={asset} />;

  return (
    <div className="rounded-xl border border-emerald-900/10 bg-[#f8fcf9] p-3">
      <div className="flex items-center gap-2 text-xs font-black text-[#1d4f40]">
        <SearchCheck size={15} />
        {asset.title}
      </div>
      <p className="mt-2 text-xs leading-5 text-[#61776d]">{attachment.description}</p>
    </div>
  );
}

function ReportCard({ asset }) {
  return (
    <CardShell title={asset.title} icon={ClipboardCheck}>
      <div className="space-y-2">
        {asset.sections.map((section) => (
          <StatusRow key={section.group} label={section.group} value={section.values} verdict={section.verdict} color={section.color} />
        ))}
      </div>
    </CardShell>
  );
}

function TrendCard({ asset }) {
  const max = Math.max(...asset.data_points.map((point) => point.value));
  return (
    <CardShell title={asset.title} icon={Activity}>
      <div className="flex h-24 items-end gap-3 rounded-lg bg-white p-3">
        {asset.data_points.map((point) => (
          <div key={point.date} className="flex flex-1 flex-col items-center gap-1">
            <div className="w-full rounded-t-lg bg-[#f5b84b]" style={{ height: `${(point.value / max) * 72}px` }} />
            <div className="text-[10px] font-black text-[#38584f]">{point.value}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[10px] font-bold text-[#6f857d]">
        {asset.data_points.map((point) => <span key={point.date}>{point.date}</span>)}
      </div>
      <div className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-xs font-black text-amber-800">{asset.caption}</div>
    </CardShell>
  );
}

function ChecklistCard({ asset }) {
  return (
    <CardShell title={asset.title} icon={Check}>
      <div className="rounded-lg bg-emerald-50 p-2">
        <div className="text-[10px] font-black uppercase text-emerald-800">Reassuring signs</div>
        {asset.sections.reassuring_signs.map((item) => <CheckLine key={item} text={item} good />)}
      </div>
      <div className="mt-2 rounded-lg bg-red-50 p-2">
        <div className="text-[10px] font-black uppercase text-red-800">Worry signs</div>
        {asset.sections.worry_signs.map((item) => <CheckLine key={item} text={item} />)}
      </div>
    </CardShell>
  );
}

function RedFlagsCard({ asset }) {
  return (
    <CardShell title={asset.title} icon={BellRing}>
      <div className="text-xs font-black text-[#38584f]">{asset.child_name}</div>
      <div className="mt-2 space-y-1.5">
        {asset.items.map((item) => (
          <div key={item.flag} className="rounded-lg bg-red-50 px-2 py-1.5 text-xs font-bold leading-4 text-red-900">{item.flag}</div>
        ))}
      </div>
    </CardShell>
  );
}

function MedicationCard({ asset }) {
  return (
    <CardShell title={asset.title} icon={Pill}>
      <div className="text-xs font-bold text-[#6f857d]">{asset.doctor}</div>
      <div className="mt-2 space-y-2">
        {asset.medications.map((medication) => (
          <div key={medication.number} className="rounded-lg bg-white p-2">
            <div className="text-xs font-black text-[#14352b]">{medication.generic}</div>
            <div className="text-[11px] font-bold text-[#16845d]">{medication.brand}</div>
            <div className="mt-1 text-xs leading-4 text-[#556f65]">{medication.what}</div>
          </div>
        ))}
      </div>
    </CardShell>
  );
}

function SavingsCard({ asset }) {
  return (
    <CardShell title={asset.title} icon={SearchCheck}>
      <div className="space-y-2">
        {asset.comparisons.map((item) => (
          <div key={item.drug} className="rounded-lg bg-white p-2">
            <div className="text-xs font-black text-[#14352b]">{item.drug}</div>
            <div className="mt-1 flex justify-between gap-2 text-[11px] font-bold text-[#61776d]">
              <span>{item.branded.price}</span>
              <span className="text-[#16845d]">{item.generic.price}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 rounded-lg bg-[#14352b] px-3 py-2 text-xs font-black text-white">3-month savings: {asset.three_month_total.savings}</div>
    </CardShell>
  );
}

function AngiogramCard({ asset }) {
  return (
    <CardShell title={asset.title} icon={HeartPulse}>
      <div className="text-xs font-bold text-[#6f857d]">{asset.patient} · {asset.hospital}</div>
      <div className="mt-2 space-y-2">
        {asset.coronary_arteries.map((artery) => (
          <StatusRow key={artery.artery} label={artery.artery} value={artery.finding} verdict={artery.verdict} color={artery.color} />
        ))}
      </div>
      <div className="mt-2 rounded-lg bg-white p-2 text-xs font-bold text-[#38584f]">EF {asset.heart_function.ejection_fraction}: {asset.heart_function.verdict}</div>
    </CardShell>
  );
}

function TwoPathsCard({ asset }) {
  return (
    <CardShell title={asset.title} icon={Stethoscope}>
      <div className="text-xs font-bold text-[#6f857d]">{asset.subtitle}</div>
      <div className="mt-2 grid gap-2">
        <PathMini path={asset.path_a} tone="amber" />
        <PathMini path={asset.path_b} tone="emerald" />
      </div>
      <div className="mt-2 rounded-lg bg-white px-2 py-2 text-xs font-black leading-4 text-[#38584f]">{asset.framing_line}</div>
    </CardShell>
  );
}

function LinkPreview({ attachment, asset }) {
  const url = attachment.url_pattern || asset?.url_pattern;
  return (
    <div className="rounded-xl border border-emerald-900/10 bg-[#f8fcf9] p-3">
      <div className="flex items-start gap-2">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e7f5eb] text-[#16845d]">
          <LinkIcon size={16} />
        </div>
        <div className="min-w-0">
          <div className="truncate text-xs font-black text-[#1d4f40]">{url}</div>
          <div className="mt-1 text-xs leading-4 text-[#61776d]">{attachment.description || asset?.description}</div>
        </div>
      </div>
    </div>
  );
}

function CardShell({ title, icon: Icon, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-emerald-900/10 bg-[#f8fcf9]">
      <div className="flex items-center gap-2 border-b border-emerald-900/10 bg-[#ecf8f0] px-3 py-2 text-xs font-black text-[#1d4f40]">
        <Icon size={15} />
        {title}
      </div>
      <div className="p-3">{children}</div>
    </div>
  );
}

function StatusRow({ label, value, verdict, color }) {
  const colorClass = color === "red" ? "bg-red-100 text-red-800" : color === "amber" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800";
  return (
    <div className="rounded-lg bg-white p-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-black text-[#14352b]">{label}</div>
          <div className="mt-0.5 text-[11px] leading-4 text-[#61776d]">{value}</div>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-black ${colorClass}`}>{verdict}</span>
      </div>
    </div>
  );
}

function CheckLine({ text, good }) {
  return (
    <div className={`mt-1 flex items-center gap-2 text-xs font-bold ${good ? "text-emerald-900" : "text-red-900"}`}>
      <span className={`h-3 w-3 rounded-sm border ${good ? "border-emerald-500" : "border-red-500"}`} />
      {text}
    </div>
  );
}

function PathMini({ path, tone }) {
  const classes = tone === "amber" ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900";
  return (
    <div className={`rounded-lg p-2 ${classes}`}>
      <div className="text-xs font-black">{path.name}</div>
      <div className="text-[11px] font-bold opacity-80">{path.subtitle}</div>
      <div className="mt-1 text-[11px] leading-4">{path.strongest_argument}</div>
    </div>
  );
}

function SystemAction({ action }) {
  if (!action) return null;
  return (
    <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#effaf3] px-3 py-2 text-xs font-black text-[#16845d]">
      <UserRound size={14} />
      Saved {action.data.name} to family memory
    </div>
  );
}

function QuickReplies({ replies, onQuickReply }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {replies.map((reply) => (
        <button
          key={reply}
          onClick={() => onQuickReply(reply)}
          className="rounded-full border border-[#16845d]/22 bg-[#f8fffb] px-3 py-1.5 text-left text-[11px] font-black leading-4 text-[#167052] transition hover:border-[#16845d] hover:bg-[#eafff2]"
        >
          {reply}
        </button>
      ))}
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex justify-start">
      <div className="rounded-2xl rounded-tl-md bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="typing-dot" />
          <span className="typing-dot animation-delay-150" />
          <span className="typing-dot animation-delay-300" />
        </div>
      </div>
    </div>
  );
}

function Time({ align }) {
  return <div className={`mt-1 text-[10px] font-semibold text-[#8fa19a] ${align === "right" ? "text-right" : "text-left"}`}>6:42 PM</div>;
}

function PrototypeInspector({ flow, currentTurn, progress, visibleTurns, isComplete }) {
  const currentIndex = currentTurn ? flow.turns.findIndex((turn) => turn.turn === currentTurn.turn) + 1 : 0;

  return (
    <aside className="rounded-[1.65rem] border border-emerald-900/10 bg-white/78 p-5 shadow-xl shadow-emerald-950/8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm font-black text-[#14352b]">{flow.flow_name}</div>
          <div className="mt-1 text-xs font-bold text-[#6f857d]">{flow.variant}</div>
        </div>
        <div className="rounded-full bg-[#e7f5eb] px-3 py-1 text-xs font-black text-[#16845d]">{progress}%</div>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e5eee8]">
        <div className="h-full rounded-full bg-[#16845d] transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <InfoCard label="Persona" value={`${flow.metadata.persona.name}, ${flow.metadata.persona.age}`} />
        <InfoCard label="Turn" value={currentIndex ? `${currentIndex} / ${flow.metadata.total_turns}` : "Ready"} />
        <InfoCard label="Mode" value={currentTurn?.mode || "waiting"} />
        <InfoCard label="Messages" value={String(visibleTurns.length)} />
      </div>

      <div className="mt-5 rounded-2xl bg-[#14352b] p-4 text-white">
        <div className="flex items-center gap-2 text-sm font-black">
          <Brain size={17} />
          What MeddyG is doing
        </div>
        <p className="mt-2 text-sm leading-6 text-white/80">
          {currentTurn?.design_intent || "Waiting for the first user message. Press send in the phone composer to begin this sample flow."}
        </p>
      </div>

      <div className="mt-5">
        <div className="mb-3 text-xs font-black uppercase tracking-wide text-[#789087]">Flow demonstrates</div>
        <div className="flex flex-wrap gap-2">
          {flow.metadata.demonstrates.map((item) => (
            <span key={item} className="rounded-full bg-[#f2f7f3] px-3 py-1.5 text-xs font-bold text-[#365b50]">
              {item.replaceAll("_", " ")}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-3 text-xs font-black uppercase tracking-wide text-[#789087]">Turn map</div>
        <div className="grid grid-cols-10 gap-1">
          {flow.turns.filter((turn) => turn.type !== "no_response").map((turn) => {
            const shown = visibleTurns.some((visible) => visible.turn === turn.turn);
            const active = currentTurn?.turn === turn.turn;
            return (
              <div
                key={turn.turn}
                className={`h-3 rounded-full transition ${active ? "bg-[#14352b]" : shown ? "bg-[#16845d]" : "bg-[#dce8e1]"}`}
                title={`Turn ${turn.turn}: ${turn.sender}`}
              />
            );
          })}
        </div>
      </div>

      {isComplete && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl bg-[#effaf3] p-3 text-sm font-black text-[#16845d]">
          <Check size={17} />
          End state reached
        </div>
      )}
    </aside>
  );
}

function InfoCard({ label, value }) {
  return (
    <div className="rounded-2xl bg-[#f6faf7] p-3">
      <div className="text-[10px] font-black uppercase tracking-wide text-[#789087]">{label}</div>
      <div className="mt-1 text-sm font-black text-[#17362e]">{value}</div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
