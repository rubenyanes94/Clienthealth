import { createBrowserRouter, Navigate } from "react-router";
import { AppShell } from "./AppShell";
import { ForgotPasswordPage } from "./features/auth/ForgotPasswordPage";
import { LoginPage } from "./features/auth/LoginPage";
import { ResetPasswordPage } from "./features/auth/ResetPasswordPage";
import { RequireAuth } from "./features/auth/RequireAuth";
import { CaseDetailPage } from "./features/cases/CaseDetailPage";
import { CasesPage } from "./features/cases/CasesPage";
import { ConversationLogPage } from "./features/inbox/ConversationLogPage";
import { InboxPage } from "./features/inbox/InboxPage";
import { PatientDetailPage } from "./features/patients/PatientDetailPage";
import { PatientsPage } from "./features/patients/PatientsPage";
import { RequirePermission } from "./features/auth/RequirePermission";
import { DirectoryPage } from "./features/directory/DirectoryPage";
import { InPersonSurveyPage } from "./features/survey/InPersonSurveyPage";
import { SurveyPage } from "./features/survey/SurveyPage";
import { UsersPage } from "./features/users/UsersPage";
import { LazyPanelsPage, LazyReportsPage } from "./features/metrics/lazy";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/recuperar", element: <ForgotPasswordPage /> },
  { path: "/restablecer", element: <ResetPasswordPage /> },
  // Pública: la abre el paciente desde el enlace de WhatsApp, el correo o el QR.
  { path: "/encuesta/:token", element: <SurveyPage /> },
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/casos" replace /> },
      { path: "conversaciones", element: <InboxPage /> },
      { path: "conversaciones/:id", element: <InboxPage /> },
      { path: "conversaciones/:id/registro", element: <ConversationLogPage /> },
      { path: "casos", element: <CasesPage /> },
      { path: "casos/:id", element: <CaseDetailPage /> },
      {
        path: "paneles",
        element: <LazyPanelsPage />,
      },
      {
        path: "informes",
        element: <LazyReportsPage />,
      },
      { path: "pacientes", element: <PatientsPage /> },
      { path: "pacientes/:id", element: <PatientDetailPage /> },
      {
        path: "encuesta",
        element: (
          <RequirePermission
            permission="surveys.conduct"
            message="La encuesta en la tableta no está disponible para su cuenta."
          >
            <InPersonSurveyPage />
          </RequirePermission>
        ),
      },
      {
        path: "directorio",
        element: (
          <RequirePermission
            permission="directory.view"
            message="El directorio no está disponible para su cuenta."
          >
            <DirectoryPage />
          </RequirePermission>
        ),
      },
      { path: "usuarios", element: <UsersPage /> },
      { path: "contactos", element: <Navigate to="/pacientes" replace /> },
      { path: "*", element: <Navigate to="/casos" replace /> },
    ],
  },
]);
