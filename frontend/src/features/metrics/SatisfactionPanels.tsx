import clsx from "clsx";
import { useState } from "react";
import { Link } from "react-router";
import { useSatisfaction } from "@/api/hooks";
import type { Satisfaction } from "@/api/types";
import { Segmented } from "@/components/ui/Segmented";
import { formatDateTime } from "@/lib/format";
import { CsatLine } from "./charts";
import { decimal, fraction, percent } from "./format";
import { Card, Empty, StatTile } from "./parts";

type Query = { from: string; to: string; area_id?: number };
type Channel = "all" | "case" | "whatsapp" | "in_person";

const CHANNELS: { value: Channel; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "case", label: "Casos" },
  { value: "whatsapp", label: "Chats" },
  { value: "in_person", label: "Tableta" },
];
const CHANNEL_LABEL = {
  case: "Caso (enlace)",
  whatsapp: "Chat de WhatsApp",
  in_person: "En la tableta",
} as const;

/** Barra apilada de detractores, pasivos y promotores, con su leyenda. */
function NpsBar({ nps }: { nps: Satisfaction["nps"] }) {
  if (!nps.responses) return <Empty>Aún no hay respuestas.</Empty>;
  const parts = [
    { label: "Detractores (0–6)", count: nps.detractors, color: "bg-danger" },
    { label: "Pasivos (7–8)", count: nps.passives, color: "bg-zinc-400" },
    { label: "Promotores (9–10)", count: nps.promoters, color: "bg-ok" },
  ];
  return (
    <div>
      <div className="flex h-9 overflow-hidden rounded-full">
        {parts.map((p) =>
          p.count ? (
            <div
              key={p.label}
              className={clsx(
                p.color,
                "flex items-center px-3 text-xs font-semibold text-white tabular-nums",
              )}
              style={{ width: `${(100 * p.count) / nps.responses}%` }}
              title={`${p.label}: ${p.count}`}
            >
              {Math.round((100 * p.count) / nps.responses)} %
            </div>
          ) : null,
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className={clsx("size-2.5 rounded-full", p.color)} aria-hidden />
            {p.label}: <span className="font-medium text-ink tabular-nums">{p.count}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-ink-3">
        NPS = % de promotores − % de detractores (de −100 a 100). Desde 30 es bueno; desde 70,
        excelente.
      </p>
    </div>
  );
}

/** Buena y mala atención por departamento, según lo que marcó el paciente. */
const DEPARTMENTS_SHOWN = 8;

function DepartmentBars({ rows }: { rows: Satisfaction["departments"] }) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return <Empty>Aún no hay departamentos señalados.</Empty>;
  const max = Math.max(...rows.map((d) => Math.max(d.good, d.bad)));
  const shown = all ? rows : rows.slice(0, DEPARTMENTS_SHOWN);
  return (
    <>
      <ul className="space-y-3.5">
        {shown.map((d) => (
          <li key={d.slug}>
            <div className="mb-1 flex justify-between gap-3 text-[13px]">
              <span className="truncate text-ink-2">{d.name}</span>
              <span className="shrink-0 text-ink-3">
                <span className="font-medium text-ink tabular-nums">
                  {percent(d.positive.value)}
                </span>{" "}
                positivo
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2" title={`${d.good} de buena atención`}>
                <div
                  className="h-2 rounded-full bg-ok"
                  style={{ width: `${(85 * d.good) / max}%` }}
                />
                <span className="text-xs text-ink-3 tabular-nums">{d.good}</span>
              </div>
              <div className="flex items-center gap-2" title={`${d.bad} de mala atención`}>
                <div
                  className="h-2 rounded-full bg-danger"
                  style={{ width: `${(85 * d.bad) / max}%` }}
                />
                <span className="text-xs text-ink-3 tabular-nums">{d.bad}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {rows.length > DEPARTMENTS_SHOWN && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="mt-4 h-11 rounded-full px-4 text-sm font-medium text-ink-2 ring-1 ring-line ring-inset hover:bg-surface-2"
        >
          {all ? "Ver menos" : `Ver los ${rows.length} departamentos`}
        </button>
      )}
    </>
  );
}

const OPTION_COLOR: Record<string, string> = {
  siempre: "bg-ok",
  si: "bg-ok",
  a_veces: "bg-amber-400",
  nunca: "bg-danger",
  no: "bg-danger",
};

function QuestionBars({ rows }: { rows: Satisfaction["questions"] }) {
  if (!rows.some((q) => q.top.denominator)) return <Empty>Aún no hay respuestas.</Empty>;
  return (
    <ul className="space-y-5">
      {rows.map((q) => {
        const total = q.counts.reduce((sum, c) => sum + c.count, 0);
        return (
          <li key={q.id}>
            <div className="mb-1.5 flex justify-between gap-4 text-[13px]">
              <span className="text-ink-2">{q.text}</span>
              <span className="shrink-0 font-semibold tabular-nums">{percent(q.top.value)}</span>
            </div>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-surface-3">
              {[...q.counts]
                .reverse()
                .map((c) =>
                  c.count ? (
                    <div
                      key={c.value}
                      className={OPTION_COLOR[c.value] ?? "bg-zinc-400"}
                      style={{ width: `${(100 * c.count) / total}%` }}
                      title={`${c.label}: ${c.count}`}
                    />
                  ) : null,
                )}
            </div>
            <p className="mt-1 text-xs text-ink-3">
              {q.counts.map((c) => `${c.label} ${c.count}`).join(" · ")}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function ChannelTable({ rows }: { rows: Satisfaction["by_channel"] }) {
  if (rows.length === 0) return <Empty />;
  const th = "px-3 py-3 font-medium";
  const td = "px-3 py-3 tabular-nums";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead className="text-xs text-ink-3">
          <tr className="border-b border-line">
            <th className={th}>Qué se evaluó</th>
            <th className={th}>Enviadas</th>
            <th className={th}>Respondidas</th>
            <th className={th}>NPS</th>
            <th className={th}>CSAT</th>
            <th className={th}>CES</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.channel}>
              <td className="px-3 py-3 font-medium">{CHANNEL_LABEL[r.channel]}</td>
              <td className={td}>{r.sent}</td>
              <td className={td}>
                {r.answered} <span className="text-ink-3">({percent(r.response_rate.value)})</span>
              </td>
              <td className={td}>{decimal(r.nps.score, 0)}</td>
              <td className={td}>{decimal(r.csat.avg, 2)}</td>
              <td className={td}>{decimal(r.ces.avg, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Comments({ query }: { query: Query & { channel?: Exclude<Channel, "all"> } }) {
  const { comments } = useSatisfaction(query);
  const rows = comments.data ?? [];
  if (rows.length === 0) return <Empty>Sin comentarios en este período.</Empty>;
  return (
    <ul className="divide-y divide-line">
      {rows.slice(0, 30).map((c) => {
        const to = c.case_id
          ? `/casos/${c.case_id}`
          : c.conversation_id
            ? `/conversaciones/${c.conversation_id}/registro`
            : null;
        return (
          <li key={c.id} className="py-3.5">
            <p className="text-[15px] leading-relaxed break-words whitespace-pre-wrap">
              «{c.comment}»
            </p>
            <p className="mt-1.5 text-xs text-ink-3">
              NPS {c.nps} · CSAT {c.csat}/5 · CES {c.ces}/5 · {CHANNEL_LABEL[c.channel]}
              {c.area_name ? ` · ${c.area_name}` : ""} · {formatDateTime(c.answered_at)}
              {to && (
                <>
                  {" · "}
                  <Link to={to} className="font-medium text-ink underline-offset-2 hover:underline">
                    Ver
                  </Link>
                </>
              )}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function SatisfactionPanels({ query }: { query: Query }) {
  const [channel, setChannel] = useState<Channel>("all");
  const q = channel === "all" ? query : { ...query, channel };
  const { overview } = useSatisfaction(q);
  const o = overview.data;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Qué atención se evaluó"
          options={CHANNELS}
          value={channel}
          onChange={setChannel}
        />
        <p className="text-sm text-ink-3">
          La encuesta llega al resolver un caso o cerrar un chat (máx. una cada 7 días), o se hace
          en la tableta.
        </p>
      </div>

      {overview.error && <p className="mb-4 text-sm text-danger">{overview.error.message}</p>}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="NPS (recomendación)"
          value={o?.nps.score === null || !o ? "—" : decimal(o.nps.score, 0)}
          detail={o ? `${o.nps.responses} respuestas` : undefined}
          hint="% de promotores (9–10) menos % de detractores (0–6)"
        />
        <StatTile
          label="CSAT (satisfacción)"
          value={o?.csat.avg ? `${decimal(o.csat.avg, 2)} / 5` : "—"}
          detail={o ? `${percent(o.csat.top.value)} satisfechos (4–5)` : undefined}
        />
        <StatTile
          label="CES (facilidad)"
          value={o?.ces.avg ? `${decimal(o.ces.avg, 2)} / 5` : "—"}
          detail={o ? `${percent(o.ces.top.value)} dijo que fue fácil (4–5)` : undefined}
        />
        <StatTile
          label="Respondieron"
          value={percent(o?.response_rate.value)}
          detail={o ? `${fraction(o.response_rate)} encuestas` : undefined}
        />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Recomendación (NPS)" subtitle="¿Nos recomendaría con familiares o amigos?">
          {o && <NpsBar nps={o.nps} />}
        </Card>
        <Card title="Satisfacción por día" subtitle="CSAT promedio, escala de 1 a 5">
          <CsatLine
            rows={(o?.daily ?? []).map((d) => ({
              day: d.day,
              responses: d.responses,
              avg: d.csat,
              satisfied: null,
            }))}
          />
        </Card>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card
          title="Atención por departamento"
          subtitle="Lo que marcaron los pacientes: buena (verde) o mala (rojo)"
        >
          <DepartmentBars rows={o?.departments ?? []} />
        </Card>
        <Card title="Cómo fue la atención" subtitle="Porcentaje que respondió «Siempre» o «Sí»">
          <QuestionBars rows={o?.questions ?? []} />
        </Card>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title="Casos y chats">
          <ChannelTable rows={o?.by_channel ?? []} />
          {o && o.by_area.length > 0 && (
            <p className="mt-4 text-xs text-ink-3">
              Por área:{" "}
              {o.by_area.map((a) => `${a.area_name} NPS ${decimal(a.nps.score, 0)}`).join(" · ")}
            </p>
          )}
        </Card>
        <Card
          title="Comentarios de los pacientes"
          subtitle="Los más recientes. Solo los ven supervisores y administradores."
        >
          <Comments query={q} />
        </Card>
      </div>
    </>
  );
}
