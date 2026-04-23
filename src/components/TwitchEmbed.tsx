import React from 'react';

export default function TwitchEmbed({ channel }: { channel: string }) {
  if (!channel) return null;
  
  return (
    <div className="raider-box p-4 bg-[#0a0a0a] border border-[#222]">
      <h3 className="text-[10px] font-black text-[#6441a5] uppercase tracking-widest mb-4 flex items-center gap-2">
        <div className="w-1.5 h-1.5 bg-[#6441a5] animate-pulse" />
        Live Feed: {channel}
      </h3>
      <iframe
        src={`https://player.twitch.tv/?channel=${channel}&parent=${window.location.hostname}`}
        height="300"
        width="100%"
        allowFullScreen
        className="border-none"
      ></iframe>
    </div>
  );
}
