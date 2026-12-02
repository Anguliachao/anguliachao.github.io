// Statistics board on the home page. See layouts/_partials/stats_board.html.
// It reads live data from the Umami share API. If a request of the first load fails, the board stays hidden.
(function () {
    "use strict";

    var board = document.getElementById("stats-board");
    if (!board || !window.fetch || !window.Intl) return;

    var cfg = board.dataset;
    var DAY = 86400000;
    var TIMEOUT = 8000;
    var CACHE_AGE = 10 * 60 * 1000;
    var SVG = "http://www.w3.org/2000/svg";
    var share = null;        // { websiteId, token }
    var days = 30;
    var data = null;         // data of the current period
    var mapData = null;      // world-map.json, loaded when the Map tab opens
    var mapState = "none";   // none | loading | ready | failed
    var requestId = 0;       // only the newest period request can change the board
    var titles = {};         // path -> page title, written by Hugo
    try { titles = JSON.parse(document.getElementById("stats-board-titles").textContent) || {}; } catch (e) { titles = {}; }
    var tooltip = board.querySelector(".stats-tooltip");
    var body = board.querySelector(".stats-board-body");

    // ---------- helpers ----------
    function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function svg(tag, attrs) {
        var node = document.createElementNS(SVG, tag);
        for (var key in attrs) node.setAttribute(key, attrs[key]);
        return node;
    }

    function num(value) {
        return Number(value || 0).toLocaleString("en-US");
    }

    function getJSON(url, headers) {
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); }, TIMEOUT);
        return fetch(url, { headers: headers || {}, signal: controller.signal })
            .then(function (response) {
                if (!response.ok) throw new Error("HTTP " + response.status);
                return response.json();
            })
            .finally(function () { clearTimeout(timer); });
    }

    // Parts of a time in the configured time zone.
    var partsFormat = new Intl.DateTimeFormat("en-CA", {
        timeZone: cfg.timezone, hourCycle: "h23",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit"
    });

    function zoneParts(ms) {
        var out = {};
        partsFormat.formatToParts(new Date(ms)).forEach(function (part) { out[part.type] = part.value; });
        return out;
    }

    function dayKey(ms) {
        var p = zoneParts(ms);
        return p.year + "-" + p.month + "-" + p.day;
    }

    // Start of the day in the configured time zone. This is correct for a zone with a fixed offset,
    // such as Asia/Singapore. In a zone with daylight saving time, two days in a year are 1 hour off.
    function dayStart(ms) {
        var p = zoneParts(ms);
        return ms - ((+p.hour * 60 + +p.minute) * 60 + +p.second) * 1000 - (ms % 1000);
    }

    function dayLabel(key) {
        var d = new Date(key + "T00:00:00Z");
        return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    }

    var regionNames = null;
    try { regionNames = new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) { regionNames = null; }

    function countryName(code) {
        try {
            var name = regionNames && regionNames.of(code);
            return name || code;
        } catch (e) {
            return code;
        }
    }

    // ---------- data ----------
    function loadShare() {
        if (share) return Promise.resolve(share);
        return getJSON(cfg.apiBase + "/share/" + encodeURIComponent(cfg.shareId)).then(function (result) {
            if (!result || !result.websiteId || !result.token) throw new Error("no share token");
            share = result;
            return share;
        });
    }

    function readCache(key) {
        try {
            var item = JSON.parse(sessionStorage.getItem(key));
            if (item && Date.now() - item.time < CACHE_AGE) return item.value;
        } catch (e) { /* no cache */ }
        return null;
    }

    function writeCache(key, value) {
        try { sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), value: value })); } catch (e) { /* ignore */ }
    }

    function loadPeriod(count) {
        var cacheKey = "stats-board:v2:" + cfg.shareId + ":" + cfg.timezone + ":" + count;
        var cached = readCache(cacheKey);
        if (cached) return Promise.resolve(cached);

        var now = Date.now();
        var start = dayStart(now) - (count - 1) * DAY;
        // The previous period is the same number of full days before the start.
        var before = "startAt=" + (start - count * DAY) + "&endAt=" + (start - 1);
        return loadShare().then(function (s) {
            var base = cfg.apiBase + "/websites/" + encodeURIComponent(s.websiteId) + "/";
            var range = "startAt=" + start + "&endAt=" + now;
            var zone = "&unit=day&timezone=" + encodeURIComponent(cfg.timezone);
            var headers = { "x-umami-share-token": s.token, "x-umami-share-context": "1" };
            return Promise.all([
                getJSON(base + "stats?" + range, headers),
                getJSON(base + "pageviews?" + range + zone, headers),
                getJSON(base + "metrics?" + range + "&type=path&limit=8", headers),
                getJSON(base + "metrics?" + range + "&type=country&limit=250", headers),
                // The previous period is optional. If it fails, the board shows no comparison.
                getJSON(base + "stats?" + before, headers).catch(function () { return {}; }),
                getJSON(base + "pageviews?" + before + zone, headers).catch(function () { return { pageviews: [] }; })
            ]);
        }).then(function (r) {
            var result = shape(count, now, r[0], r[1], r[2], r[3], r[4], r[5]);
            writeCache(cacheKey, result);
            return result;
        }).catch(function (error) {
            share = null;   // get a new token for the next try
            throw error;
        });
    }

    // Make one plain object from the API results.
    function shape(count, now, stats, views, pages, countries, oldStats, oldViews) {
        if (!stats || typeof stats.pageviews !== "number" || !views || !Array.isArray(views.pageviews)) {
            throw new Error("unexpected data");
        }
        oldStats = oldStats || {};
        oldViews = oldViews && Array.isArray(oldViews.pageviews) ? oldViews : { pageviews: [] };
        var current = {};
        var previous = {};
        views.pageviews.forEach(function (p) { current[String(p.x).slice(0, 10)] = +p.y || 0; });
        oldViews.pageviews.forEach(function (p) { previous[String(p.x).slice(0, 10)] = +p.y || 0; });
        var today = dayStart(now);
        var series = [];
        for (var i = count - 1; i >= 0; i--) {
            var noon = today - i * DAY + DAY / 2;
            series.push({
                key: dayKey(noon),
                value: current[dayKey(noon)] || 0,
                previous: previous[dayKey(noon - count * DAY)] || 0
            });
        }
        function total(source, key) { return typeof source[key] === "number" ? source[key] : 0; }
        function rows(list) {
            return (Array.isArray(list) ? list : [])
                .filter(function (item) { return item && item.x != null && String(item.x).trim() !== "" && +item.y > 0; })
                .map(function (item) { return { name: String(item.x), value: +item.y }; })
                .sort(function (a, b) { return b.value - a.value || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });
        }
        return {
            totals: [
                { label: "Views", value: total(stats, "pageviews"), previous: total(oldStats, "pageviews") },
                { label: "Visitors", value: total(stats, "visitors"), previous: total(oldStats, "visitors") },
                { label: "Visits", value: total(stats, "visits"), previous: total(oldStats, "visits") }
            ],
            series: series,
            pages: rows(pages).slice(0, 8),
            countries: rows(countries)
        };
    }

    // ---------- tooltip ----------
    function showTip(lines, x, y) {
        tooltip.textContent = "";
        lines.forEach(function (line, index) {
            tooltip.appendChild(el("span", index === 0 ? "stats-tooltip-title" : "", line));
        });
        tooltip.hidden = false;
        var box = body.getBoundingClientRect();
        var left = Math.min(Math.max(x - box.left, tooltip.offsetWidth / 2 + 4), box.width - tooltip.offsetWidth / 2 - 4);
        var top = y - box.top - tooltip.offsetHeight - 10;
        if (top < 0) top = y - box.top + 14;
        tooltip.style.left = left + "px";
        tooltip.style.top = top + "px";
    }

    function hideTip() {
        tooltip.hidden = true;
    }

    // ---------- trend ----------
    function short(value) {
        if (value < 100000) return num(value);
        try {
            return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
        } catch (e) {
            return num(value);
        }
    }

    function delta(now, before) {
        if (!before) return now ? "new" : "–";
        var change = Math.round(((now - before) / before) * 100);
        if (change > 999) return "▲ >999%";
        if (change === 0) return "0%";
        return (change > 0 ? "▲ +" : "▼ −") + Math.abs(change) + "%";
    }

    function drawTiles() {
        var box = board.querySelector(".stats-tiles");
        box.textContent = "";
        data.totals.forEach(function (total) {
            var tile = el("div", "stats-tile");
            tile.appendChild(el("span", "stats-tile-label", total.label));
            var value = el("span", "stats-tile-value", short(total.value));
            value.title = num(total.value);
            tile.appendChild(value);
            var change = el("span", "stats-tile-delta", delta(total.value, total.previous));
            change.title = "Previous period: " + num(total.previous);
            tile.appendChild(change);
            box.appendChild(tile);
        });
    }

    function niceMax(value) {
        if (value <= 4) return 4;
        var power = Math.pow(10, Math.floor(Math.log10(value)));
        var steps = [2, 4, 6, 8, 10];
        for (var i = 0; i < steps.length; i++) if (steps[i] * power >= value) return steps[i] * power;
        return 10 * power;
    }

    function drawChart() {
        var box = board.querySelector(".stats-chart");
        box.textContent = "";
        var width = Math.max(box.clientWidth, 240);
        var height = 190;
        var series = data.series;
        var top = niceMax(Math.max.apply(null, series.map(function (d) { return Math.max(d.value, d.previous); })));
        var pad = { left: 14 + num(top).length * 7, right: 8, top: 10, bottom: 22 };
        var plotW = width - pad.left - pad.right;
        var plotH = height - pad.top - pad.bottom;
        var slot = plotW / series.length;
        var barW = Math.max(1, Math.min(24, slot - 2));
        var baseline = pad.top + plotH;
        function y(value) { return pad.top + plotH - (value / top) * plotH; }

        var root = svg("svg", { width: width, height: height, viewBox: "0 0 " + width + " " + height, role: "img" });
        root.setAttribute("aria-label", "Bar chart of page views for each day. The table after the chart has the same data.");

        [0, top / 2, top].forEach(function (tick) {
            root.appendChild(svg("line", { class: "stats-grid", x1: pad.left, x2: width - pad.right, y1: y(tick), y2: y(tick) }));
            var label = svg("text", { class: "stats-axis", x: pad.left - 6, y: y(tick) + 4, "text-anchor": "end" });
            label.textContent = num(tick);
            root.appendChild(label);
        });

        series.forEach(function (d, i) {
            if (!d.value) return;
            var x = pad.left + i * slot + (slot - barW) / 2;
            var h = Math.max(baseline - y(d.value), 1);
            var r = Math.min(4, barW / 2, h);
            root.appendChild(svg("path", {
                class: "stats-bar",
                d: "M" + x + "," + baseline + "V" + (baseline - h + r) + "q0," + -r + " " + r + "," + -r +
                    "h" + (barW - 2 * r) + "q" + r + ",0 " + r + "," + r + "V" + baseline + "Z"
            }));
        });

        var hasPrevious = series.some(function (d) { return d.previous > 0; });
        board.querySelector(".stats-key-previous").hidden = !hasPrevious;
        // Trend line: the mean of the last 7 days for a long period, the daily values for 7 days.
        var span = series.length > 7 ? 7 : 1;
        board.querySelector(".stats-key-trend-text").textContent = span > 1 ? "7-day average" : "Daily trend";
        var trend = series.map(function (d, i) {
            var from = Math.max(0, i - span + 1);
            var sum = 0;
            for (var k = from; k <= i; k++) sum += series[k].value;
            return sum / (i - from + 1);
        });
        if (hasPrevious) {
            root.appendChild(svg("polyline", {
                class: slot < 6 ? "stats-prev stats-prev-thin" : "stats-prev",
                points: series.map(function (d, i) { return (pad.left + (i + 0.5) * slot) + "," + y(d.previous); }).join(" ")
            }));
        }

        // A trend line is not useful if fewer than 3 days have data.
        var hasTrend = series.filter(function (d) { return d.value > 0; }).length >= 3;
        board.querySelector(".stats-key-trend-item").hidden = !hasTrend;
        if (hasTrend) {
            var trendPoints = trend.map(function (value, i) { return (pad.left + (i + 0.5) * slot) + "," + y(value); }).join(" ");
            root.appendChild(svg("polyline", { class: "stats-trend-halo", points: trendPoints }));
            root.appendChild(svg("polyline", { class: "stats-trend", points: trendPoints }));
        }

        var marks = slot >= 64 ? series.map(function (d, i) { return i; }) : [0, Math.floor((series.length - 1) / 2), series.length - 1];
        marks.forEach(function (i, order) {
            var anchor = marks.length > 3 ? "middle" : ["start", "middle", "end"][order];
            var x = marks.length > 3 ? pad.left + (i + 0.5) * slot : [pad.left, pad.left + (i + 0.5) * slot, width - pad.right][order];
            var label = svg("text", { class: "stats-axis", x: x, y: height - 5, "text-anchor": anchor });
            label.textContent = dayLabel(series[i].key);
            root.appendChild(label);
        });

        var cursor = svg("rect", { class: "stats-cursor", y: pad.top, width: slot, height: plotH, visibility: "hidden" });
        root.insertBefore(cursor, root.firstChild);
        var hit = svg("rect", { x: pad.left, y: pad.top, width: plotW, height: plotH, fill: "transparent" });
        function move(event) {
            var box2 = root.getBoundingClientRect();
            var point = event.touches ? event.touches[0] : event;
            var i = Math.min(series.length - 1, Math.max(0, Math.floor((point.clientX - box2.left - pad.left) / slot)));
            var d = series[i];
            cursor.setAttribute("x", pad.left + i * slot);
            cursor.setAttribute("visibility", "visible");
            showTip([dayLabel(d.key), num(d.value) + " views"]
                .concat(span > 1 && hasTrend ? ["7-day average: " + (Math.round(trend[i] * 10) / 10).toLocaleString("en-US")] : [])
                .concat(hasPrevious ? ["Previous: " + num(d.previous)] : []),
                box2.left + pad.left + (i + 0.5) * slot, box2.top + y(Math.max(d.value, d.previous)));
        }
        function leave() { cursor.setAttribute("visibility", "hidden"); hideTip(); }
        hit.addEventListener("mousemove", move);
        hit.addEventListener("touchstart", move, { passive: true });
        hit.addEventListener("touchmove", move, { passive: true });
        hit.addEventListener("mouseleave", leave);
        root.appendChild(hit);
        box.appendChild(root);

        var rowsBox = board.querySelector(".stats-sr-only tbody");
        rowsBox.textContent = "";
        series.forEach(function (d) {
            var row = el("tr");
            row.appendChild(el("td", "", d.key));
            row.appendChild(el("td", "", String(d.value)));
            row.appendChild(el("td", "", String(d.previous)));
            rowsBox.appendChild(row);
        });
    }

    // ---------- ranked lists ----------
    // Return a URL only for a path on this site. The names come from the API, thus do not trust them.
    function sameSiteURL(path) {
        try {
            var url = new URL(path, window.location.origin);
            return path.charAt(0) === "/" && url.origin === window.location.origin ? url.href : null;
        } catch (e) {
            return null;
        }
    }

    // The title of a page of this site. If the path is not a known page, return the path.
    function pageTitle(path) {
        var key = path.split(/[?#]/)[0];
        if (key.slice(-1) !== "/") key += "/";
        return Object.prototype.hasOwnProperty.call(titles, key) ? String(titles[key]) : path;
    }

    // items: { name, label, value, color (optional class), href (optional) }
    function drawRank(list, items, unit) {
        list.textContent = "";
        var top = items.length ? items[0].value : 1;
        items.forEach(function (item) {
            var row = el("li", "stats-rank-row");
            var name;
            if (item.href) {
                name = el("a", "stats-rank-name", item.label);
                name.href = item.href;
            } else {
                name = el("span", "stats-rank-name", item.label);
            }
            name.title = item.label === item.name ? item.name : item.label + " (" + item.name + ")";
            var track = el("span", "stats-rank-track");
            var fill = el("span", "stats-rank-fill" + (item.color ? " " + item.color : ""));
            fill.style.width = Math.max(2, (item.value / top) * 100) + "%";
            track.appendChild(fill);
            var value = el("span", "stats-rank-value", num(item.value));
            value.title = num(item.value) + " " + unit;
            row.appendChild(name);
            row.appendChild(track);
            row.appendChild(value);
            list.appendChild(row);
        });
    }

    function drawPages() {
        drawRank(document.querySelector("#stats-panel-pages .stats-rank"), data.pages.map(function (page) {
            return { name: page.name, label: pageTitle(page.name), value: page.value, href: sameSiteURL(page.name) };
        }), "visitors");
    }

    // ---------- map ----------
    var COLORS = 8;                       // number of colours in stats-board.css (stats-c0 ... stats-c7)
    var FIXED = { US: 0, SG: 6 };         // these codes always get the same colour (blue, violet)

    var sticky = {};                      // code -> colour slot, kept while the page is open

    // Give each of the largest countries its own colour.
    // - The codes in FIXED always get their colour. No other code can take it.
    // - A code keeps its colour when the period changes, unless a larger country has that colour now.
    // - A code with no position on the map gets no colour. The other countries are grey.
    function assignColors(countries) {
        var used = {};
        var reserved = {};
        var count = 0;
        Object.keys(FIXED).forEach(function (code) { reserved[FIXED[code]] = true; });
        countries.forEach(function (c) {
            if (count >= COLORS) return;
            if (mapState === "ready" && !Object.prototype.hasOwnProperty.call(mapData.points, c.name)) return;
            var slot;
            if (Object.prototype.hasOwnProperty.call(FIXED, c.name)) {
                slot = FIXED[c.name];
            } else {
                slot = Object.prototype.hasOwnProperty.call(sticky, c.name) ? sticky[c.name] :
                    (c.name.charCodeAt(0) * 7 + (c.name.charCodeAt(1) || 0) * 13) % COLORS;
                for (var n = 0; n < COLORS && (used[slot] || reserved[slot]); n++) slot = (slot + 1) % COLORS;
                if (used[slot] || reserved[slot]) return;   // no free colour
                sticky[c.name] = slot;
            }
            used[slot] = true;
            count++;
            c.color = "stats-c" + slot;
        });
    }

    function placeLabels(box, labels) {
        var frame = box.getBoundingClientRect();
        var taken = [];
        function free(r) {
            if (r.left < 0 || r.top < 0 || r.right > frame.width || r.bottom > frame.height) return false;
            return !taken.some(function (t) {
                return r.left < t.right + 1 && r.right > t.left - 1 && r.top < t.bottom + 1 && r.bottom > t.top - 1;
            });
        }
        // A label must not cover a circle, with or without a colour.
        box.querySelectorAll(".stats-bubble").forEach(function (circle) {
            var c = circle.getBoundingClientRect();
            taken.push({ left: c.left - frame.left, right: c.right - frame.left, top: c.top - frame.top, bottom: c.bottom - frame.top });
        });
        labels.forEach(function (label) {
            var c = label.circle.getBoundingClientRect();
            var cx = c.left - frame.left + c.width / 2;
            var cy = c.top - frame.top + c.height / 2;
            var size = label.node.getBoundingClientRect();
            var w = size.width;
            var h = size.height;
            var spots = [];
            // Try the four sides, then the four corners. Then try again a small distance out.
            [3, 11, 20].forEach(function (extra) {
                var gap = c.width / 2 + extra;
                var d = gap * 0.75;
                spots.push(
                    { left: cx + gap, top: cy - h / 2 }, { left: cx - gap - w, top: cy - h / 2 },
                    { left: cx - w / 2, top: cy - gap - h }, { left: cx - w / 2, top: cy + gap },
                    { left: cx + d, top: cy - d - h }, { left: cx + d, top: cy + d },
                    { left: cx - d - w, top: cy - d - h }, { left: cx - d - w, top: cy + d });
            });
            label.node.hidden = true;
            for (var i = 0; i < spots.length; i++) {
                var r = { left: spots[i].left, top: spots[i].top, right: spots[i].left + w, bottom: spots[i].top + h };
                if (!free(r)) continue;
                label.node.style.left = r.left + "px";
                label.node.style.top = r.top + "px";
                label.node.hidden = false;
                taken.push(r);
                break;
            }
        });
    }

    function drawMap() {
        var panel = document.getElementById("stats-panel-map");
        var box = panel.querySelector(".stats-map");
        var countries = data.countries.map(function (c) {
            return { name: c.name, label: countryName(c.name), value: c.value };
        });
        assignColors(countries);
        drawRank(panel.querySelector(".stats-rank"), countries.slice(0, 5), "visitors");
        box.textContent = "";
        if (mapState !== "ready") {
            box.hidden = mapState === "failed";
            return;
        }
        box.hidden = false;
        var cols = mapData.rows[0].length;
        var root = svg("svg", { viewBox: "0 0 " + cols + " " + mapData.rows.length, role: "group" });
        root.setAttribute("aria-label", "World map. Each circle is a country or region with visitors.");
        var land = "";
        mapData.rows.forEach(function (row, r) {
            for (var c = 0; c < row.length; c++) {
                if (row.charAt(c) === "1") land += "M" + (c + 0.5) + "," + (r + 0.5) + "h0";
            }
        });
        root.appendChild(svg("path", { class: "stats-land", d: land }));

        var top = countries.length ? countries[0].value : 1;
        var rowCount = mapData.rows.length;
        var circles = [];
        countries.forEach(function (c) {
            var point = Object.prototype.hasOwnProperty.call(mapData.points, c.name) ? mapData.points[c.name] : null;
            if (!Array.isArray(point)) return;
            var x = (point[0] - mapData.lonMin) / mapData.step;
            var y = (mapData.latMax - point[1]) / mapData.step;
            if (!(x >= 0 && x <= cols && y >= 0 && y <= rowCount)) return;   // not in the grid
            circles.push({ c: c, x: x, y: y, r: 0.7 + 2.5 * Math.sqrt(c.value / top) });
        });
        // `countries` is in descending order. Move a small circle off the centre of a larger circle
        // that is very near (for example Macao and Hong Kong), thus each centre stays free.
        for (var pass = 0; pass < 3; pass++) circles.forEach(function (small, i) {
            for (var j = 0; j < i; j++) {
                var large = circles[j];
                var dx = small.x - large.x;
                var dy = small.y - large.y;
                var distance = Math.sqrt(dx * dx + dy * dy);
                var need = large.r * 0.6 + small.r;
                if (distance >= need) continue;
                if (distance < 0.01) { dx = -1; dy = 0.5; distance = Math.sqrt(1.25); }
                small.x = large.x + (dx / distance) * need;
                small.y = large.y + (dy / distance) * need;
            }
        });
        var labels = [];
        circles.forEach(function (item, order) {   // the small circles come last, thus they are on top
            var c = item.c;
            var circle = svg("circle", {
                class: "stats-bubble " + (c.color || "stats-c-other"), cx: item.x, cy: item.y, r: item.r, role: "img"
            });
            // Only the 10 largest circles are keyboard stops. The list below the map has the top values as text.
            if (order < 10) circle.setAttribute("tabindex", "0");
            var count = num(c.value) + (c.value === 1 ? " visitor" : " visitors");
            circle.setAttribute("aria-label", c.label + ": " + count);
            function tip() {
                var b = circle.getBoundingClientRect();
                showTip([c.label, count], b.left + b.width / 2, b.top);
            }
            circle.addEventListener("mouseenter", tip);
            circle.addEventListener("focus", tip);
            circle.addEventListener("click", function (event) { event.stopPropagation(); tip(); });
            circle.addEventListener("mouseleave", hideTip);
            circle.addEventListener("blur", hideTip);
            root.appendChild(circle);
            if (c.color) labels.push({ circle: circle, color: c.color, text: c.name + " " + short(c.value) });
        });
        box.appendChild(root);
        // A text label beside each coloured circle: the country code and the number of visitors.
        labels.forEach(function (label) {
            label.node = el("span", "stats-map-label " + label.color, label.text);
            label.node.setAttribute("aria-hidden", "true");
            box.appendChild(label.node);
        });
        if (!panel.hidden) placeLabels(box, labels);
    }

    function openMap() {
        if (mapState !== "none") return;
        mapState = "loading";
        getJSON(cfg.mapUrl).then(function (result) {
            if (!result || !Array.isArray(result.rows) || !result.rows.length || !result.points ||
                typeof result.step !== "number") throw new Error("bad map");
            mapData = result;
            mapState = "ready";
        }).catch(function () {
            mapState = "failed";   // the country list stays; only the map is missing
        }).then(function () {
            if (data) drawMap();
        }).catch(function () {
            mapState = "failed";
        });
    }

    // ---------- render ----------
    function render() {
        hideTip();
        var empty = !data.totals[0].value && !data.series.some(function (d) { return d.previous; });
        board.querySelector(".stats-empty").hidden = !empty;
        drawTiles();
        drawChart();
        drawPages();
        drawMap();
    }

    function setPeriod(count, first) {
        var buttons = board.querySelectorAll(".stats-board-periods button");
        var note = board.querySelector(".stats-error");
        var id = ++requestId;
        board.setAttribute("aria-busy", "true");
        note.hidden = true;
        return loadPeriod(count).then(function (result) {
            if (id !== requestId) return;   // a newer request started
            data = result;
            days = count;
            buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.days === count)); });
            if (first) board.hidden = false;
            render();
        }).catch(function (error) {
            if (first) throw error;    // first load: the board stays hidden
            if (id === requestId) note.hidden = false;
        }).finally(function () {
            if (id === requestId) board.removeAttribute("aria-busy");
        });
    }

    // ---------- controls ----------
    var tabs = Array.prototype.slice.call(board.querySelectorAll('[role="tab"]'));

    function selectTab(tab, focus) {
        tabs.forEach(function (t) {
            var on = t === tab;
            t.setAttribute("aria-selected", String(on));
            t.tabIndex = on ? 0 : -1;
            document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
        });
        hideTip();
        if (focus) tab.focus();
        if (tab.id === "stats-tab-map") { openMap(); if (data) drawMap(); }
        if (tab.id === "stats-tab-trend" && data) drawChart();
    }

    tabs.forEach(function (tab, index) {
        tab.addEventListener("click", function () { selectTab(tab, false); });
        tab.addEventListener("keydown", function (event) {
            var next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            selectTab(tabs[(next + tabs.length) % tabs.length], true);
        });
    });

    board.querySelectorAll(".stats-board-periods button").forEach(function (button) {
        button.addEventListener("click", function () {
            setPeriod(+button.dataset.days, false);
        });
    });

    var resizeTimer = null;
    window.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            if (data && !document.getElementById("stats-panel-trend").hidden) drawChart();
            if (data && !document.getElementById("stats-panel-map").hidden) drawMap();
        }, 150);
    });

    document.addEventListener("click", function (event) {
        if (!event.target.closest || !event.target.closest(".stats-chart, .stats-bubble")) hideTip();
    });

    function start() {
        setPeriod(days, true).catch(function () {
            board.hidden = true;
        });
    }

    // The board is at the end of the page. Start the requests when the visitor gets near it.
    var anchor = document.querySelector(".footer") || document.querySelector(".main");
    if (window.IntersectionObserver && anchor) {
        var observer = new IntersectionObserver(function (entries) {
            if (entries.some(function (entry) { return entry.isIntersecting; })) {
                observer.disconnect();
                start();
            }
        }, { rootMargin: "800px 0px" });
        observer.observe(anchor);
    } else {
        start();
    }
})();
