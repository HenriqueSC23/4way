const AIRLINES = Array.isArray(window.AIRLINES) ? window.AIRLINES : [];
const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });

const state = {
  query: "",
  country: "all",
};

const form = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const countrySelect = document.querySelector("#country-select");
const clearButton = document.querySelector("#clear-button");
const resultsContainer = document.querySelector("#results");
const resultsSummary = document.querySelector("#results-summary");
const emptyState = document.querySelector("#empty-state");

function syncCountrySelectWidth() {
  const selectedOption = countrySelect.options[countrySelect.selectedIndex];

  if (!selectedOption) {
    return;
  }

  if (window.matchMedia("(max-width: 720px)").matches) {
    countrySelect.style.width = "100%";
    return;
  }

  const styles = window.getComputedStyle(countrySelect);
  const canvas =
    syncCountrySelectWidth.canvas ||
    (syncCountrySelectWidth.canvas = document.createElement("canvas"));
  const context = canvas.getContext("2d");

  if (!context) {
    return;
  }

  context.font = [
    styles.fontStyle,
    styles.fontVariant,
    styles.fontWeight,
    styles.fontSize,
    styles.fontFamily,
  ]
    .filter(Boolean)
    .join(" ");

  const textWidth = context.measureText(selectedOption.text).width;
  const paddingWidth =
    parseFloat(styles.paddingLeft) +
    parseFloat(styles.paddingRight) +
    parseFloat(styles.borderLeftWidth) +
    parseFloat(styles.borderRightWidth);

  countrySelect.style.width = `${Math.ceil(textWidth + paddingWidth)}px`;
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function humanValue(value, fallback = "Nao informado") {
  return value ? String(value) : fallback;
}

function buildIndex(item) {
  return normalizeText(
    `${item.airline} ${item.country} ${item.iata} ${item.prefix}`,
  );
}

function scoreResult(item, query) {
  if (!query) {
    return 1;
  }

  const normalizedQuery = normalizeText(query);
  const tokens = normalizedQuery.split(" ").filter(Boolean);

  if (!tokens.length) {
    return 1;
  }

  const airline = normalizeText(item.airline);
  const country = normalizeText(item.country);
  const iata = normalizeText(item.iata);
  const prefix = normalizeText(item.prefix);
  const searchBlob = item.searchIndex;

  let score = 0;

  for (const token of tokens) {
    let matched = false;

    if (airline === token || iata === token || prefix === token) {
      score += 160;
      matched = true;
    } else if (airline.startsWith(token)) {
      score += 120;
      matched = true;
    } else if (iata.startsWith(token) || prefix.startsWith(token)) {
      score += 110;
      matched = true;
    } else if (country.startsWith(token)) {
      score += 80;
      matched = true;
    } else if (searchBlob.includes(token)) {
      score += 50;
      matched = true;
    }

    if (!matched) {
      return -1;
    }
  }

  if (
    airline === normalizedQuery ||
    iata === normalizedQuery ||
    prefix === normalizedQuery
  ) {
    score += 120;
  }

  return score;
}

function getCountries() {
  return [...new Set(AIRLINES.map((item) => item.country))]
    .filter(Boolean)
    .sort((left, right) => collator.compare(left, right));
}

function getFilteredResults() {
  return AIRLINES
    .filter((item) => state.country === "all" || item.country === state.country)
    .map((item) => ({ item, score: scoreResult(item, state.query) }))
    .filter(({ score }) => score >= 0)
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      const airlineCompare = collator.compare(left.item.airline, right.item.airline);

      if (airlineCompare !== 0) {
        return airlineCompare;
      }

      return collator.compare(left.item.country, right.item.country);
    });
}

function populateCountrySelect() {
  const options = getCountries()
    .map((country) => `<option value="${country}">${country}</option>`)
    .join("");

  countrySelect.insertAdjacentHTML("beforeend", options);
}

function getVisibleResults(results) {
  const maxResults = !state.query && state.country === "all" ? 6 : 12;
  return results.slice(0, maxResults).map(({ item }) => item);
}

function buildSummary(total, visibleCount) {
  if (!state.query && state.country === "all") {
    return `Mostrando ${visibleCount} de ${total} companhias. Comece digitando para reduzir os resultados por companhia, IATA ou prefixo.`;
  }

  const queryPart = state.query ? ` para "${state.query}"` : "";
  const countryPart = state.country !== "all" ? ` em ${state.country}` : "";

  if (total <= visibleCount) {
    const plural = total === 1 ? "resultado encontrado" : "resultados encontrados";
    return `${total} ${plural}${queryPart}${countryPart}.`;
  }

  return `Mostrando ${visibleCount} de ${total} resultados${queryPart}${countryPart}.`;
}

function buildResultCard(item) {
  return `
    <article class="result-card">
      <h3>${item.airline}</h3>
      <span class="result-card__pill">${item.country}</span>
      <p class="result-card__description">
        Use esta opção se a companhia coincidir com o voo informado no seu pacote 4way.
      </p>
      <p class="result-card__meta">
        IATA ${humanValue(item.iata)} · Prefixo ${humanValue(item.prefix)}
      </p>
      <a
        class="result-link"
        href="${item.url}"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Abrir check-in de ${item.airline}"
      >
        Abrir Check-in
      </a>
    </article>
  `;
}

function renderResults() {
  const filteredResults = getFilteredResults();
  const visibleResults = getVisibleResults(filteredResults);

  resultsSummary.textContent = buildSummary(
    filteredResults.length,
    visibleResults.length,
  );

  if (!visibleResults.length) {
    emptyState.hidden = false;
    resultsContainer.innerHTML = "";
    return;
  }

  emptyState.hidden = true;
  resultsContainer.innerHTML = visibleResults.map((item) => buildResultCard(item)).join("");
}

function resetFilters() {
  state.query = "";
  state.country = "all";
  form.reset();
  countrySelect.value = "all";
  syncCountrySelectWidth();
  renderResults();
  searchInput.focus();
}

function handleFilters() {
  state.query = searchInput.value.trim();
  state.country = countrySelect.value;
  syncCountrySelectWidth();
  renderResults();
}

function bootstrap() {
  if (!AIRLINES.length) {
    resultsSummary.textContent =
      "Nenhuma base foi carregada. Gere o arquivo de dados antes de usar a pagina.";
    return;
  }

  const indexedAirlines = AIRLINES.map((item, index) => ({
    ...item,
    id: item.id ?? `airline-${index + 1}`,
    searchIndex: buildIndex(item),
  }));

  AIRLINES.splice(0, AIRLINES.length, ...indexedAirlines);
  populateCountrySelect();
  syncCountrySelectWidth();
  renderResults();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  handleFilters();
  resultsContainer.scrollIntoView({ behavior: "smooth", block: "start" });
});

searchInput.addEventListener("input", handleFilters);
countrySelect.addEventListener("change", handleFilters);
clearButton.addEventListener("click", resetFilters);

if (document.fonts?.ready) {
  document.fonts.ready.then(syncCountrySelectWidth);
}

window.addEventListener("resize", syncCountrySelectWidth);

bootstrap();
