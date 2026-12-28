// Shared UI primitives — buttons, inputs, cards. All motion < 300ms.
import { motion, type HTMLMotionProps } from "motion/react";
import type { InputHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "saffron" | "outline" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-leaf text-cream hover:bg-leaf-dark",
  saffron: "bg-turmeric text-leaf-deep hover:bg-amber-400",
  outline: "border-2 border-leaf/20 bg-white text-leaf hover:border-fresh hover:text-fresh",
  ghost: "text-ink-soft hover:bg-leaf/5 hover:text-leaf",
  danger: "bg-chilli text-white hover:bg-red-600",
};

export function Button({
  variant = "primary",
  className = "",
  children,
  ...rest
}: HTMLMotionProps<"button"> & { variant?: Variant }) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-display font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-3xl border border-leaf/10 bg-white shadow-sm ${className}`}>
      {children}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = "", id, ...rest }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-ink placeholder:text-ink-soft/50 transition focus:border-fresh focus:outline-none focus:ring-2 focus:ring-fresh/20 ${
          error ? "border-chilli" : "border-leaf/15"
        } ${className}`}
        {...rest}
      />
      {error && <p className="mt-1.5 text-xs font-medium text-chilli">{error}</p>}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-chilli/25 bg-chilli/5 text-chilli",
    success: "border-fresh/25 bg-fresh/5 text-fresh",
    info: "border-turmeric/30 bg-turmeric/10 text-amber-700",
  }[tone];
  return <p className={`rounded-xl border px-4 py-3 text-sm font-medium ${styles}`}>{children}</p>;
}
