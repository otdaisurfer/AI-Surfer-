import { motion } from "framer-motion";
import { createStableRandom } from "../../lib/stableRandom";

export default function BioluminescentParticles() {
  const random = createStableRandom(0x5f3759df);
  const particles = Array.from({ length: 25 }, (_, index) => ({
    index,
    left: `${random() * 100}%`,
    top: `${random() * 100}%`,
    duration: 4 + random() * 5,
    delay: random() * 5,
  }));

  return (
    <div
      className="
        absolute
        inset-0
        overflow-hidden
        pointer-events-none
        z-0
      "
    >
      {particles.map((particle) => (
        <motion.div
          key={particle.index}
          className="
            absolute
            w-2
            h-2
            rounded-full
            bg-cyan-300/60
            blur-sm
          "
          style={{
            left: particle.left,
            top: particle.top,
          }}
          animate={{
            y: [0, -40, 0],
            opacity: [0.2, 1, 0.2],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: particle.duration,
            repeat: Infinity,
            delay: particle.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}