import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SplashScreenProps {
  onFinished: () => void;
}

const easeOutExpo = [0.16, 1, 0.3, 1] as const;
const easeInOutSoft = [0.65, 0, 0.35, 1] as const;

export const SplashScreen = ({ onFinished }: SplashScreenProps) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const exitTimer = setTimeout(() => setVisible(false), 9200);
    const doneTimer = setTimeout(() => onFinished(), 10200);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinished]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(8px)" }}
          transition={{
            opacity: { duration: 0.9, ease: easeInOutSoft },
            filter: { duration: 1.0, ease: easeInOutSoft },
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-background via-background to-muted/50 will-change-[opacity,filter]"
          dir="rtl"
          style={{ transform: "translateZ(0)" }}
        >
          {/* Soft animated radial glow */}
          <motion.div
            aria-hidden
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ duration: 1.4, ease: easeOutExpo }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at center, hsl(var(--primary) / 0.12), transparent 60%)",
            }}
          />

          {/* Icon */}
          <motion.div
            initial={{ opacity: 0, scale: 0.6, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.08, y: -8 }}
            transition={{
              duration: 1.1,
              ease: easeOutExpo,
              delay: 0.05,
            }}
            className="mb-8 will-change-transform"
          >
            <motion.img
              src="/pwa-icon-512.png"
              alt="شجرة العائلة"
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl shadow-xl"
              animate={{ y: [0, -6, 0] }}
              transition={{
                duration: 3.6,
                ease: "easeInOut",
                repeat: Infinity,
                delay: 1.2,
              }}
            />
          </motion.div>

          {/* App Title */}
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.9, ease: easeOutExpo, delay: 0.25 }}
            className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent mb-3 will-change-transform"
          >
            شجرة العائلة
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.9, ease: easeOutExpo, delay: 0.4 }}
            className="text-sm sm:text-base text-muted-foreground mb-12 will-change-transform"
          >
            احفظ تاريخ عائلتك للأجيال القادمة
          </motion.p>

          {/* Loading dots */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: easeInOutSoft, delay: 0.55 }}
            className="flex gap-2 mb-16"
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="w-2 h-2 rounded-full bg-primary"
                animate={{ y: [0, -6, 0], opacity: [0.5, 1, 0.5] }}
                transition={{
                  duration: 1.2,
                  ease: "easeInOut",
                  repeat: Infinity,
                  delay: i * 0.15,
                }}
              />
            ))}
          </motion.div>

          {/* Developer credit */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 1.0, ease: easeOutExpo, delay: 0.7 }}
            className="absolute bottom-8 text-center px-4"
          >
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">
              تطوير وتصميم{" "}
              <a
                href="mailto:merghanigasimosman@gmail.com"
                className="text-primary hover:underline font-semibold"
              >
                ميرغني أبوالقاسم عثمان
              </a>
            </p>
            <p className="text-[10px] sm:text-xs text-muted-foreground/60">
              الإصدار 1.0.0 &bull; {new Date().getFullYear()}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
