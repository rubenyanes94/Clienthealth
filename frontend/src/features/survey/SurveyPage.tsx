import { CheckCircle2, Clock, HeartPulse } from "lucide-react";
import type { ReactNode } from "react";
import { useParams } from "react-router";
import { useAnswerSurvey, usePublicSurvey } from "@/api/hooks";
import type { SurveyForm } from "@/api/types";
import { Notice, Questionnaire } from "./Questionnaire";

/** La encuesta que abre el paciente desde el enlace de WhatsApp, el correo o el QR (sin sesión). */

function PublicQuestionnaire({
  token,
  form,
  center,
}: {
  token: string;
  form: SurveyForm;
  center: string;
}) {
  const answer = useAnswerSurvey();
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
  return (
    <Questionnaire
      form={form}
      onSubmit={(payload) => answer.mutate({ token, ...payload })}
      pending={answer.isPending}
      error={answer.error?.message}
    />
  );
}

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
      {state === "open" && form && (
        <PublicQuestionnaire token={token} form={form} center={center} />
      )}
    </Shell>
  );
}
