"use strict";

function getAuthView() {
  const requested = document.body.dataset.activeView || "login";
  return requested;
}

function setActiveView(viewName) {
  const forms = document.querySelectorAll("[data-auth-view]");
  const tabs = document.querySelectorAll(".auth-tab");
  const nextView = viewName || "login";

  document.body.dataset.activeView = nextView;

  forms.forEach((form) => {
    const isActive = form.dataset.authView === nextView;
    form.classList.toggle("is-active", isActive);
    form.setAttribute("aria-hidden", String(!isActive));
  });

  tabs.forEach((tab) => {
    const isActive = tab.dataset.authTarget === nextView;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-pressed", String(isActive));
  });

  const activeForm = document.querySelector(`[data-auth-view="${nextView}"]`);
  const firstInput = activeForm?.querySelector("input");
  if (firstInput) {
    window.requestAnimationFrame(() => firstInput.focus());
  }
}

function sanitizeDigits(input, maxLength) {
  if (!input) return;
  input.value = input.value.replace(/\D/g, "").slice(0, maxLength);
}

document.addEventListener("DOMContentLoaded", () => {
  setActiveView(getAuthView());

  document.querySelectorAll("[data-auth-target]").forEach((button) => {
    button.addEventListener("click", () => {
      setActiveView(button.dataset.authTarget);
    });
  });

  document.querySelectorAll('input[name="mobile"]').forEach((input) => {
    input.addEventListener("input", () => sanitizeDigits(input, 10));
  });

  const codeInput = document.querySelector('input[name="code"]');
  if (codeInput) {
    codeInput.addEventListener("input", () => sanitizeDigits(codeInput, 6));
  }
});
