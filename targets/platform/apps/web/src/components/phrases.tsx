export function Phrases({ text }: { text: string }) {
  const phrases = text.split('|')
  if (phrases.length === 1) return text
  return phrases.map((phrase) => (
    <span key={phrase} className="inline-block">
      {phrase}
    </span>
  ))
}
