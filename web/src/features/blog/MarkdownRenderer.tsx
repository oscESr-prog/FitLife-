import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  // Parse **bold** and *italic* safely into React elements without dangerouslySetInnerHTML
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[var(--fl-text-primary)]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return (
        <em key={idx} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  const blocks = content.trim().split(/\n\n+/);

  return (
    <div className="space-y-5 text-[var(--fl-text-secondary)] leading-relaxed text-[1.02rem]">
      {blocks.map((block, index) => {
        const trimmed = block.trim();
        if (trimmed.startsWith('## ')) {
          return (
            <h2
              key={index}
              className="text-2xl font-bold text-[var(--fl-text-primary)] pt-3 tracking-tight"
            >
              {trimmed.slice(3)}
            </h2>
          );
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h3
              key={index}
              className="text-lg font-bold text-[var(--fl-text-primary)] pt-2"
            >
              {trimmed.slice(4)}
            </h3>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={index}
              className="border-s-4 border-[var(--fl-carbs)] bg-[var(--fl-surface)] px-4 py-3 rounded-e-xl text-[var(--fl-text-primary)] m-0"
            >
              {renderInline(trimmed.slice(2))}
            </blockquote>
          );
        }
        const lines = trimmed.split('\n');
        if (lines.every((l) => l.trim().startsWith('- '))) {
          return (
            <ul key={index} className="list-disc pl-6 space-y-2">
              {lines.map((line, i) => (
                <li key={i}>{renderInline(line.trim().slice(2))}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
          return (
            <ol key={index} className="list-decimal pl-6 space-y-2">
              {lines.map((line, i) => (
                <li key={i}>{renderInline(line.trim().replace(/^\d+\.\s+/, ''))}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={index} className="m-0">
            {renderInline(trimmed)}
          </p>
        );
      })}
    </div>
  );
};
