import './globals.css';

export const metadata = {
  title: 'Cy-Graph | Network Attack Simulation',
  description: 'Simulate the Attack. Understand the Breach.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}