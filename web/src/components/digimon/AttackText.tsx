const TOKEN_RE = /(\[\[(?:circle|triangle|x)\]\])/g;

const TOKEN_LABELS: Record<string, string> = {
  '[[circle]]': 'Circle',
  '[[triangle]]': 'Triangle',
  '[[x]]': 'X',
};

export function AttackText({ text }: { text?: string | null }) {
  if (!text) return <span>—</span>;
  const parts = String(text).split(TOKEN_RE);

  return (
    <span>
      {parts.map((part, idx) => {
        const label = TOKEN_LABELS[part];
        if (!label) {
          return <span key={idx}>{part}</span>;
        }
        const iconName = label.toLowerCase();
        return (
          <img
            key={idx}
            src={`/assets/digimon/ui/${iconName}.svg`}
            alt={`[${label}]`}
            title={`${label} attack`}
            className="attack-inline-icon"
          />
        );
      })}
    </span>
  );
}
