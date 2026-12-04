import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { api, unwrap } from "./client";
import type {
  AgentIn,
  AgentPatch,
  CaseSearch,
  CaseStage,
  CaseTaskType,
  InboxFilter,
  PatientIn,
  Priority,
  SurveyAnswer,
  WpExport,
} from "./types";

export const keys = {
  me: ["me"] as const,
  inbox: (filter: InboxFilter) => ["inbox", filter] as const,
  conversation: (id: number) => ["conversation", id] as const,
  catalog: ["catalog"] as const,
  live: ["live"] as const,
};

export function useMe() {
  return useQuery({
    queryKey: keys.me,
    queryFn: async () => {
      const { data, response } = await api.GET("/api/auth/me");
      return response.ok ? (data ?? null) : null;
    },
    staleTime: 5 * 60_000,
  });
}

export function useInbox(filter: InboxFilter) {
  return useQuery({
    queryKey: keys.inbox(filter),
    queryFn: () => unwrap(api.GET("/api/inbox", { params: { query: { filter } } })),
  });
}

export function useConversation(id: number | null) {
  return useQuery({
    queryKey: keys.conversation(id ?? 0),
    enabled: id !== null,
    queryFn: () =>
      unwrap(
        api.GET("/api/conversations/{conversation_id}", {
          params: { path: { conversation_id: id! } },
        }),
      ),
    refetchInterval: 3_000,
    refetchIntervalInBackground: false,
  });
}

export function useCatalog() {
  return useQuery({
    queryKey: keys.catalog,
    queryFn: () => unwrap(api.GET("/api/catalog")),
    staleTime: 10 * 60_000,
  });
}

export function useLiveMetrics() {
  return useQuery({
    queryKey: keys.live,
    queryFn: () => unwrap(api.GET("/api/metrics/live")),
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
  });
}

/** Polling de cambios (§8): cada 4 s con la pestaña visible; invalida lo que cambió. */
export function useInboxChanges(enabled: boolean) {
  const queryClient = useQueryClient();
  const since = useRef<string | null>(null);
  return useQuery({
    queryKey: ["inbox-changes"],
    enabled,
    refetchInterval: 4_000,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      const result = await unwrap(
        api.GET("/api/inbox/changes", {
          params: {
            query: { since: since.current ?? new Date(Date.now() - 60_000).toISOString() },
          },
        }),
      );
      since.current = result.server_time;
      if (result.ids.length > 0) {
        await queryClient.invalidateQueries({ queryKey: ["inbox"] });
        await queryClient.invalidateQueries({ queryKey: keys.live });
        for (const id of result.ids) {
          await queryClient.invalidateQueries({ queryKey: keys.conversation(id) });
        }
      }
      return result;
    },
  });
}

const CASE_POLL_MS = 5_000;

export function useCases(search: CaseSearch) {
  return useQuery({
    queryKey: ["cases", search],
    queryFn: () => unwrap(api.POST("/api/cases/search", { body: search })),
    placeholderData: keepPreviousData,
    refetchInterval: CASE_POLL_MS,
    refetchIntervalInBackground: false,
  });
}

/** Situación de la sala. Sin datos de pacientes: solo conteos y tiempos. */
export function useCasesLive() {
  return useQuery({
    queryKey: ["cases-live"],
    queryFn: () => unwrap(api.GET("/api/cases/live")),
    refetchInterval: CASE_POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useCase(id: number) {
  return useQuery({
    queryKey: ["case", id],
    queryFn: () => unwrap(api.GET("/api/cases/{case_id}", { params: { path: { case_id: id } } })),
    refetchInterval: CASE_POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useCreateCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      patient_id: number;
      area_id: number;
      subject: string;
      description: string;
      priority: Priority;
      conversation_id: number | null;
    }) => unwrap(api.POST("/api/cases", { body })),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ["cases"] });
      await queryClient.invalidateQueries({ queryKey: ["cases-live"] });
      await queryClient.invalidateQueries({ queryKey: ["patient", created.patient.id] });
      if (created.conversation_id !== null) {
        await queryClient.invalidateQueries({
          queryKey: keys.conversation(created.conversation_id),
        });
      }
    },
  });
}

export function useCaseActions(id: number) {
  const queryClient = useQueryClient();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["case", id] });
    await queryClient.invalidateQueries({ queryKey: ["cases"] });
    await queryClient.invalidateQueries({ queryKey: ["cases-live"] });
  };
  const path = { params: { path: { case_id: id } } };
  return {
    stage: useMutation({
      mutationFn: (body: { stage: CaseStage; contact_reason_id?: number }) =>
        unwrap(api.POST("/api/cases/{case_id}/stage", { ...path, body })),
      // También si falla: lo normal es que otra tableta se haya adelantado.
      onSettled: refresh,
    }),
    transfer: useMutation({
      mutationFn: (area_id: number) =>
        unwrap(api.POST("/api/cases/{case_id}/transfer", { ...path, body: { area_id } })),
      onSettled: refresh,
    }),
    assign: useMutation({
      mutationFn: (agent_id: number) =>
        unwrap(api.POST("/api/cases/{case_id}/assign", { ...path, body: { agent_id } })),
      onSettled: refresh,
    }),
    take: useMutation({
      mutationFn: () => unwrap(api.POST("/api/cases/{case_id}/take", path)),
      onSettled: refresh,
    }),
    update: useMutation({
      mutationFn: (body: { subject: string; description: string; priority: Priority }) =>
        unwrap(api.PATCH("/api/cases/{case_id}", { ...path, body })),
      onSettled: refresh,
    }),
    note: useMutation({
      mutationFn: (body: string) =>
        unwrap(api.POST("/api/cases/{case_id}/notes", { ...path, body: { body } })),
      onSettled: refresh,
    }),
  };
}

export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: ["notifications"],
    enabled,
    queryFn: () => unwrap(api.GET("/api/notifications")),
    refetchInterval: CASE_POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useNotificationActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
  return {
    read: useMutation({
      mutationFn: (id: number) =>
        unwrap(
          api.POST("/api/notifications/{notification_id}/read", {
            params: { path: { notification_id: id } },
          }),
        ),
      onSettled: refresh,
    }),
    readAll: useMutation({
      mutationFn: () => unwrap(api.POST("/api/notifications/read-all")),
      onSettled: refresh,
    }),
  };
}

/** El chat del que nació un caso, en solo lectura. Se pide solo al abrirlo. */
export function useCaseConversation(caseId: number) {
  return useQuery({
    queryKey: ["case-conversation", caseId],
    queryFn: () =>
      unwrap(
        api.GET("/api/cases/{case_id}/conversation", { params: { path: { case_id: caseId } } }),
      ),
  });
}

export function useDirectory() {
  return useQuery({
    queryKey: ["directory"],
    queryFn: () => unwrap(api.GET("/api/directory")),
    staleTime: 5 * 60_000,
  });
}

/** Sin `apply`, solo calcula qué cambiaría; con `apply`, lo guarda. */
export function useDirectoryImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, apply }: { body: WpExport; apply: boolean }) =>
      unwrap(api.POST("/api/directory/import", { params: { query: { apply } }, body })),
    onSuccess: async (result) => {
      if (result.applied) await queryClient.invalidateQueries({ queryKey: ["directory"] });
    },
  });
}

export function useMyTasks() {
  return useQuery({
    queryKey: ["my-tasks"],
    queryFn: () => unwrap(api.GET("/api/cases/tasks/mine")),
    refetchInterval: CASE_POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useTaskActions(caseId: number) {
  const queryClient = useQueryClient();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["case", caseId] });
    await queryClient.invalidateQueries({ queryKey: ["my-tasks"] });
  };
  const taskPath = (taskId: number) => ({
    params: { path: { case_id: caseId, task_id: taskId } },
  });
  return {
    create: useMutation({
      mutationFn: (body: {
        type: CaseTaskType;
        assigned_agent_id: number;
        priority: Priority;
        notes: string;
      }) =>
        unwrap(
          api.POST("/api/cases/{case_id}/tasks", { params: { path: { case_id: caseId } }, body }),
        ),
      onSettled: refresh,
    }),
    complete: useMutation({
      mutationFn: (taskId: number) =>
        unwrap(api.POST("/api/cases/{case_id}/tasks/{task_id}/complete", taskPath(taskId))),
      onSettled: refresh,
    }),
    cancel: useMutation({
      mutationFn: (taskId: number) =>
        unwrap(api.POST("/api/cases/{case_id}/tasks/{task_id}/cancel", taskPath(taskId))),
      onSettled: refresh,
    }),
  };
}

export function usePatientSearch(q: string) {
  return useQuery({
    queryKey: ["patients", q],
    queryFn: () => unwrap(api.POST("/api/patients/search", { body: { q } })),
    placeholderData: keepPreviousData,
  });
}

export function usePatient(id: number) {
  return useQuery({
    queryKey: ["patient", id],
    queryFn: () =>
      unwrap(api.GET("/api/patients/{patient_id}", { params: { path: { patient_id: id } } })),
  });
}

export function useSavePatient(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: PatientIn) =>
      id === undefined
        ? unwrap(api.POST("/api/patients", { body }))
        : unwrap(
            api.PATCH("/api/patients/{patient_id}", {
              params: { path: { patient_id: id } },
              body,
            }),
          ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["patients"] });
      await queryClient.invalidateQueries({ queryKey: ["patient"] });
    },
  });
}

type Action = "accept" | "pending" | "resume" | "reopen";

export function useConversationActions(id: number) {
  const queryClient = useQueryClient();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["inbox"] });
    await queryClient.invalidateQueries({ queryKey: keys.conversation(id) });
    await queryClient.invalidateQueries({ queryKey: keys.live });
  };
  const path = { params: { path: { conversation_id: id } } };

  const simple = useMutation({
    mutationFn: (action: Action) => {
      switch (action) {
        case "accept":
          return unwrap(api.POST("/api/conversations/{conversation_id}/accept", path));
        case "pending":
          return unwrap(api.POST("/api/conversations/{conversation_id}/pending", path));
        case "resume":
          return unwrap(api.POST("/api/conversations/{conversation_id}/resume", path));
        case "reopen":
          return unwrap(api.POST("/api/conversations/{conversation_id}/reopen", path));
      }
    },
    onSuccess: refresh,
  });

  const send = useMutation({
    mutationFn: (body: { body: string; is_internal_note: boolean }) =>
      unwrap(api.POST("/api/conversations/{conversation_id}/messages", { ...path, body })),
    onSuccess: refresh,
  });

  const transfer = useMutation({
    mutationFn: (area_id: number) =>
      unwrap(
        api.POST("/api/conversations/{conversation_id}/transfer", { ...path, body: { area_id } }),
      ),
    onSuccess: refresh,
  });

  const close = useMutation({
    mutationFn: (body: { contact_reason_id: number; send_survey: boolean }) =>
      unwrap(api.POST("/api/conversations/{conversation_id}/close", { ...path, body })),
    onSuccess: refresh,
  });

  return { simple, send, transfer, close };
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      unwrap(api.POST("/api/auth/login", { body })),
    onSuccess: (agent) => queryClient.setQueryData(keys.me, agent),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.POST("/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      window.location.assign("/login");
    },
  });
}

export function useSimulateInbound() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { text: string; wa_id: string; name: string | null }) =>
      unwrap(api.POST("/api/dev/simulate-inbound", { body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["inbox"] }),
  });
}

export function useHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: () => unwrap(api.GET("/api/health")),
    staleTime: 60_000,
  });
}

/** Copiloto: el resultado siempre lo revisa el agente antes de usarlo. */
export function useCopilot(id: number) {
  const path = { params: { path: { conversation_id: id } } };
  return {
    summary: useMutation({
      mutationFn: () => unwrap(api.POST("/api/copilot/{conversation_id}/summary", path)),
    }),
    suggest: useMutation({
      mutationFn: () => unwrap(api.POST("/api/copilot/{conversation_id}/suggest", path)),
    }),
    rewrite: useMutation({
      mutationFn: (draft: string) =>
        unwrap(api.POST("/api/copilot/{conversation_id}/rewrite", { ...path, body: { draft } })),
    }),
    reason: useMutation({
      mutationFn: () => unwrap(api.POST("/api/copilot/{conversation_id}/reason", path)),
    }),
  };
}

export function useContactConsent(conversationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, optIn }: { contactId: number; optIn: boolean }) =>
      unwrap(
        api.PUT("/api/contacts/{contact_id}/consent", {
          params: { path: { contact_id: contactId } },
          body: { opt_in: optIn },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.conversation(conversationId) }),
  });
}

type MetricsQuery = { from: string; to: string; area_id?: number };

/** Indicadores del módulo de Casos (supervisores). */
export function useCaseMetrics(query: MetricsQuery) {
  const options = { params: { query } };
  const common = {
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  };
  return {
    overview: useQuery({
      queryKey: ["case-metrics", "overview", query],
      queryFn: () => unwrap(api.GET("/api/metrics/cases/overview", options)),
      ...common,
    }),
    byArea: useQuery({
      queryKey: ["case-metrics", "by-area", query],
      queryFn: () => unwrap(api.GET("/api/metrics/cases/by-area", options)),
      ...common,
    }),
    byAgent: useQuery({
      queryKey: ["case-metrics", "by-agent", query],
      queryFn: () => unwrap(api.GET("/api/metrics/cases/by-agent", options)),
      ...common,
    }),
    reasons: useQuery({
      queryKey: ["case-metrics", "reasons", query],
      queryFn: () => unwrap(api.GET("/api/metrics/cases/reasons", options)),
      ...common,
    }),
  };
}

export function useUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: () => unwrap(api.GET("/api/admin/agents")),
  });
}

/** Crea la cuenta y envía la invitación por correo. */
export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AgentIn) => unwrap(api.POST("/api/admin/agents", { body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useSaveUser(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AgentPatch) =>
      unwrap(
        api.PATCH("/api/admin/agents/{agent_id}", { params: { path: { agent_id: id } }, body }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      await queryClient.invalidateQueries({ queryKey: keys.me });
    },
  });
}

/** Reenvía la invitación o, si ya tiene contraseña, un enlace para restablecerla. */
export function useSendAccess() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (agentId: number) =>
      unwrap(
        api.POST("/api/admin/agents/{agent_id}/send-access", {
          params: { path: { agent_id: agentId } },
        }),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useRequestReset() {
  return useMutation({
    mutationFn: (email: string) =>
      unwrap(api.POST("/api/auth/password-reset/request", { body: { email } })),
  });
}

/** Por POST: el enlace del correo nunca viaja en una URL que quede en registros. */
export function useVerifyReset(token: string | null) {
  return useQuery({
    queryKey: ["password-reset", token],
    enabled: token !== null,
    retry: false,
    queryFn: () => unwrap(api.POST("/api/auth/password-reset/verify", { body: { token: token! } })),
  });
}

export function useConfirmReset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { token: string; new_password: string }) =>
      unwrap(api.POST("/api/auth/password-reset/confirm", { body })),
    onSuccess: (me) => queryClient.setQueryData(keys.me, me),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { current_password: string; new_password: string }) =>
      unwrap(api.POST("/api/auth/password", { body })),
  });
}

/** Indicadores (supervisores). Se refrescan cada minuto con la pestaña visible. */
export function useMetrics(query: MetricsQuery) {
  const options = { params: { query } };
  const common = {
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  };
  return {
    overview: useQuery({
      queryKey: ["metrics", "overview", query],
      queryFn: () => unwrap(api.GET("/api/metrics/overview", options)),
      ...common,
    }),
    byHour: useQuery({
      queryKey: ["metrics", "by-hour", query],
      queryFn: () => unwrap(api.GET("/api/metrics/by-hour", options)),
      ...common,
    }),
    byArea: useQuery({
      queryKey: ["metrics", "by-area", query],
      queryFn: () => unwrap(api.GET("/api/metrics/by-area", options)),
      ...common,
    }),
    byAgent: useQuery({
      queryKey: ["metrics", "by-agent", query],
      queryFn: () => unwrap(api.GET("/api/metrics/by-agent", options)),
      ...common,
    }),
    reasons: useQuery({
      queryKey: ["metrics", "reasons", query],
      queryFn: () => unwrap(api.GET("/api/metrics/reasons", options)),
      ...common,
    }),
    csatDaily: useQuery({
      queryKey: ["metrics", "csat-daily", query],
      queryFn: () => unwrap(api.GET("/api/metrics/csat-daily", options)),
      ...common,
    }),
  };
}

// --- Encuesta pública (sin sesión: el enlace personal es la credencial) ---------------------------

export function usePublicSurvey(token: string) {
  return useQuery({
    queryKey: ["public-survey", token],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: () => unwrap(api.POST("/api/public/surveys/open", { body: { token } })),
  });
}

export function useAnswerSurvey() {
  return useMutation({
    mutationFn: (body: SurveyAnswer) => unwrap(api.POST("/api/public/surveys/answer", { body })),
  });
}

/** Encuesta de satisfacción (NPS, CSAT, CES, preguntas y departamentos). Supervisores. */
export function useSatisfaction(
  query: MetricsQuery & { channel?: "case" | "whatsapp" | "in_person" },
) {
  const options = { params: { query } };
  const common = {
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  };
  return {
    overview: useQuery({
      queryKey: ["satisfaction", "overview", query],
      queryFn: () => unwrap(api.GET("/api/metrics/satisfaction", options)),
      ...common,
    }),
    comments: useQuery({
      queryKey: ["satisfaction", "comments", query],
      queryFn: () => unwrap(api.GET("/api/metrics/satisfaction/comments", options)),
      ...common,
    }),
  };
}

// --- Módulo Encuesta: el paciente responde en la tableta del personal -----------------------------

export function useLastSurvey(patientId: number | null) {
  return useQuery({
    queryKey: ["last-survey", patientId],
    enabled: patientId !== null,
    queryFn: () =>
      unwrap(
        api.GET("/api/surveys/in-person/check", { params: { query: { patient_id: patientId! } } }),
      ),
  });
}

export function useInPersonSurveyForm() {
  return useQuery({
    queryKey: ["in-person-survey-form"],
    staleTime: 10 * 60_000,
    queryFn: () => unwrap(api.GET("/api/surveys/in-person/form")),
  });
}

export function useAnswerInPersonSurvey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<SurveyAnswer, "token"> & { patient_id: number }) =>
      unwrap(api.POST("/api/surveys/in-person", { body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["last-survey"] }),
  });
}
