// script.js (updated: auto-resize display + overflow handling)

const resultDisplay = document.getElementById("result");
const themeSwitch = document.getElementById("themeSwitch");
const themeLabel = document.getElementById("themeLabel");
const clickSound = document.getElementById("clickSound");

let currentInput = "";

/* ------------------- SOUND CLICK ------------------- */
function playClick() {
  if (!clickSound) return;
  try {
    clickSound.currentTime = 0;
    clickSound.play();
  } catch (e) {
    // ignore autoplay restrictions
  }
}

/* ------------------- ADJUST FONT SIZE TO FIT ------------------- */
function adjustFontSize() {
  // start from default and shrink until fits
  if (!resultDisplay) return;
  const containerWidth = resultDisplay.parentElement.clientWidth - 28; // some padding buffer
  let fontSize = 40; // default in px (same as css)
  const minFontSize = 16; // minimal readable size
  resultDisplay.style.fontSize = fontSize + "px";

  // allow the browser to render then measure
  // shrink while text width > container width
  while (fontSize > minFontSize && resultDisplay.scrollWidth > containerWidth) {
    fontSize -= 1;
    resultDisplay.style.fontSize = fontSize + "px";
  }
  // if still overflow, use smaller transform scale as last resort
  if (resultDisplay.scrollWidth > containerWidth) {
    const scale = containerWidth / resultDisplay.scrollWidth;
    resultDisplay.style.transform = `scale(${scale})`;
    resultDisplay.style.transformOrigin = "right center";
  } else {
    resultDisplay.style.transform = "";
  }
}

/* ------------------- UPDATE DISPLAY ------------------- */
function updateDisplay() {
  // if empty show 0
  const text = currentInput || "0";
  // set full text as title so user can hover to see full value
  resultDisplay.textContent = text;
  resultDisplay.setAttribute("title", text);

  // resize font to fit
  requestAnimationFrame(adjustFontSize);
}

/* ------------------- INPUT LENGTH & FORMATTING HELPERS ------------------- */
const MAX_INPUT_CHARS = 100; // safety cap for full expression length

function sanitizeAppend(char) {
  // prevent ridiculously long inputs
  if (currentInput.length >= MAX_INPUT_CHARS) return;
  currentInput += char;
}

/* ------------------- BASIC INPUT ------------------- */
function handleInput(value) {
  playClick();

  if (!isNaN(value) || value === ".") {
    sanitizeAppend(value);
    updateDisplay();
    return;
  }

  if (["+", "-", "*", "/", "%"].includes(value)) {
    // prevent double operators (e.g., 5++3)
    if (currentInput === "") return; // don't start with operator
    const lastChar = currentInput.slice(-1);
    if (["+", "-", "*", "/", "%", "."].includes(lastChar)) {
      // replace last operator with new one
      currentInput = currentInput.slice(0, -1) + value;
    } else {
      sanitizeAppend(value);
    }
    updateDisplay();
    return;
  }

  if (value === "AC") {
    currentInput = "";
    updateDisplay();
    return;
  }

  if (value === "DEL") {
    currentInput = currentInput.slice(0, -1);
    updateDisplay();
    return;
  }

  if (value === "=") {
    try {
      // replace visual operators if any
      const expr = currentInput.replace(/×/g, "*").replace(/÷/g, "/");
      // basic safety: disallow letters
      if (/[a-zA-Z]/.test(expr)) throw "Invalid";
      let result = eval(expr);

      // if result is a long number, use toPrecision to keep readability
      if (typeof result === "number" && !isFinite(result)) {
        currentInput = "Infinity";
      } else if (typeof result === "number") {
        const abs = Math.abs(result);
        if (
          (abs !== 0 && (abs >= 1e12 || abs < 1e-6)) ||
          result.toString().length > 20
        ) {
          // use exponential notation with reasonable digits
          currentInput = Number(result)
            .toExponential(10)
            .replace(/(?:\.0+|(\.\d+?)0+)e/, "$1e");
        } else {
          // round to avoid long floating artifacts
          currentInput = parseFloat(result.toPrecision(12)).toString();
        }
      } else {
        currentInput = String(result);
      }
      updateDisplay();
    } catch (err) {
      currentInput = "Error";
      updateDisplay();
      // small shake animation for error (optional)
      flashError();
    }
    return;
  }
}

/* ------------------- SCIENTIFIC MODE ------------------- */
function scientific(type) {
  playClick();

  try {
    // if expression has operators, try evaluate first
    let num;
    if (/[+\-*/%]/.test(currentInput)) {
      num = eval(currentInput.replace(/×/g, "*").replace(/÷/g, "/"));
    } else {
      num = parseFloat(currentInput);
    }

    if (isNaN(num)) throw "Invalid";

    let res;
    switch (type) {
      case "sin":
        res = Math.sin((num * Math.PI) / 180);
        break;
      case "cos":
        res = Math.cos((num * Math.PI) / 180);
        break;
      case "tan":
        res = Math.tan((num * Math.PI) / 180);
        break;
      case "sqrt":
        res = Math.sqrt(num);
        break;
      case "log":
        res = Math.log10(num);
        break;
      case "ln":
        res = Math.log(num);
        break;
      case "pow2":
        res = Math.pow(num, 2);
        break;
      case "inverse":
        res = 1 / num;
        break;
      default:
        res = num;
    }

    // format result with precision & exponential fallback
    if (!isFinite(res)) {
      currentInput = "Infinity";
    } else {
      const abs = Math.abs(res);
      if (
        (abs !== 0 && (abs >= 1e12 || abs < 1e-6)) ||
        String(res).length > 20
      ) {
        currentInput = Number(res).toExponential(10);
      } else {
        currentInput = parseFloat(res.toPrecision(12)).toString();
      }
    }

    updateDisplay();
  } catch (e) {
    currentInput = "Error";
    updateDisplay();
    flashError();
  }
}

/* small visual feedback on error */
function flashError() {
  const el = resultDisplay.parentElement;
  el.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-8px)" },
      { transform: "translateX(8px)" },
      { transform: "translateX(0)" },
    ],
    { duration: 300, easing: "ease-in-out" }
  );
}

/* ------------------- EVENT BUTTON CLICK ------------------- */
document.querySelectorAll(".btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.key;
    const sci = btn.dataset.sci;

    if (key) handleInput(key);
    if (sci) scientific(sci);
  });
});

/* ------------------- KEYBOARD SUPPORT ------------------- */
document.addEventListener("keydown", (e) => {
  let key = e.key;

  if (!isNaN(key) || key === ".") return handleInput(key);
  if (["+", "-", "*", "/", "%"].includes(key)) return handleInput(key);
  if (key === "Enter") return handleInput("=");
  if (key === "Backspace") return handleInput("DEL");
  if (key === "Escape") return handleInput("AC");
});

/* ------------------- THEME MODE ------------------- */
function applyTheme(isDark) {
  if (isDark) {
    document.body.classList.add("darkmode");
    if (themeLabel) themeLabel.textContent = "Dark Mode";
    if (themeSwitch) themeSwitch.checked = true;
  } else {
    document.body.classList.remove("darkmode");
    if (themeLabel) themeLabel.textContent = "Light Mode";
    if (themeSwitch) themeSwitch.checked = false;
  }
}

/* Toggle Manual */
if (themeSwitch) {
  themeSwitch.addEventListener("change", () => {
    playClick();
    applyTheme(themeSwitch.checked);
    localStorage.setItem("theme", themeSwitch.checked ? "dark" : "light");
  });
}

/* Auto Theme (siang = light, malam = dark) */
(function autoTheme() {
  const saved = localStorage.getItem("theme");

  if (saved) {
    applyTheme(saved === "dark");
    return;
  }

  const hour = new Date().getHours();
  if (hour >= 18 || hour <= 6) {
    applyTheme(true);
  } else {
    applyTheme(false);
  }
})();

// initial render
updateDisplay();
