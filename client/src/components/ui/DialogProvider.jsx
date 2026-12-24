import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { ConfirmModal } from "./ConfirmModal.jsx";
import { PromptModal } from "./PromptModal.jsx";

const DialogContext = createContext(null);

export function DialogProvider({ children }) {
  const [confirmState, setConfirmState] = useState(null);
  const [promptState, setPromptState] = useState(null);
  const resolverRef = useRef(null);

  const confirm = useCallback((options) => {
    const normalized = typeof options === "string" ? { message: options } : options || {};
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setConfirmState({
        title: normalized.title || "Confirm Action",
        message: normalized.message || "",
        confirmLabel: normalized.confirmLabel || "Confirm",
        cancelLabel: normalized.cancelLabel || "Cancel",
        tone: normalized.tone || "primary",
      });
    });
  }, []);

  const prompt = useCallback((options) => {
    const normalized = typeof options === "string" ? { message: options } : options || {};
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setPromptState({
        title: normalized.title || "Enter Details",
        message: normalized.message || "",
        label: normalized.label || "",
        placeholder: normalized.placeholder || "",
        defaultValue: normalized.defaultValue || "",
        required: normalized.required !== false,
        multiline: Boolean(normalized.multiline),
        confirmLabel: normalized.confirmLabel || "Submit",
        cancelLabel: normalized.cancelLabel || "Cancel",
      });
    });
  }, []);

  function closeConfirm(result) {
    setConfirmState(null);
    const fn = resolverRef.current;
    resolverRef.current = null;
    fn?.(result);
  }

  function closePrompt(result) {
    setPromptState(null);
    const fn = resolverRef.current;
    resolverRef.current = null;
    fn?.(result);
  }

  return (
    <DialogContext.Provider value={{ confirm, prompt }}>
      {children}
      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        cancelLabel={confirmState?.cancelLabel}
        tone={confirmState?.tone}
        onConfirm={() => closeConfirm(true)}
        onCancel={() => closeConfirm(false)}
      />
      <PromptModal
        open={Boolean(promptState)}
        title={promptState?.title}
        message={promptState?.message}
        label={promptState?.label}
        placeholder={promptState?.placeholder}
        defaultValue={promptState?.defaultValue}
        required={promptState?.required}
        multiline={promptState?.multiline}
        confirmLabel={promptState?.confirmLabel}
        cancelLabel={promptState?.cancelLabel}
        onSubmit={(val) => closePrompt(val)}
        onCancel={() => closePrompt(null)}
      />
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error("useDialog must be used inside a DialogProvider");
  }
  return ctx;
}
