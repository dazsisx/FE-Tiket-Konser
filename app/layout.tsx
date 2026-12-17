import "./globals.css";
import Navbar from "@/components/navbar/conditional-navbar";
import { AuthProvider } from "@/contexts/AuthContext";
import { KategoriProvider } from "@/contexts/KategoriContext";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <AuthProvider>
          <KategoriProvider>
            <Navbar />
            {children}
          </KategoriProvider>
        </AuthProvider>
      </body>
    </html>
  );
}