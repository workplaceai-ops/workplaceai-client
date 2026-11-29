import { createBrowserRouter } from "react-router-dom";

import Layout from "../components/layout/Layout";
import { DocumentUpload } from "../features/documents";

// Replace this with your actual authentication context.
const accessToken = "";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        path: "team-lead/documents",
        element: (
          <DocumentUpload
            userRole="team_lead"
            accessToken={accessToken}
          />
        ),
      },
    ],
  },
]);