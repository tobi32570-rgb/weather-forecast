// Weather Forecast App
// Using Open-Meteo API (free, no API key required)

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const weatherContent = document.getElementById('weatherContent');
const forecastContainer = document.getElementById('forecastContainer');
const errorMessage = document.getElementById('errorMessage');

// Emoji mapping for weather conditions
const weatherEmojis = {
    'clear': '☀️',
    'sunny': '☀️',
    'cloudy': '☁️',
    'cloud': '☁️',
    'overcast': '☁️',
    'rainy': '🌧️',
    'rain': '🌧️',
    'drizzle': '🌦️',
    'thunderstorm': '⛈️',
    'thunder': '⛈️',
    'snow': '❄️',
    'sleet': '🌨️',
    'mist': '🌫️',
    'fog': '🌫️',
    'windy': '💨',
    'partly cloudy': '⛅',
};

// Get emoji based on weather description
function getWeatherEmoji(description) {
    const lower = description.toLowerCase();
    for (const [key, emoji] of Object.entries(weatherEmojis)) {
        if (lower.includes(key)) return emoji;
    }
    return '🌤️';
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    setTimeout(() => {
        errorMessage.classList.remove('show');
    }, 5000);
}

// Get coordinates from city name using geocoding
async function getCoordinates(cityName) {
    try {
        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`
        );
        const data = await response.json();
        
        if (!data.results || data.results.length === 0) {
            showError(`City "${cityName}" not found. Please try another search.`);
            return null;
        }

        const result = data.results[0];
        return {
            lat: result.latitude,
            lon: result.longitude,
            name: result.name,
            country: result.country,
            timezone: result.timezone
        };
    } catch (error) {
        showError('Error searching for city. Please try again.');
        console.error(error);
        return null;
    }
}

// Fetch weather data using Open-Meteo API
async function fetchWeatherData(lat, lon, timezone) {
    try {
        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum&temperature_unit=celsius&timezone=${encodeURIComponent(timezone)}`
        );
        const data = await response.json();
        return data;
    } catch (error) {
        showError('Error fetching weather data. Please try again.');
        console.error(error);
        return null;
    }
}

// Convert WMO weather code to description
function getWeatherDescription(code) {
    const weatherCodes = {
        0: 'Clear sky',
        1: 'Mainly clear',
        2: 'Partly cloudy',
        3: 'Overcast',
        45: 'Foggy',
        48: 'Foggy with rime',
        51: 'Light drizzle',
        53: 'Moderate drizzle',
        55: 'Dense drizzle',
        61: 'Slight rain',
        63: 'Moderate rain',
        65: 'Heavy rain',
        71: 'Slight snow',
        73: 'Moderate snow',
        75: 'Heavy snow',
        80: 'Slight rain showers',
        81: 'Moderate rain showers',
        82: 'Violent rain showers',
        85: 'Slight snow showers',
        86: 'Heavy snow showers',
        95: 'Thunderstorm',
        96: 'Thunderstorm with slight hail',
        99: 'Thunderstorm with heavy hail',
    };
    return weatherCodes[code] || 'Unknown';
}

// Display current weather
function displayCurrentWeather(weatherData, locationInfo) {
    const current = weatherData.current;
    const description = getWeatherDescription(current.weather_code);
    const emoji = getWeatherEmoji(description);

    const html = `
        <div class="current-info">
            <div class="weather-icon">${emoji}</div>
            <div class="weather-details">
                <div class="city-name">${locationInfo.name}, ${locationInfo.country}</div>
                <div class="temperature">${Math.round(current.temperature_2m)}°C</div>
                <div class="weather-description">${description}</div>
                <div class="weather-meta">
                    <div class="meta-item">
                        <strong>Feels Like</strong>
                        <span>${Math.round(current.apparent_temperature)}°C</span>
                    </div>
                    <div class="meta-item">
                        <strong>Humidity</strong>
                        <span>${current.relative_humidity_2m}%</span>
                    </div>
                    <div class="meta-item">
                        <strong>Wind Speed</strong>
                        <span>${Math.round(current.wind_speed_10m)} km/h</span>
                    </div>
                    <div class="meta-item">
                        <strong>Timezone</strong>
                        <span>${locationInfo.timezone}</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    weatherContent.innerHTML = html;
}

// Display 5-day forecast
function displayForecast(weatherData) {
    const daily = weatherData.daily;
    const today = new Date();
    
    let forecastHTML = '';

    for (let i = 0; i < Math.min(5, daily.time.length); i++) {
        const date = new Date(daily.time[i]);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        const description = getWeatherDescription(daily.weather_code[i]);
        const emoji = getWeatherEmoji(description);
        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);

        forecastHTML += `
            <div class="forecast-card">
                <div class="forecast-date">${dayName}</div>
                <div class="forecast-icon">${emoji}</div>
                <div class="forecast-temp">${maxTemp}° / ${minTemp}°</div>
                <div class="forecast-desc">${description}</div>
            </div>
        `;
    }

    forecastContainer.innerHTML = forecastHTML;
}

// Get weather for a city
async function getWeatherByCity(cityName) {
    weatherContent.innerHTML = '<div class="loading">Loading weather data...</div>';
    
    const locationInfo = await getCoordinates(cityName);
    if (!locationInfo) {
        weatherContent.innerHTML = '';
        return;
    }

    const weatherData = await fetchWeatherData(locationInfo.lat, locationInfo.lon, locationInfo.timezone);
    if (!weatherData) {
        weatherContent.innerHTML = '';
        return;
    }

    displayCurrentWeather(weatherData, locationInfo);
    displayForecast(weatherData);
}

// Get user's current location
function getUserLocation() {
    if (navigator.geolocation) {
        weatherContent.innerHTML = '<div class="loading">Getting your location...</div>';
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                
                // Reverse geocode to get city name
                try {
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                    );
                    const data = await response.json();
                    const cityName = data.address.city || data.address.town || data.address.county || 'Your Location';
                    
                    // Fetch weather data using Nigerian timezone
                    const nigeriaTimezone = 'Africa/Lagos';
                    const weatherData = await fetchWeatherData(latitude, longitude, nigeriaTimezone);
                    if (weatherData) {
                        displayCurrentWeather(weatherData, {
                            name: cityName,
                            country: data.address.country,
                            timezone: nigeriaTimezone
                        });
                        displayForecast(weatherData);
                    }
                } catch (error) {
                    showError('Error getting location weather. Please search for a city.');
                    weatherContent.innerHTML = '';
                    console.error(error);
                }
            },
            (error) => {
                showError('Please enable location access or search for a city.');
                weatherContent.innerHTML = '';
                console.error(error);
            }
        );
    } else {
        showError('Geolocation is not supported by your browser.');
    }
}

// Event listeners
searchBtn.addEventListener('click', () => {
    const city = searchInput.value.trim();
    if (city) {
        getWeatherByCity(city);
        searchInput.value = '';
    } else {
        showError('Please enter a city name.');
    }
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchBtn.click();
    }
});

locationBtn.addEventListener('click', getUserLocation);

// Load default city on startup
window.addEventListener('load', () => {
    getWeatherByCity('London');
});