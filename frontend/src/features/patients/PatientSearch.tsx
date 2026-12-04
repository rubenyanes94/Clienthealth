import { Search, UserPlus } from "lucide-react";
import { usePatientSearch } from "@/api/hooks";
import type { PatientRef } from "@/api/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { fieldClass } from "@/components/ui/Sheet";
import { patientPhone } from "@/lib/format";
import { useDebounced } from "@/lib/useDebounced";

/** Buscar un paciente registrado (nombre, cédula o teléfono) o pasar a registrar uno nuevo. */
export function PatientSearch({
  id,
  q,
  onQuery,
  onPick,
  onRegister,
  error,
}: {
  id: string;
  q: string;
  onQuery: (q: string) => void;
  onPick: (patient: PatientRef) => void;
  onRegister: () => void;
  error?: string;
}) {
  const results = usePatientSearch(useDebounced(q));
  return (
    <>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-3"
          aria-hidden
        />
        <label className="sr-only" htmlFor={id}>
          Buscar paciente
        </label>
        <input
          id={id}
          type="search"
          autoComplete="off"
          placeholder="Nombre, cédula o teléfono…"
          value={q}
          onChange={(e) => onQuery(e.target.value)}
          className={`${fieldClass} bg-surface pl-12`}
        />
      </div>
      <ul className="mt-2 max-h-52 space-y-1 overflow-y-auto">
        {results.data?.items.slice(0, 20).map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-surface active:bg-surface-3"
            >
              <Avatar name={`${p.first_name} ${p.last_name}`} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {p.first_name} {p.last_name}
                </span>
                <span className="block truncate text-xs text-ink-3">
                  {p.national_id} · {patientPhone(p.phone)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {results.data?.items.length === 0 && (
        <p className="py-3 text-center text-sm text-ink-3">
          {q ? "Ningún paciente coincide." : "Aún no hay pacientes registrados."}
        </p>
      )}
      <Button className="mt-2 w-full" onClick={onRegister}>
        <UserPlus className="size-4" aria-hidden /> Registrar paciente nuevo
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}
