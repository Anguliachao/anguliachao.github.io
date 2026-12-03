// View count of a blog post, at the end of the meta line below the title: "· 16 views".
// The number comes from the Umami share API, the same source as the statistics board on the home page.
// It is the number of page views of this path in the last 180 days. The free Umami plan keeps data for 6 months.
// extend_head.html writes the settings (#post-views-config) only on a blog post, and only if
// params.statsBoard.postViews is true. If a request fails or the number is 0, the page shows nothing.
(function () {
    var settings = document.getElementById("post-views-config");
    var meta = document.querySelector(".post-single .post-header .post-meta");
    if (!settings || !meta || !window.fetch) return;
    var cfg;
    try { cfg = JSON.parse(settings.textContent); } catch (e) { return; }
    if (!cfg || !cfg.apiBase || !cfg.shareId) return;

    var DAYS = 180;
    var KEEP = 10 * 60 * 1000;           // keep a result for 10 minutes
    var rawPath = window.location.pathname;
    var path = rawPath;
    try { path = decodeURI(rawPath); } catch (e) { /* keep the raw path */ }
    var key = "post-views:" + path;

    function show(count) {
        if (!(count > 0) || meta.querySelector(".post-views")) return;
        var item = document.createElement("span");
        item.className = "post-views";
        var number = document.createElement("span");
        number.className = "post-views-count";
        number.tabIndex = 0;
        number.textContent = count.toLocaleString("en-US") + (count === 1 ? " view" : " views");
        item.appendChild(number);
        note(item, number);
        // The template leaves white space at the end of the line. With it, the gap before the "\u00b7" mark is too wide.
        while (meta.lastChild && meta.lastChild.nodeType === 3 && !meta.lastChild.nodeValue.trim()) meta.removeChild(meta.lastChild);
        if (meta.firstChild) meta.appendChild(document.createTextNode("\u00a0\u00b7 "));
        meta.appendChild(item);
    }

    // The note of the number: "Page views in the last 6 months". The page draws it below the number.
    // It shows while the pointer is on the number or the number has the keyboard focus, and after a tap.
    // The "title" text of the browser is not sufficient: it does not show in all browsers, and not on a touch screen.
    // The note is not in the element that gets the focus. If it is, Safari draws the focus ring around the note also.
    function note(item, number) {
        var tip = document.createElement("span");
        tip.className = "post-views-tip";
        tip.id = "post-views-tip";
        tip.setAttribute("role", "tooltip");
        tip.textContent = "Page views in the last 6 months";
        number.setAttribute("aria-describedby", tip.id);
        item.appendChild(tip);

        var pointer = false, focus = false, closed = false;
        function update() {
            var open = (pointer || focus) && !closed;
            item.classList.toggle("post-views-open", open);
            if (!open) return;
            // Keep the note in the window. --shift moves it from the centre of the number.
            tip.style.setProperty("--shift", "0px");
            var box = tip.getBoundingClientRect();
            var width = document.documentElement.clientWidth;
            var shift = 0;
            if (box.left < 8) shift = 8 - box.left;
            else if (box.right > width - 8) shift = width - 8 - box.right;
            tip.style.setProperty("--shift", shift + "px");
        }
        function enter() { pointer = true; closed = false; update(); }
        item.addEventListener("mouseenter", enter);
        item.addEventListener("click", enter);            // a tap on a touch screen
        item.addEventListener("mouseleave", function () { pointer = false; update(); });
        number.addEventListener("focus", function () { focus = true; closed = false; update(); });
        number.addEventListener("blur", function () { focus = false; update(); });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && !closed) { closed = true; update(); }
        });
        // A tap at a different location closes the note. A touch screen does not always send "mouseleave".
        document.addEventListener("pointerdown", function (event) {
            if (pointer && !item.contains(event.target)) { pointer = false; update(); }
        });
    }

    function getJSON(url, headers) {
        var controller = window.AbortController ? new AbortController() : null;
        var timer = setTimeout(function () { if (controller) controller.abort(); }, 8000);
        return fetch(url, { headers: headers || {}, signal: controller ? controller.signal : undefined })
            .then(function (response) {
                if (!response.ok) throw new Error("HTTP " + response.status);
                return response.json();
            })
            .finally(function () { clearTimeout(timer); });
    }

    // The API gives a number, or an object with the number in `value`.
    function number(value) {
        if (value && typeof value === "object") value = value.value;
        return typeof value === "number" && isFinite(value) ? value : 0;
    }

    function load() {
        return getJSON(cfg.apiBase + "/share/" + encodeURIComponent(cfg.shareId)).then(function (share) {
            if (!share || !share.websiteId || !share.token) throw new Error("no share data");
            var headers = { "x-umami-share-token": share.token, "x-umami-share-context": "1" };
            var end = Date.now();
            var base = cfg.apiBase + "/websites/" + encodeURIComponent(share.websiteId) + "/stats?startAt=" +
                (end - DAYS * 86400000) + "&endAt=" + end + "&path=";
            return getJSON(base + encodeURIComponent(path), headers).then(function (stats) {
                var count = number(stats && stats.pageviews);
                // A path with other than ASCII characters: Umami can have it in the encoded form.
                if (count > 0 || rawPath === path) return count;
                return getJSON(base + encodeURIComponent(rawPath), headers).then(function (again) {
                    return number(again && again.pageviews);
                });
            });
        });
    }

    function start() {
        try {
            var saved = JSON.parse(window.sessionStorage.getItem(key) || "null");
            if (saved && Date.now() - saved.time < KEEP) { show(saved.count); return; }
        } catch (e) { /* no storage: read the number again */ }
        load().then(function (count) {
            try { window.sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), count: count })); } catch (e) { /* ignore */ }
            show(count);
        }).catch(function () { /* the page shows no number */ });
    }

    // The number is not urgent. Start after the browser is idle.
    if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 3000 });
    else setTimeout(start, 600);
})();
