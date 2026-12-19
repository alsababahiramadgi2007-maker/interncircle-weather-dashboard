
// ==========================================
// WEATHERNOW - LIVE WEATHER DASHBOARD
// API: Open-Meteo
// ==========================================

const DEFAULT_CITY = "Solapur";

const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchButton = document.getElementById("search-button");
const statusMessage = document.getElementById("status-message");


// ==========================================
// WEATHER CODE DEFINITIONS
// ==========================================

const weatherCodes = {
    0:  { label: "Clear sky", day: "☀️", night: "🌙" },
    1:  { label: "Mainly clear", day: "🌤️", night: "🌙" },
    2:  { label: "Partly cloudy", day: "⛅", night: "☁️" },
    3:  { label: "Overcast", day: "☁️", night: "☁️" },
    45: { label: "Foggy", day: "🌫️", night: "🌫️" },
    48: { label: "Rime fog", day: "🌫️", night: "🌫️" },
    51: { label: "Light drizzle", day: "🌦️", night: "🌧️" },
    53: { label: "Drizzle", day: "🌦️", night: "🌧️" },
    55: { label: "Heavy drizzle", day: "🌧️", night: "🌧️" },
    56: { label: "Freezing drizzle", day: "🌧️", night: "🌧️" },
    57: { label: "Freezing drizzle", day: "🌧️", night: "🌧️" },
    61: { label: "Light rain", day: "🌦️", night: "🌧️" },
    63: { label: "Rain", day: "🌧️", night: "🌧️" },
    65: { label: "Heavy rain", day: "🌧️", night: "🌧️" },
    66: { label: "Freezing rain", day: "🌧️", night: "🌧️" },
    67: { label: "Heavy freezing rain", day: "🌧️", night: "🌧️" },
    71: { label: "Light snowfall", day: "🌨️", night: "🌨️" },
    73: { label: "Snowfall", day: "❄️", night: "❄️" },
    75: { label: "Heavy snowfall", day: "❄️", night: "❄️" },
    77: { label: "Snow grains", day: "❄️", night: "❄️" },
    80: { label: "Rain showers", day: "🌦️", night: "🌧️" },
    81: { label: "Rain showers", day: "🌧️", night: "🌧️" },
    82: { label: "Heavy rain showers", day: "🌧️", night: "🌧️" },
    85: { label: "Snow showers", day: "🌨️", night: "🌨️" },
    86: { label: "Heavy snow showers", day: "❄️", night: "❄️" },
    95: { label: "Thunderstorm", day: "⛈️", night: "⛈️" },
    96: { label: "Thunderstorm with hail", day: "⛈️", night: "⛈️" },
    99: { label: "Heavy thunderstorm", day: "⛈️", night: "⛈️" }
};


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);
    if (element) {
        element.textContent = value;
    }
}

function formatTemperature(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return "--";
    }

    return `${Math.round(Number(value))}°C`;
}

function getWeatherInfo(code, isDay = 1) {
    const weather = weatherCodes[code] || {
        label: "Weather information unavailable",
        day: "🌤️",
        night: "🌙"
    };

    return {
        label: weather.label,
        icon: Number(isDay) === 1 ? weather.day : weather.night
    };
}

function formatDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);

    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function formatShortDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);

    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
    });
}

function formatWeekday(dateString) {
    const date = new Date(`${dateString}T12:00:00`);

    return date.toLocaleDateString("en-US", {
        weekday: "long"
    });
}

function formatTime(timeString) {
    if (!timeString || !timeString.includes("T")) {
        return "--:--";
    }

    const timePart = timeString.split("T")[1];
    const [hour, minute] = timePart.split(":").map(Number);

    const suffix = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function getHour(timeString) {
    if (!timeString || !timeString.includes("T")) {
        return 0;
    }

    return Number(timeString.split("T")[1].split(":")[0]);
}

function showStatus(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`.trim();
}

function getSavedCity() {
    try {
        return localStorage.getItem("weatherLastCity");
    } catch (error) {
        return null;
    }
}

function saveCity(city) {
    try {
        localStorage.setItem("weatherLastCity", city);
    } catch (error) {
        console.warn("Your browser could not save the last city.");
    }
}

function findCurrentHourIndex(hourly, currentTime) {
    if (!hourly || !Array.isArray(hourly.time)) {
        return 0;
    }

    const currentHour = currentTime.slice(0, 13);

    const index = hourly.time.findIndex(time =>
        time.slice(0, 13) >= currentHour
    );

    return index >= 0 ? index : 0;
}

function findHourForToday(hourly, date, targetHour) {
    const matchingIndices = hourly.time
        .map((time, index) => ({ time, index }))
        .filter(item => item.time.startsWith(date));

    if (!matchingIndices.length) {
        return 0;
    }

    let best = matchingIndices[0];
    let smallestDifference = Infinity;

    matchingIndices.forEach(item => {
        const difference = Math.abs(getHour(item.time) - targetHour);

        if (difference < smallestDifference) {
            smallestDifference = difference;
            best = item;
        }
    });

    return best.index;
}

function setCircularProgress(selector, value, maximum = 100) {
    const circle = document.querySelector(selector);

    if (!circle || !Number.isFinite(Number(value))) {
        return;
    }

    const percentage = Math.max(
        0,
        Math.min(100, (Number(value) / maximum) * 100)
    );

    circle.style.background = `conic-gradient(
        #9875ff 0%,
        #9875ff ${percentage}%,
        #44376f ${percentage}%,
        #44376f 100%
    )`;
}


// ==========================================
// STEP 1: FIND THE CITY
// ==========================================

async function findCity(name) {
    const url =
        "https://geocoding-api.open-meteo.com/v1/search?" +
        `name=${encodeURIComponent(name)}&count=1&language=en&format=json`;

    let response;

    try {
        response = await fetch(url);
    } catch (error) {
        throw new Error("Network problem. Check your internet connection.");
    }

    if (!response.ok) {
        throw new Error("The city search service is not responding.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        const error = new Error("City not found. Please check the spelling.");
        error.kind = "not-found";
        throw error;
    }

    const city = data.results[0];

    return {
        name: city.name,
        country: city.country || city.country_code || "",
        latitude: city.latitude,
        longitude: city.longitude
    };
}


// ==========================================
// STEP 2: FETCH WEATHER DATA
// ==========================================

async function getWeather(latitude, longitude) {
    const parameters = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,

        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "is_day",
            "weather_code",
            "pressure_msl",
            "wind_speed_10m",
            "cloud_cover"
        ].join(","),

        hourly: [
            "temperature_2m",
            "precipitation_probability",
            "weather_code",
            "wind_speed_10m",
            "uv_index"
        ].join(","),

        daily: [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min",
            "precipitation_probability_max",
            "uv_index_max"
        ].join(","),

        forecast_days: "5",
        timezone: "auto",
        temperature_unit: "celsius",
        wind_speed_unit: "kmh"
    });

    const url = `https://api.open-meteo.com/v1/forecast?${parameters}`;

    let response;

    try {
        response = await fetch(url);
    } catch (error) {
        throw new Error("Network problem. Please check your internet connection.");
    }

    if (!response.ok) {
        throw new Error("Could not load the forecast. Please try again.");
    }

    const data = await response.json();

    if (!data.current || !data.hourly || !data.daily) {
        throw new Error("Weather data is temporarily unavailable.");
    }

    return data;
}


// ==========================================
// STEP 3: RENDER CURRENT WEATHER
// ==========================================

function renderCurrentWeather(city, weather) {
    const current = weather.current;

    const visual = getWeatherInfo(
        current.weather_code,
        current.is_day
    );

    setText("header-city", city.name);
    setText("header-country", city.country);

    setText("current-city", `${city.name}, ${city.country}`);
    setText("current-temperature", formatTemperature(current.temperature_2m));
    setText("current-icon", visual.icon);
    setText("weather-description", visual.label);

    setText("feels-like", formatTemperature(current.apparent_temperature));

    setText("current-date", formatDate(current.time.split("T")[0]));
    setText("current-time", formatTime(current.time));

    setText(
        "current-pressure",
        current.pressure_msl !== null
            ? `${Math.round(current.pressure_msl)} hPa`
            : "-- hPa"
    );

    setText(
        "current-humidity",
        current.relative_humidity_2m !== null
            ? `${Math.round(current.relative_humidity_2m)}%`
            : "--%"
    );

    setText(
        "current-wind",
        current.wind_speed_10m !== null
            ? `${Math.round(current.wind_speed_10m)} km/h`
            : "-- km/h"
    );
}


// ==========================================
// STEP 4: TEMPERATURE CHART
// ==========================================

function renderTemperatureChart(weather) {
    const hourly = weather.hourly;
    const currentTime = weather.current.time;

    const startIndex = findCurrentHourIndex(hourly, currentTime);

    const temperatures = hourly.temperature_2m
        .slice(startIndex, startIndex + 9)
        .filter(value => Number.isFinite(value));

    if (temperatures.length < 2) {
        return;
    }

    const minimum = Math.min(...temperatures);
    const maximum = Math.max(...temperatures);
    const range = Math.max(maximum - minimum, 2);

    const points = temperatures.map((temperature, index) => {
        const x = 10 + (index / (temperatures.length - 1)) * 380;
        const y = 145 - ((temperature - minimum) / range) * 115;

        return {
            x,
            y,
            temperature
        };
    });

    const linePath = points
        .map((point, index) =>
            `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`
        )
        .join(" ");

    const areaPath =
        `${linePath} L ${points[points.length - 1].x} 165 ` +
        `L ${points[0].x} 165 Z`;

    getElement("chart-line").setAttribute("d", linePath);
    getElement("chart-area").setAttribute("d", areaPath);

    const labels = document.querySelectorAll(".chart-y-labels span");

    if (labels.length === 3) {
        labels[0].textContent = `${Math.ceil(maximum)}°`;
        labels[1].textContent = `${Math.round((maximum + minimum) / 2)}°`;
        labels[2].textContent = `${Math.floor(minimum)}°`;
    }

    const date = currentTime.split("T")[0];

    const periods = [
        { id: "morning-temp", hour: 8 },
        { id: "afternoon-temp", hour: 14 },
        { id: "evening-temp", hour: 18 },
        { id: "night-temp", hour: 22 }
    ];

    periods.forEach(period => {
        const index = findHourForToday(hourly, date, period.hour);
        const temperature = hourly.temperature_2m[index];

        setText(
            period.id,
            Number.isFinite(temperature)
                ? `${Math.round(temperature)}°C`
                : "--°C"
        );
    });
}


// ==========================================
// STEP 5: HOURLY FORECAST
// ==========================================

function renderHourlyForecast(weather) {
    const hourly = weather.hourly;
    const currentTime = weather.current.time;

    const startIndex = findCurrentHourIndex(hourly, currentTime);

    const container = getElement("hourly-forecast");
    container.replaceChildren();

    const intervals = [0, 3, 6, 9];

    intervals.forEach((interval, position) => {
        const index = startIndex + interval;

        if (index >= hourly.time.length) {
            return;
        }

        const visual = getWeatherInfo(
            hourly.weather_code[index],
            1
        );

        const card = document.createElement("div");
        card.className = "hourly-card";

        const time = document.createElement("span");
        time.textContent = position === 0
            ? "Now"
            : formatTime(hourly.time[index]);

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = visual.icon;

        const temperature = document.createElement("strong");
        temperature.textContent = formatTemperature(
            hourly.temperature_2m[index]
        );

        card.append(time, icon, temperature);
        container.appendChild(card);
    });
}


// ==========================================
// STEP 6: FIVE-DAY FORECAST
// ==========================================

function renderFiveDayForecast(weather) {
    const daily = weather.daily;
    const container = getElement("forecast-list");

    container.replaceChildren();

    daily.time.forEach((date, index) => {
        const visual = getWeatherInfo(
            daily.weather_code[index],
            1
        );

        const row = document.createElement("div");
        row.className = "forecast-row";

        const dayInfo = document.createElement("div");
        dayInfo.className = "forecast-day";

        const dayName = document.createElement("h3");
        dayName.textContent = index === 0
            ? "Today"
            : formatWeekday(date);

        const dayDate = document.createElement("p");
        dayDate.textContent = formatShortDate(date);

        dayInfo.append(dayName, dayDate);

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = visual.icon;

        const temperature = document.createElement("strong");
        temperature.textContent =
            `${Math.round(daily.temperature_2m_max[index])}° / ` +
            `${Math.round(daily.temperature_2m_min[index])}°C`;

        row.append(dayInfo, icon, temperature);
        container.appendChild(row);
    });
}


// ==========================================
// STEP 7: WEATHER DETAIL CARDS
// ==========================================

function renderWeatherDetails(weather) {
    const current = weather.current;
    const hourly = weather.hourly;
    const daily = weather.daily;

    const currentIndex = findCurrentHourIndex(
        hourly,
        current.time
    );

    const rainChance =
        hourly.precipitation_probability[currentIndex] ??
        daily.precipitation_probability_max[0] ??
        0;

    const uvIndex =
        hourly.uv_index[currentIndex] ??
        daily.uv_index_max[0] ??
        0;

    const windSpeed = current.wind_speed_10m ?? 0;
    const cloudCover = current.cloud_cover ?? 0;

    // WIND
    setText("wind-speed", `${Math.round(windSpeed)} km/h`);

    setText(
        "wind-status",
        windSpeed < 10 ? "Low" :
        windSpeed < 30 ? "Moderate" : "Strong"
    );

    // RAIN CHANCE
    setText("rain-chance", `${Math.round(rainChance)}%`);

    setText(
        "rain-status",
        rainChance < 30 ? "Low" :
        rainChance < 65 ? "Moderate" : "High"
    );

    setCircularProgress(".rain-circle", rainChance);

    // UV INDEX
    setText("uv-index", Math.round(uvIndex));

    setText(
        "uv-status",
        uvIndex <= 2 ? "Low" :
        uvIndex <= 5 ? "Moderate" :
        uvIndex <= 7 ? "High" :
        uvIndex <= 10 ? "Very High" : "Extreme"
    );

    setCircularProgress(".uv-circle", uvIndex, 11);

    // CLOUD COVER
    setText("cloud-cover", `${Math.round(cloudCover)}%`);

    setText(
        "cloud-status",
        cloudCover < 30 ? "Low" :
        cloudCover < 70 ? "Moderate" : "High"
    );

    setCircularProgress(".cloud-circle", cloudCover);
}


// ==========================================
// STEP 8: RENDER ALL WEATHER DATA
// ==========================================

function renderWeather(city, weather) {
    renderCurrentWeather(city, weather);
    renderTemperatureChart(weather);
    renderHourlyForecast(weather);
    renderFiveDayForecast(weather);
    renderWeatherDetails(weather);
}


// ==========================================
// STEP 9: LOAD A CITY
// ==========================================

async function loadCity(cityName, rememberCity = true) {
    showStatus("Loading weather data...");

    searchButton.disabled = true;
    searchButton.textContent = "...";

    try {
        const city = await findCity(cityName);
        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        renderWeather(city, weather);

        if (rememberCity) {
            saveCity(cityName);
        }

        showStatus(
            `Weather updated successfully for ${city.name}.`,
            "success"
        );

    } catch (error) {
        console.error("Weather dashboard error:", error);

        showStatus(error.message, "error");

    } finally {
        searchButton.disabled = false;
        searchButton.textContent = "⌕";
    }
}


// ==========================================
// STEP 10: SEARCH FORM AND VALIDATION
// ==========================================

searchForm.addEventListener("submit", event => {
    event.preventDefault();

    const cityName = cityInput.value.trim();

    if (!cityName) {
        showStatus("Type a city name before searching.", "error");
        cityInput.focus();
        return;
    }

    if (cityName.length < 2) {
        showStatus("Enter at least two characters.", "error");
        cityInput.focus();
        return;
    }

    loadCity(cityName);
});


// ==========================================
// STEP 11: DARK / LIGHT THEME
// ==========================================

const themeToggle = getElement("theme-toggle");

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");

    const isLight = document.body.classList.contains("light-theme");

    setText("theme-label", isLight ? "Light" : "Dark");
    setText("theme-icon", isLight ? "☀" : "☾");
});


// ==========================================
// STEP 12: SIDEBAR ACTIVE LINK
// ==========================================

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});


// ==========================================
// STEP 13: INITIALIZE DASHBOARD
// ==========================================

const lastCity = getSavedCity() || DEFAULT_CITY;

// Restore the last city after page refresh.
// If no city was saved, start with Solapur.

loadCity(lastCity, false);
