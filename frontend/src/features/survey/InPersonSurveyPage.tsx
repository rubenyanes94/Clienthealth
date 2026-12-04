import { AlertTriangle, X } from "lucide-react";
import { useRef, useState } from "react";
import { useAnswerInPersonSurvey, useInPersonSurveyForm, useLastSurvey } from "@/api/hooks";
import type { PatientRef } from "@/api/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { formatDay, patientPhone } from "@/lib/format";
import { useNow } from "@/lib/useNow";
import { PatientDialog } from "../patients/PatientDialog";
import { PatientSearch } from "../patients/PatientSearch";
import { Questionnaire } from "./Questionnaire";

const COOLDOWN_DAYS = 7; // igual que SURVEY_COOLDOWN_DAYS: solo para el aviso

/**
 * Módulo Encuesta: el empleado elige (o registra) al paciente y este responde la encuesta de
 * servicio en la tableta, ahí mismo. Al pulsar «Enviar» queda registrada y la pantalla se limpia
 * para el próximo paciente.
 */
export function InPersonSurveyPage() {
  const [round, setRound] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  return (
    // `relative`: lo posicionado en absoluto (etiquetas sr-only) queda dentro de esta zona con
    // desplazamiento y no estira la página por debajo de la consola.
    <div ref={top} className="relative h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-3 py-3 sm:px-4 md:py-0">
        <PageHeader
          title="Encuesta"
          subtitle="Al terminar la atención, el paciente responde aquí mismo en la tableta. Toma 1 minuto."
        />
        <SurveyRound
          key={round}
          onSent={() => {
            setRound((r) => r + 1);
            top.current?.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>
    </div>
  );
}

function SurveyRound({ onSent }: { onSent: () => void }) {
  const toast = useToast();
  const survey = useInPersonSurveyForm();
  const answer = useAnswerInPersonSurvey();
  const patientSection = useRef<HTMLElement>(null);
  const [patient, setPatient] = useState<PatientRef | null>(null);
  const [missingPatient, setMissingPatient] = useState(false);

  return (
    <div className="space-y-3 pb-6">
      <section
        ref={patientSection}
        aria-label="Paciente"
        className="scroll-mt-4 rounded-3xl bg-surface p-5 shadow-card sm:p-6"
      >
        <h2 className="mb-4 flex items-center gap-3 text-base font-semibold">
          <Step n={1} /> ¿A quién atendió?
        </h2>
        <PatientStep
          patient={patient}
          onPatient={(p) => {
            setPatient(p);
            setMissingPatient(false);
          }}
          missing={missingPatient}
        />
      </section>

      <section aria-label="Encuesta de servicio" className="rounded-3xl bg-surface-2 p-3 sm:p-4">
        <h2 className="mb-1 flex items-center gap-3 px-2 pt-2 text-base font-semibold">
          <Step n={2} /> Encuesta de servicio
        </h2>
        <p className="mb-4 px-2 text-sm text-ink-3">
          Entréguele la tableta al paciente: responde las preguntas y pulsa «Enviar».
        </p>
        {survey.isPending && <p className="py-10 text-center text-ink-3">Cargando la encuesta…</p>}
        {survey.error && <p className="px-2 text-sm text-danger">{survey.error.message}</p>}
        {survey.data && (
          <Questionnaire
            embedded
            form={survey.data.form}
            pending={answer.isPending}
            error={answer.error?.message}
            onSubmit={(payload) => {
              if (!patient) {
                setMissingPatient(true);
                patientSection.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                return;
              }
              answer.mutate(
                { patient_id: patient.id, ...payload },
                {
                  onSuccess: () => {
                    toast.ok(`Encuesta de ${patient.first_name} enviada. ¡Gracias!`);
                    onSent();
                  },
                },
              );
            }}
          />
        )}
      </section>
    </div>
  );
}

function PatientStep({
  patient,
  onPatient,
  missing,
}: {
  patient: PatientRef | null;
  onPatient: (patient: PatientRef | null) => void;
  missing: boolean;
}) {
  const last = useLastSurvey(patient?.id ?? null);
  const now = useNow(60_000);
  const [q, setQ] = useState("");
  const [registering, setRegistering] = useState(false);

  const lastAt = last.data?.last_answered_at;
  const recent = lastAt && now - new Date(lastAt).getTime() < COOLDOWN_DAYS * 24 * 3_600_000;

  if (patient) {
    return (
      <>
        <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
          <Avatar name={`${patient.first_name} ${patient.last_name}`} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">
              {patient.first_name} {patient.last_name}
            </div>
            <div className="truncate text-sm text-ink-3">
              {patient.national_id} · {patientPhone(patient.phone)}
            </div>
          </div>
          <Button variant="ghost" onClick={() => onPatient(null)}>
            <X className="size-4" aria-hidden /> Cambiar
          </Button>
        </div>
        {recent && lastAt && (
          <p className="mt-3 flex gap-2 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Este paciente ya respondió una encuesta el {formatDay(lastAt)}. Hágale otra solo si es
            por una atención distinta.
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <PatientSearch
        id="survey-patient-search"
        q={q}
        onQuery={setQ}
        onPick={onPatient}
        onRegister={() => setRegistering(true)}
        error={missing ? "Elija al paciente (o regístrelo) antes de enviar la encuesta" : undefined}
      />
      <PatientDialog open={registering} onClose={() => setRegistering(false)} onSaved={onPatient} />
    </>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="flex size-7 items-center justify-center rounded-full bg-ink text-sm text-white tabular-nums">
      {n}
    </span>
  );
}
