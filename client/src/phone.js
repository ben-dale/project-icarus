// Things only phones do. Each one is left out where the browser has no support.

export function vibrate() {
  navigator.vibrate?.(80);
}

// Returns a function that lets the screen turn off again.
export function keepScreenOn() {
  let lock = null;
  let stopped = false;

  // The browser lets go of the lock whenever the page is hidden.
  async function request() {
    if (document.visibilityState != "visible") {
      return;
    }
    try {
      lock = await navigator.wakeLock?.request("screen");
      if (stopped) {
        lock?.release();
      }
    } catch {
      // Refused, for example because the battery is low.
    }
  }

  document.addEventListener("visibilitychange", request);
  request();
  return () => {
    stopped = true;
    document.removeEventListener("visibilitychange", request);
    lock?.release();
  };
}
