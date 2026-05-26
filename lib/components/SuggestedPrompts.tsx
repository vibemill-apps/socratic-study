interface SuggestedPromptsProps {
  prompts: string[];
  onSelect: (text: string) => void;
}

export default function SuggestedPrompts({ prompts, onSelect }: SuggestedPromptsProps) {
  return (
    <div className="flex flex-wrap gap-2 px-1 py-2 border-b border-gray-100">
      {prompts.map((prompt, i) => (
        <button
          key={i}
          onClick={() => onSelect(prompt)}
          className="text-xs bg-gray-100 hover:bg-indigo-50 hover:text-indigo-700 text-gray-600 px-3 py-1.5 rounded-full transition-colors whitespace-nowrap"
        >
          {prompt.length > 30 ? prompt.slice(0, 30) + "…" : prompt}
        </button>
      ))}
    </div>
  );
}
