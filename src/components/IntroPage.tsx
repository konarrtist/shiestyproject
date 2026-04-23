import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface IntroPageProps {
  onComplete: () => void;
}

export default function IntroPage({ onComplete }: IntroPageProps) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    // The animation is 6s based on the CSS
    const timer = setTimeout(() => {
      setShow(false);
      setTimeout(onComplete, 500); // Give time for fade out
    }, 7000);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div 
          className="shiesty-stage"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="intro-content">
            <video 
              autoPlay 
              loop 
              muted 
              playsInline
              className="absolute inset-0 w-full h-full object-cover opacity-40 z-[-1]"
            >
              <source src="https://ik.imagekit.io/shiesty/leaper.mov/ik-video.mp4?updatedAt=1776890610968" type="video/mp4" />
            </video>
            
            {/* The Leaper Animation */}
            <img 
              src="https://i.ibb.co/68v8yvQ/leaper-transparent.png" 
              alt="Leaper" 
              className="leaper-jump z-[0]"
              onError={(e) => { e.currentTarget.style.display = 'none' }}
            />

            <motion.h1 
              className="intro-title relative z-10"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.5, duration: 1 }}
            >
              INITIALIZING_SYNC
            </motion.h1>
            <motion.div
              className="text-[#39FF14] font-data text-xs tracking-tighter"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0, 1] }}
              transition={{ delay: 1.5, duration: 2, repeat: Infinity }}
            >
              ESTABLISHING_ENCRYPTED_CONNECTION...
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
