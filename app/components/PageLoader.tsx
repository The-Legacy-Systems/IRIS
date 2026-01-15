"use client";

import { motion, AnimatePresence } from "framer-motion";
import { IrisLogo } from "./iris/IrisLogo"; // Path check kar lena sahi ho

interface PageLoaderProps {
  isVisible: boolean; 
}

export default function PageLoader({ isVisible }: PageLoaderProps) {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-background/80 backdrop-blur-md"
        >
          <div className="relative flex flex-col items-center">
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute w-32 h-32 bg-primary/30 rounded-full blur-2xl"
            />
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }}>
              <IrisLogo size="lg" />
            </motion.div>
            <p className="mt-4 font-display text-sm font-medium text-gradient animate-pulse">
              LOADING IRIS...
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}