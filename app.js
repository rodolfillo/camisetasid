const $ = (id) => document.getElementById(id);

const fields = {
  filmPrice: $("filmPrice"),
  filmWidth: $("filmWidth"),
  filmMeters: $("filmMeters"),
  printHeight: $("printHeight"),
  inkPrice: $("inkPrice"),
  powderPrice: $("powderPrice"),
  inkIntensity: $("inkIntensity"),
  powerPerHour: $("powerPerHour"),
  maintPerHour: $("maintPerHour"),
  fixedSetup: $("fixedSetup"),
  shirtModel: $("shirtModel"),
  quantity: $("quantity"),
  marginFactor: $("marginFactor"),
};

const output = {
  printArea: $("printArea"),
  filmCostPerGarment: $("filmCostPerGarment"),
  inkValuePerMl: $("inkValuePerMl"),
  inkCostPerGarment: $("inkCostPerGarment"),
  marginValue: $("marginValue"),
  totalSale: $("totalSale"),
  unitPrice: $("unitPrice"),
  netProfit: $("netProfit"),
  marginPercent: $("marginPercent"),
  marginBar: $("marginBar"),
  comparisonRows: $("comparisonRows"),
  costTextile: $("costTextile"),
  costPrint: $("costPrint"),
  costOps: $("costOps"),
  costSetup: $("costSetup"),
  costTotal: $("costTotal"),
  performanceTag: $("performanceTag"),
  historyList: $("historyList"),
};

const currency = (n) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(n);
const number = (n, d = 2) => Number(n || 0).toFixed(d);

const STORAGE_KEY = "dtf_quotes_v1";

function getInputs() {
  return {
    filmPrice: Number(fields.filmPrice.value),
    filmWidth: Number(fields.filmWidth.value),
    filmMeters: Number(fields.filmMeters.value),
    printHeight: Number(fields.printHeight.value),
    inkPrice: Number(fields.inkPrice.value),
    powderPrice: Number(fields.powderPrice.value),
    inkIntensity: Number(fields.inkIntensity.value),
    powerPerHour: Number(fields.powerPerHour.value),
    maintPerHour: Number(fields.maintPerHour.value),
    fixedSetup: Number(fields.fixedSetup.value),
    shirtCost: Number(fields.shirtModel.value),
    shirtLabel: fields.shirtModel.options[fields.shirtModel.selectedIndex].text,
    quantity: Math.max(1, Number(fields.quantity.value)),
    marginFactor: Number(fields.marginFactor.value),
  };
}

function calculate(inputs) {
  const areaCm2 = inputs.filmWidth * inputs.printHeight;
  const rollAreaCm2 = inputs.filmWidth * (inputs.filmMeters * 100);
  const filmCostPerCm2 = inputs.filmPrice / rollAreaCm2;
  const filmCostPerGarment = areaCm2 * filmCostPerCm2;

  const inkMlPerCm2Base = 0.0012;
  const inkMlUsage = areaCm2 * inkMlPerCm2Base * inputs.inkIntensity;
  const inkValuePerMl = inputs.inkPrice / 1000;
  const inkCostPerGarment = inkMlUsage * inkValuePerMl;

  const powderGPerCm2 = 0.003;
  const powderCostPerG = inputs.powderPrice / 1000;
  const powderCostPerGarment = areaCm2 * powderGPerCm2 * powderCostPerG;

  const throughputPerHour = 35;
  const opsPerGarment = (inputs.powerPerHour + inputs.maintPerHour) / throughputPerHour;
  const variablePerGarment = filmCostPerGarment + inkCostPerGarment + powderCostPerGarment + opsPerGarment;

  const textileTotal = inputs.shirtCost * inputs.quantity;
  const printTotal = variablePerGarment * inputs.quantity;
  const opsTotal = opsPerGarment * inputs.quantity;
  const totalCost = textileTotal + printTotal + inputs.fixedSetup;

  const costPerGarmentAllIn = totalCost / inputs.quantity;
  const saleUnitPrice = costPerGarmentAllIn * inputs.marginFactor;
  const totalSale = saleUnitPrice * inputs.quantity;
  const netProfit = totalSale - totalCost;
  const marginPercent = totalSale > 0 ? (netProfit / totalSale) * 100 : 0;

  return {
    areaCm2,
    filmCostPerGarment,
    inkValuePerMl,
    inkCostPerGarment,
    powderCostPerGarment,
    opsPerGarment,
    variablePerGarment,
    textileTotal,
    printTotal,
    opsTotal,
    totalCost,
    saleUnitPrice,
    totalSale,
    netProfit,
    marginPercent,
  };
}

function performanceLabel(marginPercent) {
  if (marginPercent >= 55) return "Excelente rendimiento";
  if (marginPercent >= 40) return "Buen rendimiento";
  if (marginPercent >= 25) return "Margen aceptable";
  return "Margen bajo, revisa costes";
}

function renderComparison(calc, inputs) {
  const ratios = [1.5, inputs.marginFactor, 3.0];
  output.comparisonRows.innerHTML = ratios
    .map((ratio) => {
      const unit = (calc.totalCost / inputs.quantity) * ratio;
      const sale = unit * inputs.quantity;
      const profit = sale - calc.totalCost;
      const cls = ratio === inputs.marginFactor ? "current" : "";
      return `<tr>
        <td class="${cls}">${ratio.toFixed(1)}x ${ratio === inputs.marginFactor ? "(Actual)" : ""}</td>
        <td>${currency(unit)}</td>
        <td>${currency(sale)}</td>
        <td>${currency(calc.totalCost)}</td>
        <td class="${profit > 0 ? "positive" : ""}">${currency(profit)}</td>
      </tr>`;
    })
    .join("");
}

function loadQuotes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveQuotes(quotes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(quotes));
}

function applyInputs(saved) {
  Object.entries(saved).forEach(([key, value]) => {
    if (fields[key] && fields[key].type !== "range") {
      fields[key].value = value;
    }
  });
  if (saved.marginFactor) fields.marginFactor.value = saved.marginFactor;
  update();
}

function renderHistory() {
  const quotes = loadQuotes().slice().reverse();
  output.historyList.innerHTML = "";

  if (quotes.length === 0) {
    output.historyList.innerHTML = "<li>No hay presupuestos guardados aún.</li>";
    return;
  }

  quotes.forEach((quote) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.className = "history-item";
    btn.type = "button";
    btn.textContent = `${new Date(quote.createdAt).toLocaleString("es-ES")} · ${quote.inputs.shirtLabel} · ${quote.inputs.quantity} uds · ${currency(quote.result.totalSale)}`;
    btn.addEventListener("click", () => applyInputs(quote.inputs));
    li.appendChild(btn);
    output.historyList.appendChild(li);
  });
}

function persistCurrentQuote() {
  const inputs = getInputs();
  const result = calculate(inputs);
  const quotes = loadQuotes();
  quotes.push({ id: crypto.randomUUID(), createdAt: Date.now(), inputs, result });
  saveQuotes(quotes);
  renderHistory();
}

function update() {
  const inputs = getInputs();
  const calc = calculate(inputs);

  output.printArea.textContent = `${number(calc.areaCm2, 0)} cm²`;
  output.filmCostPerGarment.textContent = currency(calc.filmCostPerGarment);
  output.inkValuePerMl.textContent = currency(calc.inkValuePerMl);
  output.inkCostPerGarment.textContent = currency(calc.inkCostPerGarment);

  output.marginValue.textContent = `x${number(inputs.marginFactor, 1)}`;
  output.totalSale.textContent = currency(calc.totalSale);
  output.unitPrice.textContent = currency(calc.saleUnitPrice);
  output.netProfit.textContent = currency(calc.netProfit);
  output.marginPercent.textContent = `${number(calc.marginPercent, 1)}%`;
  output.marginBar.style.width = `${Math.max(0, Math.min(100, calc.marginPercent))}%`;
  output.performanceTag.textContent = performanceLabel(calc.marginPercent);

  output.costTextile.textContent = currency(calc.textileTotal);
  output.costPrint.textContent = currency(calc.printTotal);
  output.costOps.textContent = currency(calc.opsTotal);
  output.costSetup.textContent = currency(inputs.fixedSetup);
  output.costTotal.textContent = currency(calc.totalCost);

  renderComparison(calc, inputs);
}

Object.values(fields).forEach((field) => field.addEventListener("input", update));
$("saveQuote").addEventListener("click", persistCurrentQuote);
$("toggleHistory").addEventListener("click", () => {
  output.historyList.closest("article").scrollIntoView({ behavior: "smooth" });
});

update();
renderHistory();
