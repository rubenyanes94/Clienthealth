import { Download } from "lucide-react";
import { useSatisfaction } from "@/api/hooks";
import { Button } from "@/components/ui/Button";
import { download, toCsv } from "./csv";
import { decimal, percent } from "./format";
import { Card, Empty } from "./parts";

type Query = { from: string; to: string; area_id?: number };

const r = (v: number | null | undefined) => (v === null || v === undefined ? null : v);
const th = "px-3 py-3 font-medium";
const td = "px-3 py-3 tabular-nums";

/** Tablas de la encuesta de satisfacción, descargables en CSV (se abren en Excel). */
export function SatisfactionReports({ query }: { query: Query }) {
  const { overview, comments } = useSatisfaction(query);
  const o = overview.data;
  const suffix = `${query.from}_${query.to}`;

  const exportButton = (onClick: () => void, disabled: boolean) => (
    <Button size="sm" onClick={onClick} disabled={disabled}>
      <Download className="size-3.5" aria-hidden /> CSV
    </Button>
  );

  return (
    <div className="space-y-4 pb-3">
      <Card
        title="Por departamento"
        subtitle="Menciones de buena y mala atención que marcaron los pacientes"
        action={exportButton(
          () =>
            download(
              `satisfaccion-por-departamento_${suffix}.csv`,
              toCsv(
                ["Departamento", "Buena atención", "Mala atención", "Positivo"],
                (o?.departments ?? []).map((d) => [d.name, d.good, d.bad, r(d.positive.value)]),
              ),
            ),
          !o?.departments.length,
        )}
      >
        {o?.departments.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="text-xs text-ink-3">
                <tr className="border-b border-line">
                  <th className={th}>Departamento</th>
                  <th className={th}>Buena</th>
                  <th className={th}>Mala</th>
                  <th className={th}>Positivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {o.departments.map((d) => (
                  <tr key={d.slug}>
                    <td className="px-3 py-3 font-medium">{d.name}</td>
                    <td className={td}>{d.good}</td>
                    <td className={td}>{d.bad}</td>
                    <td className={td}>{percent(d.positive.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty />
        )}
      </Card>

      <Card
        title="Por área"
        subtitle="Área del caso o del chat evaluado"
        action={exportButton(
          () =>
            download(
              `satisfaccion-por-area_${suffix}.csv`,
              toCsv(
                ["Área", "Enviadas", "Respondidas", "Tasa de respuesta", "NPS", "CSAT", "CES"],
                (o?.by_area ?? []).map((a) => [
                  a.area_name,
                  a.sent,
                  a.answered,
                  r(a.response_rate.value),
                  r(a.nps.score),
                  r(a.csat.avg),
                  r(a.ces.avg),
                ]),
              ),
            ),
          !o?.by_area.length,
        )}
      >
        {o?.by_area.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-xs text-ink-3">
                <tr className="border-b border-line">
                  <th className={th}>Área</th>
                  <th className={th}>Enviadas</th>
                  <th className={th}>Respondidas</th>
                  <th className={th}>NPS</th>
                  <th className={th}>CSAT</th>
                  <th className={th}>CES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {o.by_area.map((a) => (
                  <tr key={a.area_id ?? "none"}>
                    <td className="px-3 py-3 font-medium">{a.area_name}</td>
                    <td className={td}>{a.sent}</td>
                    <td className={td}>
                      {a.answered}{" "}
                      <span className="text-ink-3">({percent(a.response_rate.value)})</span>
                    </td>
                    <td className={td}>{decimal(a.nps.score, 0)}</td>
                    <td className={td}>{decimal(a.csat.avg, 2)}</td>
                    <td className={td}>{decimal(a.ces.avg, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty />
        )}
      </Card>

      <Card
        title="Comentarios"
        subtitle="Texto de los pacientes: compártalo solo dentro del centro"
        action={exportButton(
          () =>
            download(
              `satisfaccion-comentarios_${suffix}.csv`,
              toCsv(
                ["Fecha", "Evaluó", "Área", "NPS", "CSAT", "CES", "Comentario"],
                (comments.data ?? []).map((c) => [
                  c.answered_at.slice(0, 10),
                  { case: "Caso", whatsapp: "Chat", in_person: "Tableta" }[c.channel],
                  c.area_name,
                  c.nps,
                  c.csat,
                  c.ces,
                  c.comment,
                ]),
              ),
            ),
          !comments.data?.length,
        )}
      >
        <p className="text-sm text-ink-3">
          {comments.data?.length
            ? `${comments.data.length} comentarios en el período. Descárguelos en CSV o léalos en Paneles → Satisfacción.`
            : "Sin comentarios en este período."}
        </p>
      </Card>
    </div>
  );
}
