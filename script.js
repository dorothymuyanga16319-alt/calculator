const display = document.getElementById("display");
const history = document.getElementById("history");
const keyboard = document.getElementById("keyboard");
const angleMode = document.getElementById("angleMode");

let expression = "";
let angle = "DEG";

function formatNumber(value) {
  if (!Number.isFinite(value)) return "Error";
  if (Object.is(value, -0)) value = 0;
  const rounded = Number.parseFloat(value.toPrecision(12));
  return String(rounded);
}

class Parser {
  constructor(input) {
    this.input = input.replace(/pi/g, String(Math.PI)).replace(/\s/g, "");
    this.index = 0;
  }

  parse() {
    const value = this.add();
    if (this.index !== this.input.length) throw new Error("Invalid expression");
    return value;
  }

  add() {
    let value = this.multiply();
    while (this.index < this.input.length) {
      if (this.peek("+")) value += this.multiply();
      else if (this.peek("-")) value -= this.multiply();
      else break;
    }
    return value;
  }

  multiply() {
    let value = this.power();
    while (this.index < this.input.length) {
      if (this.peek("*")) value *= this.power();
      else if (this.peek("/")) {
        const divisor = this.power();
        if (divisor === 0) throw new Error("Cannot divide by zero");
        value /= divisor;
      } else break;
    }
    return value;
  }

  power() {
    let value = this.unary();
    if (this.peek("^")) value = Math.pow(value, this.power());
    return value;
  }

  unary() {
    if (this.peek("+")) return this.unary();
    if (this.peek("-")) return -this.unary();
    return this.primary();
  }

  primary() {
    if (this.peek("(")) {
      const value = this.add();
      if (!this.peek(")")) throw new Error("Missing bracket");
      return value;
    }

    const functionMatch = this.input.slice(this.index).match(/^(sin|cos|tan|ln|log|sqrt)(?=\()/);
    if (functionMatch) {
      this.index += functionMatch[1].length;
      if (!this.peek("(")) throw new Error("Invalid function");
      const value = this.add();
      if (!this.peek(")")) throw new Error("Missing bracket");
      return this.applyFunction(functionMatch[1], value);
    }

    const numberMatch = this.input.slice(this.index).match(/^((\d+(\.\d*)?)|(\.\d+))/);
    if (!numberMatch) throw new Error("Invalid expression");
    this.index += numberMatch[0].length;
    return Number(numberMatch[0]);
  }

  applyFunction(name, value) {
    if (name === "sin") return Math.sin(angle === "DEG" ? value * Math.PI / 180 : value);
    if (name === "cos") return Math.cos(angle === "DEG" ? value * Math.PI / 180 : value);
    if (name === "tan") return Math.tan(angle === "DEG" ? value * Math.PI / 180 : value);
    if (name === "ln") {
      if (value <= 0) throw new Error("Invalid logarithm");
      return Math.log(value);
    }
    if (name === "log") {
      if (value <= 0) throw new Error("Invalid logarithm");
      return Math.log10(value);
    }
    if (name === "sqrt") {
      if (value < 0) throw new Error("Invalid square root");
      return Math.sqrt(value);
    }
  }

  peek(token) {
    if (this.input[this.index] !== token) return false;
    this.index++;
    return true;
  }
}

function updateDisplay() {
  display.textContent = expression || "0";
  display.classList.remove("error");
  display.scrollLeft = display.scrollWidth;
}

function calculate() {
  if (!expression) return;
  try {
    const result = formatNumber(new Parser(expression).parse());
    history.textContent = expression + " =";
    expression = result === "Error" ? "" : result;
    display.textContent = result;
    display.classList.toggle("error", result === "Error");
    display.scrollLeft = display.scrollWidth;
  } catch (error) {
    history.textContent = "";
    display.textContent = error.message;
    display.classList.add("error");
  }
}

keyboard.addEventListener("click", (event) => {
  const key = event.target.closest(".key");
  if (!key) return;

  if (key.dataset.action === "clear") {
    expression = "";
    history.textContent = "";
  } else if (key.dataset.action === "backspace") {
    expression = expression.slice(0, -1);
  } else if (key.dataset.action === "equals") {
    calculate();
    return;
  } else {
    if (display.classList.contains("error")) {
      expression = "";
    }
    expression += key.dataset.value;
  }
  updateDisplay();
});

angleMode.addEventListener("click", () => {
  angle = angle === "DEG" ? "RAD" : "DEG";
  angleMode.textContent = angle;
});

document.addEventListener("keydown", (event) => {
  if (/^[0-9.+\-*/()^]$/.test(event.key)) {
    expression += event.key;
    updateDisplay();
  } else if (event.key === "Enter" || event.key === "=") {
    calculate();
  } else if (event.key === "Backspace") {
    expression = expression.slice(0, -1);
    updateDisplay();
  } else if (event.key === "Escape") {
    expression = "";
    history.textContent = "";
    updateDisplay();
  }
});
