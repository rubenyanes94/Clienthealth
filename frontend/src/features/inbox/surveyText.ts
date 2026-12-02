import type { Survey } from "@/api/types";

export const SURVEY_STATUS_TEXT: Record<Survey["status"], string> = {
  sent: "Encuesta enviada",
  answered: "Encuesta respondida",
  expired: "Encuesta sin respuesta",
  failed: "Encuesta no enviada",
};
