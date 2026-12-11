import { pourcentage } from './estimator.js';
import { getSpotApi, getChartApi } from './api.js';

const gold = document.getElementById('gold-price');
const silver = document.getElementById('silver-price');
const updated = document.getElementById('updated-display') || document.getElementById('updated');
const goldchg = document.getElementById('gold-chg');
const silverchg = document.getElementById('silver-chg');
const currency = document.getElementById('currency');
const chart = document.getElementById('chart');
const date = document.getElementById('date');
const estimate = document.getElementById('estimate');
const weight = document.getElementById('weight');
const metal = document.getElementById('metal');

const getApiMAD = await getSpotApi("MAD");
const getApiUSD = await getSpotApi("USD");
const getApiEUR = await getSpotApi("EUR");

const silverPriceUSD = getApiUSD.silver_usd_oz / 31.1035;

const dernierPriceG = await getChartApi("xau", 30);
const dernierPriceS = await getChartApi("silver", 30);

const len = dernierPriceG.points.length - 1;

const dernier = pourcentage(getApiUSD.xau.price.toFixed(4), (dernierPriceG.points[len].c.toFixed(4) / 31.1035));
const dernierS = pourcentage(silverPriceUSD.toFixed(4), (dernierPriceS.points[len].c.toFixed(4) / 31.1035));

const baseGldUSD = getApiUSD.xau.price.toFixed(4) - (dernierPriceG.points[len].c.toFixed(4) / 31.1035);
const baseSlvUSD = silverPriceUSD.toFixed(4) - (dernierPriceS.points[len].c.toFixed(4) / 31.1035);

let currentCurrency = localStorage.getItem("KEY") || "USD";
if (currency) {
    currency.value = currentCurrency;
}

let gld = baseGldUSD;
let slv = baseSlvUSD;

function getActivePrices() {
    if (currentCurrency === "MAD") {
        return {
            goldPrice: getApiMAD.xau.price,
            silverPrice: silverPriceUSD * getApiMAD.fx_rate,
            gldChg: baseGldUSD * getApiMAD.fx_rate,
            slvChg: baseSlvUSD * getApiMAD.fx_rate
        };
    } else if (currentCurrency === "EUR") {
        return {
            goldPrice: getApiEUR.xau.price,
            silverPrice: silverPriceUSD * getApiEUR.fx_rate,
            gldChg: baseGldUSD * getApiEUR.fx_rate,
            slvChg: baseSlvUSD * getApiEUR.fx_rate
        };
    }
    return {
        goldPrice: getApiUSD.xau.price,
        silverPrice: silverPriceUSD,
        gldChg: baseGldUSD,
        slvChg: baseSlvUSD
    };
}

function updateGoldSilverUI() {
    if (!gold || !silver || !goldchg || !silverchg) return;

    if (updated && getApiMAD?.updated_at) {
        updated.textContent = getApiMAD.updated_at.slice(11, 19);
    }

    const prices = getActivePrices();
    gold.textContent = `${prices.goldPrice} ${currentCurrency}`;
    silver.textContent = `${prices.silverPrice.toFixed(4)} ${currentCurrency}`;

    gld = prices.gldChg;
    slv = prices.slvChg;

    if (dernier.toFixed(4) > 0) {
        goldchg.className = 'text-green-700';
        goldchg.textContent = `(+${gld.toFixed(4)}) ▲ +${dernier.toFixed(4)}%`;
    } else {
        goldchg.className = 'text-red-700';
        goldchg.textContent = `(${gld.toFixed(4)}) ▼ ${dernier.toFixed(4)}%`;
    }

    if (dernierS.toFixed(4) > 0) {
        silverchg.className = 'text-green-700';
        silverchg.textContent = `(+${slv.toFixed(4)}) ▲ +${dernierS.toFixed(4)}%`;
    } else {
        silverchg.className = 'text-red-700';
        silverchg.textContent = `(${slv.toFixed(4)}) ▼ ${dernierS.toFixed(4)}%`;
    }
}

function dessinerMibyan(pointsG, pointsS, d) {
    if (!chart) return;
    chart.innerHTML = '';

    const sliceG = (Array.isArray(pointsG) ? pointsG : pointsG?.points)?.slice(d) || [];
    const sliceS = (Array.isArray(pointsS) ? pointsS : pointsS?.points)?.slice(d) || [];

    if (sliceG.length === 0 || sliceS.length === 0) {
        chart.innerHTML = '<div class="text-xs text-gray-400 m-auto">Aucune donnée disponible</div>';
        return;
    }

    const length = Math.min(sliceG.length, sliceS.length);
    const dataG = sliceG.slice(0, length);
    const dataS = sliceS.slice(0, length);
    const firstG = Number(dataG[0]?.c) || 1;
    const firstS = Number(dataS[0]?.c) || 1;
    const valuesG = dataG.map(point => (Number(point?.c) / firstG) * 100);
    const valuesS = dataS.map(point => (Number(point?.c) / firstS) * 100);
    const allValues = [...valuesG, ...valuesS].filter(Number.isFinite);
    const low = Math.min(...allValues), high = Math.max(...allValues);
    const padding = Math.max((high - low) * 0.18, 0.35);
    const min = low - padding, max = high + padding;
    const width = 800, height = 290, left = 48, right = 786, top = 22, bottom = 250;
    const x = index => length < 2 ? (left + right) / 2 : left + (index / (length - 1)) * (right - left);
    const y = value => bottom - ((value - min) / (max - min || 1)) * (bottom - top);
    const makePath = series => series.map((value, index) => `${index ? 'L' : 'M'} ${x(index).toFixed(1)} ${y(value).toFixed(1)}`).join(' ');
    const pathG = makePath(valuesG), pathS = makePath(valuesS);
    const areaG = `${pathG} L ${x(length - 1)} ${bottom} L ${x(0)} ${bottom} Z`;
    const areaS = `${pathS} L ${x(length - 1)} ${bottom} L ${x(0)} ${bottom} Z`;
    const grid = Array.from({ length: 5 }, (_, index) => {
        const gridY = top + (index * (bottom - top)) / 4;
        const value = max - (index * (max - min)) / 4;
        return `<line class="chart-gridline" x1="${left}" y1="${gridY}" x2="${right}" y2="${gridY}"/><text class="chart-y-label" x="0" y="${gridY + 4}">${value.toFixed(1)}</text>`;
    }).join('');
    const dots = (series, points, name, colorClass) => series.map((value, index) => {
        const point = points[index];
        const when = new Date((point?.t || 0) * 1000);
        const label = Number.isNaN(when.getTime()) ? '' : when.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
        return `<circle class="chart-point ${colorClass}" cx="${x(index)}" cy="${y(value)}" r="3.5"><title>${name} · ${label} · indice ${value.toFixed(2)}</title></circle>`;
    }).join('');

    chart.innerHTML = `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="goldFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" class="gold-gradient-top"/><stop offset="100%" class="gold-gradient-bottom"/></linearGradient><linearGradient id="silverFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" class="silver-gradient-top"/><stop offset="100%" class="silver-gradient-bottom"/></linearGradient></defs>${grid}<path class="chart-area gold-area" d="${areaG}"/><path class="chart-area silver-area" d="${areaS}"/><path class="chart-line gold-line" d="${pathG}"/><path class="chart-line silver-line" d="${pathS}"/>${dots(valuesG, dataG, 'Or', 'gold-point')}${dots(valuesS, dataS, 'Argent', 'silver-point')}</svg>`;
    chart.dataset.longRange = String(length > 10);

    const labels = document.getElementById('labels');
    if (labels) {
        const count = Math.min(length, 7);
        labels.replaceChildren(...Array.from({ length: count }, (_, index) => {
            const sourceIndex = count === 1 ? 0 : Math.round(index * (length - 1) / (count - 1));
            const timestamp = (dataG[sourceIndex]?.t || dataS[sourceIndex]?.t || 0) * 1000;
            const dateObj = new Date(timestamp);
            const label = document.createElement('span');
            label.textContent = Number.isNaN(dateObj.getTime()) ? '' : dateObj.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
            return label;
        }));
    }
}

function calculateEstimate() {
    if (!weight || !metal || !estimate) return;

    const w = parseFloat(weight.value) || 0;
    const m = metal.value;
    const prices = getActivePrices();

    const price = m === "gold" ? prices.goldPrice : prices.silverPrice;
    estimate.textContent = `${(w * price).toFixed(4)} ${currentCurrency}`;
}

if (currency) {
    currency.addEventListener('change', () => {
        currentCurrency = currency.value;
        localStorage.setItem("KEY", currentCurrency);
        updateGoldSilverUI();
        calculateEstimate();
    });
}

if (date) {
    date.addEventListener('change', () => {
        const nbJours = date.value === '1mois' ? -30 : -7;
        dessinerMibyan(dernierPriceG, dernierPriceS, nbJours);
    });
}

if (metal && weight) {
    metal.addEventListener('change', calculateEstimate);
    weight.addEventListener('input', calculateEstimate);
}

updateGoldSilverUI();
dessinerMibyan(dernierPriceG, dernierPriceS, -7);
calculateEstimate();

