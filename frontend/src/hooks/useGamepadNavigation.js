import { useCallback, useEffect, useRef, useState } from "react";

function visibleItems() {
  return [...document.querySelectorAll("[data-gamepad-item]")].filter((element) => {
    if (element.disabled || element.getAttribute("aria-disabled") === "true") return false;
    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0;
  });
}

function center(element) {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function nextInDirection(current, items, direction) {
  if (!items.length) return null;
  const origin = center(current);
  const vectors = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  const [dx, dy] = vectors[direction];
  let best = null;
  let bestScore = Infinity;
  for (const item of items) {
    if (item === current) continue;
    const point = center(item);
    const vx = point.x - origin.x;
    const vy = point.y - origin.y;
    const forward = vx * dx + vy * dy;
    if (forward <= 4) continue;
    const perpendicular = Math.abs(vx * dy - vy * dx);
    const score = forward + perpendicular * 2.2;
    if (score < bestScore) {
      best = item;
      bestScore = score;
    }
  }
  if (best) return best;
  return direction === "left" || direction === "up" ? items[0] : items[items.length - 1];
}

export function useGamepadNavigation({
  confirmButton = "south",
  onBack,
  onQuickMenu,
  onToggleFavorite,
  routeKey = "",
  enabled = true,
} = {}) {
  const [controller, setController] = useState(null);
  const previousButtons = useRef([]);
  const lastMove = useRef(0);
  const callbacks = useRef({ onBack, onQuickMenu, onToggleFavorite });
  callbacks.current = { onBack, onQuickMenu, onToggleFavorite };

  const focusItem = useCallback((element) => {
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }, []);

  const move = useCallback((direction) => {
    const items = visibleItems();
    if (!items.length) return;
    const current = items.includes(document.activeElement) ? document.activeElement : null;
    focusItem(nextInDirection(current, items, direction));
  }, [focusItem]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!document.activeElement || !document.activeElement.hasAttribute("data-gamepad-item")) {
        focusItem(visibleItems()[0]);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [routeKey, focusItem]);

  useEffect(() => {
    if (!enabled) return undefined;
    let animationFrame;
    const poll = () => {
      const gamepads = [...(navigator.getGamepads?.() || [])].filter(Boolean);
      const gamepad = gamepads[0];
      setController(gamepad ? { id: gamepad.id, index: gamepad.index } : null);
      if (gamepad) {
        const buttons = gamepad.buttons.map((button) => button.pressed);
        const pressed = (index) => buttons[index] && !previousButtons.current[index];
        const [x = 0, y = 0] = gamepad.axes;
        const now = performance.now();
        let direction = null;
        if (pressed(12)) direction = "up";
        else if (pressed(13)) direction = "down";
        else if (pressed(14)) direction = "left";
        else if (pressed(15)) direction = "right";
        else if (now - lastMove.current > 190 && (Math.abs(x) > 0.58 || Math.abs(y) > 0.58)) {
          direction = Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : (y > 0 ? "down" : "up");
          lastMove.current = now;
        }
        if (direction) move(direction);
        const active = document.activeElement;
        const editing = active && (["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName));
        const confirmIndex = confirmButton === "north" ? 1 : 0;
        if (!editing && pressed(confirmIndex)) active?.click?.();
        if (!editing && pressed(1) && confirmButton !== "north") callbacks.current.onBack?.();
        if (!editing && pressed(0) && confirmButton === "north") callbacks.current.onBack?.();
        if (pressed(2)) {
          const gameId = active?.dataset?.gameId;
          if (gameId) {
            callbacks.current.onToggleFavorite?.(Number(gameId), active);
            document.querySelector(`[data-favorite-game-id="${gameId}"]`)?.click();
          }
        }
        const guide = [12, 16, 17].some((index) => pressed(index));
        const selectStart = pressed(6) && buttons[7];
        if (guide || selectStart) callbacks.current.onQuickMenu?.();
        previousButtons.current = buttons;
      } else {
        previousButtons.current = [];
      }
      animationFrame = requestAnimationFrame(poll);
    };
    animationFrame = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(animationFrame);
  }, [confirmButton, enabled, move]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const active = document.activeElement;
      const editing = active && (["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName));
      if (event.key === "F1") {
        event.preventDefault();
        callbacks.current.onQuickMenu?.();
      } else if (event.key === "Escape") {
        event.preventDefault();
        callbacks.current.onBack?.();
      } else if (!editing && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        move(event.key.replace("Arrow", "").toLowerCase());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [move]);

  return { controller, move };
}
