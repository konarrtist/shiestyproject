import React from 'react';

interface NavItem {
  id: string;
  label: string;
  icon: any;
}

interface SectionNavProps {
  items: NavItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export default function SectionNav({ items, activeId, onChange }: SectionNavProps) {
  return (
    <nav className="flex flex-wrap justify-center gap-2 w-full px-4 mb-8">
      {items.map((item) => (
        <button 
          key={item.id}
          onClick={() => onChange(item.id)}
          className={`px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] transition-all border flex items-center gap-2 ${
            activeId === item.id 
              ? "bg-[#39FF14] text-black border-[#39FF14] shadow-[0_0_15px_rgba(57,255,20,0.4)]" 
              : "bg-black/90 text-[#39FF14] border-[#39FF14]/30 hover:border-[#39FF14] hover:text-white"
          }`}
        >
          <item.icon className="w-3.5 h-3.5" />
          {item.label}
        </button>
      ))}
    </nav>
  );
}
