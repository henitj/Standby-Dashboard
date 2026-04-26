## README.md

# Standby-Dashboard

**Standby-Dashboard** is a clean, "Always-On" display interface designed for secondary monitors or wall-mounted tablets. Inspired by modern smart-home hubs, it prioritizes legibility and real-time information delivery through a sleek, non-intrusive UI.

URL - https://standby-dashboard.vercel.app/

## 🚀 Features
* **Real-time Clock & Calendar:** High-visibility digital clock with localized date formatting.
* **Live Weather Integration:** (If applicable) Fetches current conditions and forecasts via OpenWeatherMap or similar APIs.
* **System Metrics Overlay:** Monitors and displays critical data such as battery levels, network status, or custom API feeds.
* **Theme Switching:** Supports dynamic Light/Dark modes or automatic shifts based on the time of day.
* **Motion/Activity Handling:** Optimized for low CPU usage to prevent performance lag during prolonged standby periods.

## 🛠️ Technical Stack
* **JavaScript (ES6):** Logic for time synchronization, API fetching, and DOM manipulation.
* **HTML5:** Semantic structure for modular dashboard widgets.
* **CSS3:** Advanced Flexbox/Grid layouts with glassmorphism effects and CSS Variables for theming.

## 🕹️ How to Use
1. **Clone the repository:**
   ```bash
   git clone https://github.com/HenitJain/Standby-Dashboard.git
   ```
2. **Launch:**
   * Open `index.html` in your browser.
   * Press **F11** to enter full-screen mode for the intended "Smart Display" experience.
3. **Configuration:**
   * Edit `config.js` to add your own API keys or customize the widget layout.

## 📂 Project Structure
* `index.html`: The core dashboard layout.
* `style.css`: Visual styling, including the glassmorphism and responsive design rules.
* `app.js`: Main logic for updating clock cycles and handling API requests.
* `config.js`: User-specific settings and feature toggles.
* `README.md`: Documentation.

## ⚙️ Technical Logic: The Update Loop
To maintain high accuracy without causing memory leaks, the dashboard utilizes a self-correcting interval for the clock. Instead of relying on a simple `setInterval(1000)`, it recalculates the delay to the next second:

```javascript
function updateClock() {
    const now = new Date();
    // Update DOM elements...
    
    const msToNextSecond = 1000 - now.getMilliseconds();
    setTimeout(updateClock, msToNextSecond);
}
```
This ensures that the clock remains perfectly synchronized with the system time even if the browser pauses the script execution in background tabs.
