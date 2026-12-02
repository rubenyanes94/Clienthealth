import clsx from "clsx";
import {
  Angry,
  CheckCircle2,
  Clock,
  Frown,
  HeartPulse,
  Laugh,
  Meh,
  Smile,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useParams } from "react-router";
import { useAnswerSurvey, usePublicSurvey } from "@/api/hooks";
import type { SurveyForm } from "@/api/types";

/**
 * La encuesta que responde el paciente desde el enlace de WhatsApp, el correo o el QR.
 * Pública (sin sesión) y pensada para el teléfono: una sola pantalla, botones grandes.
 */

// Íconos y no emojis: no todos los teléfonos tienen todas las caritas en su fuente.
const FACES = [Angry, Frown, Meh, Smile, Laugh];

type Draft = {
  nps: number | null;
  csat: number | null;
  ces: number | null;
  answers: Record<string, string>;
  good: string[];
  bad: string[];
  comment: string;
};

const EMPTY: Draft = {
  nps: null,
  csat: null,
  ces: null,
  answers: {},
  good: [],
  bad: [],
  comment: "",
};

function Shell({ center, children }: { center?: string; children: ReactNode }) {
  return (
    <main className="min-h-dvh bg-canvas px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-xl">
        <header className="mb-5 flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-white">
            <HeartPulse className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold">{center ?? "Centro médico"}</p>
            <p className="text-xs text-ink-3">Encuesta de satisfacción</p>
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}

function Notice({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-surface p-8 text-center shadow-card">
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-surface-3">
        {icon}
      </div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-[15px] text-ink-2">{children}</p>
    </section>
  );
}

function Card({
  number,
  title,
  missing,
  children,
  anchor,
}: {
  number: number;
  title: string;
  missing?: boolean;
  children: ReactNode;
  anchor?: (el: HTMLElement | null) => void;
}) {
  return (
    <section
      ref={anchor}
      className={clsx(
        "scroll-mt-4 rounded-3xl bg-surface p-5 shadow-card transition sm:p-6",
        missing && "ring-2 ring-danger",
      )}
    >
      <h2 className="mb-4 flex gap-3 text-[17px] leading-snug font-semibold">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-3 text-sm tabular-nums">
          {number}
        </span>
        <span>{title}</span>
      </h2>
      {children}
      {missing && <p className="mt-3 text-sm text-danger">Elija una respuesta.</p>}
    </section>
  );
}

function Choice({
  selected,
  onClick,
  children,
  className,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      onClick={onClick}
      className={clsx(
        "flex items-center justify-center rounded-2xl font-semibold ring-1 transition ring-inset active:scale-[0.97]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
        selected
          ? "bg-ink text-white ring-ink"
          : "bg-surface-2 text-ink ring-line-strong hover:bg-surface-3",
        className,
      )}
    >
      {children}
    </button>
  );
}

function NpsScale({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Recomendación del 0 al 10">
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
        {Array.from({ length: 11 }, (_, n) => (
          <Choice
            key={n}
            selected={value === n}
            onClick={() => onChange(n)}
            className="h-12 text-base tabular-nums"
          >
            {n}
          </Choice>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-3">
        <span>0 = Nada probable</span>
        <span>10 = Muy probable</span>
      </div>
    </div>
  );
}

function FiveScale({
  value,
  labels,
  faces,
  onChange,
}: {
  value: number | null;
  labels: string[];
  faces?: boolean;
  onChange: (v: number) => void;
}) {
  // En el botón solo la carita o el número; el texto de la opción elegida va debajo, así las
  // etiquetas largas («Muy insatisfecho») no se cortan en un teléfono angosto.
  return (
    <div>
      <div role="radiogroup" className="grid grid-cols-5 gap-2">
        {labels.map((label, i) => {
          const Face = FACES[i] ?? Meh;
          return (
            <Choice
              key={label}
              selected={value === i + 1}
              onClick={() => onChange(i + 1)}
              label={label}
              className="h-14 text-xl tabular-nums"
            >
              {faces ? <Face className="size-7" aria-hidden /> : i + 1}
            </Choice>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between gap-2 text-xs text-ink-3">
        <span>{labels[0]}</span>
        {value !== null && (
          <span className="font-semibold text-ink" aria-live="polite">
            {labels[value - 1]}
          </span>
        )}
        <span>{labels[labels.length - 1]}</span>
      </div>
    </div>
  );
}

function Departments({
  form,
  selected,
  blocked,
  tone,
  onToggle,
}: {
  form: SurveyForm;
  selected: string[];
  blocked: string[];
  tone: "good" | "bad";
  onToggle: (slug: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {form.departments.map((d) => {
        const on = selected.includes(d.slug);
        const off = blocked.includes(d.slug);
        return (
          <button
            key={d.slug}
            type="button"
            aria-pressed={on}
            disabled={off}
            onClick={() => onToggle(d.slug)}
            className={clsx(
              "min-h-11 rounded-full px-4 py-2 text-sm font-medium ring-1 transition ring-inset",
              "disabled:opacity-30",
              on && tone === "good" && "bg-ok text-white ring-ok",
              on && tone === "bad" && "bg-danger text-white ring-danger",
              !on && "bg-surface-2 text-ink-2 ring-line-strong hover:bg-surface-3",
            )}
          >
            {d.name}
          </button>
        );
      })}
    </div>
  );
}

function Questionnaire({
  token,
  form,
  center,
}: {
  token: string;
  form: SurveyForm;
  center: string;
}) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [tried, setTried] = useState(false);
  const answer = useAnswerSurvey();
  const anchors = useRef<Record<string, HTMLElement | null>>({});

  const required: [string, boolean][] = [
    ["nps", draft.nps !== null],
    ["csat", draft.csat !== null],
    ["ces", draft.ces !== null],
    ...form.questions.map((q): [string, boolean] => [q.id, Boolean(draft.answers[q.id])]),
  ];
  const done = required.filter(([, ok]) => ok).length;
  const missing = (key: string) => tried && !required.find(([k]) => k === key)?.[1];

  const toggle = (list: "good" | "bad", slug: string) =>
    setDraft((d) => ({
      ...d,
      [list]: d[list].includes(slug) ? d[list].filter((s) => s !== slug) : [...d[list], slug],
    }));

  const submit = () => {
    setTried(true);
    const first = required.find(([, ok]) => !ok);
    if (first) {
      anchors.current[first[0]]?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    answer.mutate({
      token,
      nps: draft.nps!,
      csat: draft.csat!,
      ces: draft.ces!,
      answers: draft.answers,
      departments_good: draft.good,
      departments_bad: draft.bad,
      comment: draft.comment.trim() || null,
    });
  };

  if (answer.data?.state === "answered") {
    return (
      <Notice
        icon={<CheckCircle2 className="size-7 text-ok" aria-hidden />}
        title="¡Muchas gracias!"
      >
        Su opinión ya llegó a {center}. Nos ayuda a mejorar la atención de todos los pacientes.
      </Notice>
    );
  }
  if (answer.data?.state === "expired") {
    return (
      <Notice icon={<Clock className="size-7 text-ink-3" aria-hidden />} title="La encuesta venció">
        El enlace ya no está vigente. Gracias por su tiempo.
      </Notice>
    );
  }

  let n = 0;
  return (
    <div className="space-y-3 pb-28">
      <section className="rounded-3xl bg-ink p-6 text-white shadow-card">
        <h1 className="text-2xl font-bold">¿Cómo fue su atención?</h1>
        <p className="mt-1.5 text-[15px] text-white/75">
          Toma 1 minuto. Sus respuestas son confidenciales y nos ayudan a mejorar.
        </p>
      </section>

      <Card
        number={++n}
        title={form.nps.text}
        missing={missing("nps")}
        anchor={(el) => (anchors.current.nps = el)}
      >
        <NpsScale value={draft.nps} onChange={(v) => setDraft((d) => ({ ...d, nps: v }))} />
      </Card>

      <Card
        number={++n}
        title={form.csat.text}
        missing={missing("csat")}
        anchor={(el) => (anchors.current.csat = el)}
      >
        <FiveScale
          value={draft.csat}
          labels={form.csat.labels ?? []}
          faces
          onChange={(v) => setDraft((d) => ({ ...d, csat: v }))}
        />
      </Card>

      <Card
        number={++n}
        title={form.ces.text}
        missing={missing("ces")}
        anchor={(el) => (anchors.current.ces = el)}
      >
        <FiveScale
          value={draft.ces}
          labels={form.ces.labels ?? []}
          onChange={(v) => setDraft((d) => ({ ...d, ces: v }))}
        />
      </Card>

      {form.questions.map((q) => (
        <Card
          key={q.id}
          number={++n}
          title={q.text}
          missing={missing(q.id)}
          anchor={(el) => (anchors.current[q.id] = el)}
        >
          <div
            role="radiogroup"
            className={clsx("grid gap-2", q.options.length === 3 ? "grid-cols-3" : "grid-cols-2")}
          >
            {q.options.map((o) => (
              <Choice
                key={o.value}
                selected={draft.answers[q.id] === o.value}
                onClick={() =>
                  setDraft((d) => ({ ...d, answers: { ...d.answers, [q.id]: o.value } }))
                }
                className="h-13 text-[15px]"
              >
                {o.label}
              </Choice>
            ))}
          </div>
        </Card>
      ))}

      <Card number={++n} title={form.good_text}>
        <p className="-mt-2 mb-3 flex items-center gap-1.5 text-sm text-ink-3">
          <ThumbsUp className="size-4 text-ok" aria-hidden /> Opcional. Toque todos los que
          apliquen.
        </p>
        <Departments
          form={form}
          selected={draft.good}
          blocked={draft.bad}
          tone="good"
          onToggle={(s) => toggle("good", s)}
        />
      </Card>

      <Card number={++n} title={form.bad_text}>
        <p className="-mt-2 mb-3 flex items-center gap-1.5 text-sm text-ink-3">
          <ThumbsDown className="size-4 text-danger" aria-hidden /> Opcional. Toque todos los que
          apliquen.
        </p>
        <Departments
          form={form}
          selected={draft.bad}
          blocked={draft.good}
          tone="bad"
          onToggle={(s) => toggle("bad", s)}
        />
      </Card>

      <Card number={++n} title={form.comment_text}>
        <label className="sr-only" htmlFor="survey-comment">
          Comentario (opcional)
        </label>
        <textarea
          id="survey-comment"
          rows={4}
          maxLength={form.comment_max}
          value={draft.comment}
          onChange={(e) => setDraft((d) => ({ ...d, comment: e.target.value }))}
          placeholder="Opcional"
          className="w-full rounded-2xl bg-surface-2 p-4 text-base ring-1 ring-line-strong outline-none ring-inset placeholder:text-ink-3 focus:bg-surface focus:ring-2 focus:ring-ink"
        />
      </Card>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <p className="text-sm text-ink-3 tabular-nums" aria-live="polite">
            {done} de {required.length}
          </p>
          <button
            type="button"
            onClick={submit}
            disabled={answer.isPending}
            className="h-13 flex-1 rounded-full bg-ink text-[15px] font-semibold text-white shadow-card transition hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-50"
          >
            {answer.isPending ? "Enviando…" : "Enviar respuestas"}
          </button>
        </div>
        {answer.error && (
          <p className="mx-auto mt-2 max-w-xl text-sm text-danger">{answer.error.message}</p>
        )}
      </div>
    </div>
  );
}

export function SurveyPage() {
  const { token = "" } = useParams();
  const survey = usePublicSurvey(token);

  if (survey.isPending) {
    return (
      <Shell>
        <p className="py-16 text-center text-ink-3">Cargando la encuesta…</p>
      </Shell>
    );
  }
  if (survey.error || !survey.data) {
    return (
      <Shell>
        <Notice icon={<Clock className="size-7 text-ink-3" aria-hidden />} title="Enlace no válido">
          No encontramos esta encuesta. Abra de nuevo el enlace que recibió por WhatsApp o por
          correo.
        </Notice>
      </Shell>
    );
  }
  const { state, center_name: center, form } = survey.data;
  return (
    <Shell center={center}>
      {state === "answered" && (
        <Notice
          icon={<CheckCircle2 className="size-7 text-ok" aria-hidden />}
          title="Ya respondió esta encuesta"
        >
          ¡Gracias! Su opinión ya llegó a {center}.
        </Notice>
      )}
      {state === "expired" && (
        <Notice
          icon={<Clock className="size-7 text-ink-3" aria-hidden />}
          title="La encuesta venció"
        >
          El enlace ya no está vigente. Gracias por su tiempo.
        </Notice>
      )}
      {state === "open" && form && <Questionnaire token={token} form={form} center={center} />}
    </Shell>
  );
}
