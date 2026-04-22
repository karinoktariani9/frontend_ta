import 'bootstrap/dist/css/bootstrap.min.css';
import 'leaflet/dist/leaflet.css';
import './globals.css';
import SocketProvider from '@/app/(dashboard)/components/SocketProvider';

export const metadata = {
  title: 'Sistem Pelaporan Situasi Daerah dan Monitoring Potensi Konflik - Kesbangpol Sumatera Barat',
  description: 'Sistem Informasi Terpadu Pelaporan Situasi Daerah',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <SocketProvider>
          {children}
        </SocketProvider>
      </body>
    </html>
  );
}