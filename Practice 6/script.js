"use strict";

const form = document.querySelector("#converter-form");
const amountInput = document.querySelector("#amount");
const fromSelect = document.querySelector("#from-currency");
const toSelect = document.querySelector("#to-currency");
const resultOutput = document.querySelector("#result");
const rateNote = document.querySelector("#rate-note");
const errorMessage = document.querySelector("#error-message");
const currencyGrid = document.querySelector("#currency-grid");
const currencyCount = document.querySelector("#currency-count");
const swapButton = document.querySelector("#swap-button");

const numberFormatter = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 4
});

let currenciesByCode = new Map();

function formatAmount(value) {
  return numberFormatter.format(value);
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
  resultOutput.textContent = "—";
  rateNote.textContent = "Курсы валют недоступны.";
}

function renderCurrencyOptions(currencies) {
  const options = currencies.map(({ code, shortName }) => {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = `${code} — ${shortName}`;
    return option;
  });

  fromSelect.replaceChildren(...options.map((option) => option.cloneNode(true)));
  toSelect.replaceChildren(...options.map((option) => option.cloneNode(true)));
  fromSelect.value = currencies[0].code;
  toSelect.value = currencies[1].code;
}

function renderCurrencyCards(currencies, baseCurrency) {
  const cards = currencies.map((currency) => {
    const card = document.createElement("article");
    card.className = `currency-card accent-${currency.accent}`;

    const symbol = document.createElement("span");
    symbol.className = "currency-symbol";
    symbol.textContent = currency.symbol;

    const name = document.createElement("h3");
    name.textContent = currency.name;

    const description = document.createElement("p");
    description.textContent = currency.description;

    const rate = document.createElement("span");
    rate.className = "currency-rate";
    rate.textContent = `1 ${currency.code} = ${formatAmount(currency.valueInBase)} ${baseCurrency.code}`;

    card.append(symbol, name, description, rate);
    return card;
  });

  currencyGrid.replaceChildren(...cards);
  currencyCount.textContent = `${currencies.length} ВАЛЮТ`;
}

function updateConversion() {
  const amount = Number(amountInput.value);
  const fromCurrency = currenciesByCode.get(fromSelect.value);
  const toCurrency = currenciesByCode.get(toSelect.value);

  if (!Number.isFinite(amount) || amount < 0 || !fromCurrency || !toCurrency) {
    resultOutput.textContent = "—";
    rateNote.textContent = "Введите корректную сумму и выберите валюты.";
    return;
  }

  const convertedAmount = (amount * fromCurrency.valueInBase) / toCurrency.valueInBase;
  resultOutput.textContent = formatAmount(convertedAmount);
  rateNote.textContent = `1 ${fromCurrency.code} = ${formatAmount(fromCurrency.valueInBase / toCurrency.valueInBase)} ${toCurrency.code}`;
}

async function loadCurrencies() {
  try {
    const response = await fetch("currencies.json");
    if (!response.ok) {
      throw new Error(`Не удалось загрузить currencies.json (HTTP ${response.status}).`);
    }

    const data = await response.json();
    const { currencies, baseCurrency: baseCode } = data;
    const baseCurrency = currencies.find((currency) => currency.code === baseCode);

    if (!Array.isArray(currencies) || currencies.length < 5 || !baseCurrency) {
      throw new Error("В JSON должно быть не менее пяти валют и указана базовая валюта.");
    }

    const hasInvalidCurrency = currencies.some((currency) =>
      typeof currency.code !== "string" ||
      typeof currency.shortName !== "string" ||
      typeof currency.valueInBase !== "number" ||
      !Number.isFinite(currency.valueInBase) ||
      currency.valueInBase <= 0
    );

    if (hasInvalidCurrency || new Set(currencies.map(({ code }) => code)).size !== currencies.length) {
      throw new Error("Проверьте данные валют в currencies.json: коды должны быть уникальными, а курсы — положительными числами.");
    }

    currenciesByCode = new Map(currencies.map((currency) => [currency.code, currency]));
    renderCurrencyOptions(currencies);
    renderCurrencyCards(currencies, baseCurrency);
    updateConversion();
  } catch (error) {
    console.error("Ошибка загрузки курсов валют:", error);
    showError("Не удалось загрузить валюты. Откройте страницу через локальный веб-сервер и проверьте файл currencies.json.");
    currencyCount.textContent = "ОШИБКА ЗАГРУЗКИ";
  }
}

form.addEventListener("input", updateConversion);
form.addEventListener("change", updateConversion);

swapButton.addEventListener("click", () => {
  const previousFrom = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = previousFrom;
  updateConversion();
});

loadCurrencies();
