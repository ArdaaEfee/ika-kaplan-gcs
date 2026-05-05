import "./globals.css";

export const metadata = {
  title: "SİHA Ground Control Station",
  description: "Web-based Ground Control Station for Armed Unmanned Aerial Vehicles",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
