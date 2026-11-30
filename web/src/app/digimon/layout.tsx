export default function DigimonLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div data-game="digimon" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      {children}
    </div>
  );
}
