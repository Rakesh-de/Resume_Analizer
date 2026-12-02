import "./globals.css";
import "../styles/dashboard.css";

import { AuthProvider } from "../context/AuthContext";

export const metadata = {
  title: "CareerPilot AI",
  description:
    "Your AI-powered career and placement assistant."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}