export default function OctopathLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div data-game="octopath" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      {children}
    </div>
  );
}
