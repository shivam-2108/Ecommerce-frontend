import { useCallback, useMemo, useState } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { ToastContext } from "./contexts";

const TOAST_STYLES = {
  success: {
    container: "bg-emerald-950 text-emerald-50 border-emerald-700/60",
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
  },
  error: {
    container: "bg-rose-950 text-rose-50 border-rose-700/60",
    icon: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />,
  },
  warning: {
    container: "bg-amber-950 text-amber-50 border-amber-700/60",
    icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
  },
  info: {
    container: "bg-slate-900 text-slate-50 border-slate-700/70",
    icon: <Info className="w-5 h-5 text-sky-400 shrink-0" />,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = "info", duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = useMemo(
    () => ({
      success: (msg, duration) => addToast(msg, "success", duration),
      error: (msg, duration) => addToast(msg, "error", duration),
      warning: (msg, duration) => addToast(msg, "warning", duration),
      info: (msg, duration) => addToast(msg, "info", duration),
    }),
    [addToast]
  );

  const contextValue = useMemo(
    () => ({ toast, removeToast }),
    [toast, removeToast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          return (
            <div
              key={item.id}
              className={`pointer-events-auto animate-slide-in flex items-start gap-3 px-4 py-3.5 rounded-xl border shadow-xl backdrop-blur-md ${style.container}`}
            >
              {style.icon}
              <p className="text-sm font-medium leading-snug flex-1">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="text-white/60 hover:text-white transition p-0.5 rounded"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
