import React from 'react';

interface EditorialRendererProps {
  content: string;
}

export function EditorialRenderer({ content }: EditorialRendererProps) {
  const blocks = content
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6 text-[#272B33] dark:text-white/80 leading-[1.8] text-[17px]">
      {blocks.map((block, index) => {
        if (block.startsWith('## ')) {
          return (
            <h2
              key={index}
              className="text-2xl sm:text-[28px] font-extrabold text-[#0E1015] dark:text-white pt-4 leading-tight"
            >
              {block.slice(3).trim()}
            </h2>
          );
        }

        if (block.startsWith('### ')) {
          return (
            <h3
              key={index}
              className="text-xl font-bold text-[#0E1015] dark:text-white pt-2 leading-snug"
            >
              {block.slice(4).trim()}
            </h3>
          );
        }

        const lines = block.split('\n').map((l) => l.trim());
        const isBulletList = lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

        if (isBulletList) {
          return (
            <ul key={index} className="space-y-2.5 pl-1">
              {lines.map((line, li) => (
                <li key={li} className="flex items-start gap-3">
                  <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#FF1935] shrink-0" />
                  <span>{line.slice(2).trim()}</span>
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="text-[#353A44] dark:text-white/75">
            {block}
          </p>
        );
      })}
    </div>
  );
}
